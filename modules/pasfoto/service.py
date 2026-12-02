"""
Layanan inti ShedapPasFoto: crop rasio pas foto presisi 300 DPI, segmentasi latar AI mandiri
via ONNX Runtime (u2netp/u2net dengan fallback NumPy), lembar cetak 4R/A4 + PDF, serta SQLite WAL.
"""

import io
import os
import sqlite3
import threading
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
import onnxruntime as ort
from fpdf import FPDF
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

from .constants import (
    BG_PRESETS,
    DPI,
    MAX_HISTORY_PER_USER,
    MAX_UPLOAD_BYTES,
    PASFOTO_SIZES,
    SHEET_PRESETS,
    compute_sheet_layout,
    format_bytes,
    parse_hex_rgb,
)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODELS_DIR = BASE_DIR / "cache" / "models"
PASFOTO_DIR = BASE_DIR / "cache" / "pasfoto"
PASFOTO_FILES_DIR = PASFOTO_DIR / "files"
PASFOTO_DB_PATH = PASFOTO_DIR / "shedappasfoto.db"
FONT_SANS_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

_DB_LOCK = threading.Lock()
_DB_READY = False
_ONNX_LOCK = threading.Lock()
_ONNX_SESSION: Optional[ort.InferenceSession] = None


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _get_conn() -> sqlite3.Connection:
    PASFOTO_DIR.mkdir(parents=True, exist_ok=True)
    PASFOTO_FILES_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(PASFOTO_DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def _ensure_db() -> None:
    global _DB_READY
    if _DB_READY:
        return
    with _DB_LOCK:
        if _DB_READY:
            return
        with _get_conn() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS pasfoto_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    size_key TEXT NOT NULL,
                    bg_key TEXT NOT NULL,
                    bg_hex TEXT DEFAULT '',
                    sheet_key TEXT NOT NULL,
                    copies INTEGER NOT NULL DEFAULT 1,
                    single_file TEXT NOT NULL,
                    sheet_file TEXT NOT NULL,
                    width_px INTEGER NOT NULL,
                    height_px INTEGER NOT NULL,
                    single_size INTEGER NOT NULL DEFAULT 0,
                    sheet_size INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_pasfoto_user_created ON pasfoto_items(user_id, created_at DESC)"
            )
            conn.commit()
        _DB_READY = True


def _get_u2net_session() -> Optional[ort.InferenceSession]:
    """Memuat model U2NET secara lazy dan terisolasi dari cache/models."""
    global _ONNX_SESSION
    if _ONNX_SESSION is not None:
        return _ONNX_SESSION
    with _ONNX_LOCK:
        if _ONNX_SESSION is not None:
            return _ONNX_SESSION
        for name in ("u2netp.onnx", "u2net.onnx"):
            candidate = MODELS_DIR / name
            if candidate.exists() and candidate.stat().st_size > 1024 * 512:
                try:
                    _ONNX_SESSION = ort.InferenceSession(
                        str(candidate),
                        providers=["CPUExecutionProvider"],
                    )
                    return _ONNX_SESSION
                except Exception:
                    _ONNX_SESSION = None
        return None


def _extract_foreground_rgba(rgb_img: Image.Image) -> Image.Image:
    """Memisahkan subjek depan (kepala-bahu) dari latar menggunakan U2NET ONNX atau fallback NumPy."""
    orig_w, orig_h = rgb_img.size
    sess = _get_u2net_session()

    if sess is not None:
        resized = rgb_img.resize((320, 320), Image.Resampling.BILINEAR)
        arr = np.asarray(resized, dtype=np.float32) / 255.0
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        norm = (arr - mean) / std
        tensor = np.transpose(norm, (2, 0, 1))[None, ...].astype(np.float32)

        input_name = sess.get_inputs()[0].name
        preds = sess.run(None, {input_name: tensor})[0]
        mask_arr = np.squeeze(preds)
        mn = float(mask_arr.min())
        mx = float(mask_arr.max())
        if mx - mn > 1e-6:
            mask_arr = (mask_arr - mn) / (mx - mn)
        else:
            mask_arr = np.ones((320, 320), dtype=np.float32)

        mask_u8 = np.clip(mask_arr * 255.0, 0, 255).astype(np.uint8)
        mask_img = Image.fromarray(mask_u8, mode="L").resize((orig_w, orig_h), Image.Resampling.LANCZOS)
        mask_img = mask_img.filter(ImageFilter.GaussianBlur(radius=0.6))
        out = rgb_img.convert("RGBA")
        out.putalpha(mask_img)
        return out

    # Fallback murni NumPy jika berkas model ONNX tidak tersedia
    arr = np.asarray(rgb_img, dtype=np.float32)
    corners = np.array([arr[0, 0], arr[0, -1], arr[-1, 0], arr[-1, -1]], dtype=np.float32)
    bg_est = np.median(corners, axis=0)
    dist = np.linalg.norm(arr - bg_est[None, None, :], axis=2)
    alpha = np.clip((dist - 18.0) / 28.0, 0.0, 1.0)
    alpha_u8 = (alpha * 255.0).astype(np.uint8)
    mask_img = Image.fromarray(alpha_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=0.8))
    out = rgb_img.convert("RGBA")
    out.putalpha(mask_img)
    return out


def _crop_with_framing(
    img: Image.Image,
    target_w: int,
    target_h: int,
    zoom: float,
    offset_x: float,
    offset_y: float,
) -> Image.Image:
    src_w, src_h = img.size
    target_ratio = target_w / float(max(1, target_h))
    src_ratio = src_w / float(max(1, src_h))

    if src_ratio > target_ratio:
        base_h = float(src_h)
        base_w = base_h * target_ratio
    else:
        base_w = float(src_w)
        base_h = base_w / target_ratio

    z = max(1.0, min(2.5, float(zoom or 1.0)))
    crop_w = max(20.0, base_w / z)
    crop_h = max(20.0, base_h / z)

    ox = max(-0.45, min(0.45, float(offset_x or 0.0)))
    oy = max(-0.45, min(0.45, float(offset_y or 0.0)))

    cx = (src_w / 2.0) + ox * (src_w * 0.5)
    cy = (src_h / 2.0) + oy * (src_h * 0.5)

    left = max(0.0, min(src_w - crop_w, cx - crop_w / 2.0))
    top = max(0.0, min(src_h - crop_h, cy - crop_h / 2.0))
    right = min(float(src_w), left + crop_w)
    bottom = min(float(src_h), top + crop_h)

    cropped = img.crop((int(round(left)), int(round(top)), int(round(right)), int(round(bottom))))
    return cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)


def process_pasfoto(
    raw_bytes: bytes,
    size_key: str = "3x4",
    bg_key: str = "red",
    custom_bg_hex: str = "",
    zoom: float = 1.0,
    offset_x: float = 0.0,
    offset_y: float = 0.0,
    brightness: float = 1.0,
    contrast: float = 1.0,
    sheet_key: str = "4r",
    copies: int = 0,
    add_cut_lines: bool = True,
) -> Dict:
    """Memproses foto sumber menjadi pas foto 300 DPI satuan dan lembar cetak 4R/A4."""
    if not raw_bytes:
        raise ValueError("Berkas foto kosong.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError(f"Ukuran foto melebihi batas maksimum ({format_bytes(MAX_UPLOAD_BYTES)}).")

    skey = str(size_key or "3x4").lower()
    if skey not in PASFOTO_SIZES:
        skey = "3x4"
    size_spec = PASFOTO_SIZES[skey]
    target_w = int(size_spec["w_px"])
    target_h = int(size_spec["h_px"])

    shkey = str(sheet_key or "4r").lower()
    if shkey not in SHEET_PRESETS:
        shkey = "4r"
    sheet_spec = SHEET_PRESETS[shkey]

    bkey = str(bg_key or "red").lower()
    if bkey not in BG_PRESETS and bkey != "custom":
        bkey = "red"

    try:
        with Image.open(io.BytesIO(raw_bytes)) as src:
            src = ImageOps.exif_transpose(src)
            if src.mode in ("RGBA", "LA") or (src.mode == "P" and "transparency" in src.info):
                rgba = src.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (255, 255, 255))
                bg.paste(rgba, mask=rgba.split()[3])
                rgb_src = bg
            else:
                rgb_src = src.convert("RGB")
    except Exception as exc:
        raise ValueError(f"Foto tidak valid atau format tidak didukung ({exc}).") from exc

    framed = _crop_with_framing(rgb_src, target_w, target_h, zoom, offset_x, offset_y)

    bright_val = max(0.75, min(1.30, float(brightness if brightness is not None else 1.0)))
    cont_val = max(0.80, min(1.30, float(contrast if contrast is not None else 1.0)))
    if abs(bright_val - 1.0) > 0.01:
        framed = ImageEnhance.Brightness(framed).enhance(bright_val)
    if abs(cont_val - 1.0) > 0.01:
        framed = ImageEnhance.Contrast(framed).enhance(cont_val)

    bg_hex = ""
    if bkey != "keep":
        bg_hex = custom_bg_hex if bkey == "custom" else BG_PRESETS[bkey]["hex"]
        bg_rgb = parse_hex_rgb(bg_hex, default=(204, 27, 43))
        bg_hex = f"#{bg_rgb[0]:02X}{bg_rgb[1]:02X}{bg_rgb[2]:02X}"
        fg_rgba = _extract_foreground_rgba(framed)
        canvas = Image.new("RGBA", (target_w, target_h), bg_rgb + (255,))
        canvas.alpha_composite(fg_rgba)
        final_single = canvas.convert("RGB")
    else:
        final_single = framed

    single_buf = io.BytesIO()
    final_single.save(single_buf, format="JPEG", quality=95, dpi=(DPI, DPI))
    single_bytes = single_buf.getvalue()

    layout = compute_sheet_layout(target_w, target_h, shkey, copies=copies)
    sheet_img = Image.new("RGB", (layout["sheet_w_px"], layout["sheet_h_px"]), (255, 255, 255))
    draw = ImageDraw.Draw(sheet_img)

    for px, py in layout["positions"]:
        sheet_img.paste(final_single, (px, py))
        if add_cut_lines:
            draw.rectangle(
                [px, py, px + target_w - 1, py + target_h - 1],
                outline=(203, 213, 225),
                width=2,
            )

    try:
        font = ImageFont.truetype(FONT_SANS_PATH, 24) if os.path.exists(FONT_SANS_PATH) else ImageFont.load_default()
    except Exception:
        font = ImageFont.load_default()
    caption = (
        f"ShedapPasFoto - {size_spec['label']} ({target_w}x{target_h}px) - "
        f"{DPI} DPI - {sheet_spec['label']} ({layout['count']}x)"
    )
    draw.text((44, layout["sheet_h_px"] - 40), caption, fill=(100, 116, 139), font=font)

    sheet_buf = io.BytesIO()
    sheet_img.save(sheet_buf, format="JPEG", quality=94, dpi=(DPI, DPI))
    sheet_bytes = sheet_buf.getvalue()

    return {
        "single_bytes": single_bytes,
        "sheet_bytes": sheet_bytes,
        "size_key": skey,
        "bg_key": bkey,
        "bg_hex": bg_hex,
        "sheet_key": shkey,
        "copies": layout["count"],
        "width_px": target_w,
        "height_px": target_h,
    }


def render_sheet_pdf(sheet_jpg_bytes: bytes, sheet_key: str) -> bytes:
    """Merender lembar cetak 4R/A4 menjadi PDF siap cetak skala milimeter 1:1."""
    sheet = SHEET_PRESETS.get(str(sheet_key or "4r").lower(), SHEET_PRESETS["4r"])
    w_mm = float(sheet["w_mm"])
    h_mm = float(sheet["h_mm"])
    pdf = FPDF(unit="mm", format=(w_mm, h_mm))
    pdf.set_auto_page_break(False)
    pdf.add_page()
    pdf.image(io.BytesIO(sheet_jpg_bytes), x=0, y=0, w=w_mm, h=h_mm)
    return bytes(pdf.output())


def _row_to_dict(row: sqlite3.Row) -> Dict:
    item = dict(row)
    item["single_size_label"] = format_bytes(int(item.get("single_size") or 0))
    item["sheet_size_label"] = format_bytes(int(item.get("sheet_size") or 0))
    size_meta = PASFOTO_SIZES.get(item.get("size_key") or "", {})
    sheet_meta = SHEET_PRESETS.get(item.get("sheet_key") or "", {})
    bg_meta = BG_PRESETS.get(item.get("bg_key") or "", {})
    item["size_label"] = size_meta.get("label") or item.get("size_key")
    item["sheet_label"] = sheet_meta.get("label") or item.get("sheet_key")
    item["bg_label"] = bg_meta.get("label") or ("Warna Kustom" if item.get("bg_key") == "custom" else item.get("bg_key"))
    return item


def save_pasfoto_item(user_id: str, title: str, result: Dict) -> Dict:
    """Menyimpan berkas satuan + lembar cetak ke disk lokal dan mencatat ke SQLite WAL."""
    _ensure_db()
    uid = str(user_id or "default")
    token = uuid.uuid4().hex[:12]
    single_name = f"{token}_single_{result['size_key']}.jpg"
    sheet_name = f"{token}_sheet_{result['sheet_key']}.jpg"

    (PASFOTO_FILES_DIR / single_name).write_bytes(result["single_bytes"])
    (PASFOTO_FILES_DIR / sheet_name).write_bytes(result["sheet_bytes"])

    clean_title = (str(title or "").strip() or f"Pas Foto {PASFOTO_SIZES[result['size_key']]['label']}")[:80]
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO pasfoto_items (
                    user_id, title, size_key, bg_key, bg_hex, sheet_key, copies,
                    single_file, sheet_file, width_px, height_px, single_size, sheet_size, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid,
                    clean_title,
                    result["size_key"],
                    result["bg_key"],
                    result["bg_hex"],
                    result["sheet_key"],
                    int(result["copies"]),
                    single_name,
                    sheet_name,
                    int(result["width_px"]),
                    int(result["height_px"]),
                    len(result["single_bytes"]),
                    len(result["sheet_bytes"]),
                    now,
                ),
            )
            new_id = int(cur.lastrowid)

            old_rows = conn.execute(
                """
                SELECT id, single_file, sheet_file FROM pasfoto_items
                WHERE user_id = ?
                ORDER BY id DESC
                LIMIT -1 OFFSET ?
                """,
                (uid, MAX_HISTORY_PER_USER),
            ).fetchall()
            base_resolved = PASFOTO_FILES_DIR.resolve()
            for r in old_rows:
                for fn in (r["single_file"], r["sheet_file"]):
                    p = (PASFOTO_FILES_DIR / str(fn)).resolve()
                    if p.parent == base_resolved and p.exists():
                        try:
                            p.unlink()
                        except OSError:
                            pass
                conn.execute("DELETE FROM pasfoto_items WHERE id = ?", (int(r["id"]),))

            conn.commit()
            row = conn.execute("SELECT * FROM pasfoto_items WHERE id = ?", (new_id,)).fetchone()
    return _row_to_dict(row)


def list_items(user_id: str, limit: int = 40) -> List[Dict]:
    """Mengambil riwayat pas foto pengguna terbaru."""
    _ensure_db()
    uid = str(user_id or "default")
    lim = max(1, min(60, int(limit or 40)))
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM pasfoto_items WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (uid, lim),
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_item(user_id: str, item_id: int) -> Optional[Dict]:
    """Mengambil detail 1 item pas foto milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM pasfoto_items WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
    return _row_to_dict(row) if row else None


def get_file_bytes(user_id: str, item_id: int, variant: str = "single") -> Optional[Tuple[bytes, str, str, Dict]]:
    """Membaca berkas satuan JPG, lembar cetak JPG, atau PDF siap cetak secara aman."""
    item = get_item(user_id, item_id)
    if not item:
        return None
    var = str(variant or "single").lower()
    if var not in ("single", "sheet", "pdf"):
        var = "single"

    fname = item["single_file"] if var == "single" else item["sheet_file"]
    target = (PASFOTO_FILES_DIR / str(fname)).resolve()
    if target.parent != PASFOTO_FILES_DIR.resolve() or not target.exists():
        return None

    raw = target.read_bytes()
    size_slug = str(item.get("size_key") or "3x4")
    sheet_slug = str(item.get("sheet_key") or "4r")
    if var == "pdf":
        pdf_bytes = render_sheet_pdf(raw, sheet_slug)
        return pdf_bytes, f"PasFoto_{size_slug}_{sheet_slug}.pdf", "application/pdf", item
    if var == "sheet":
        return raw, f"LembarCetak_{size_slug}_{sheet_slug}.jpg", "image/jpeg", item
    return raw, f"PasFoto_{size_slug}_300DPI.jpg", "image/jpeg", item


def delete_item(user_id: str, item_id: int) -> bool:
    """Menghapus item pas foto dari database dan kedua file fisiknya di disk."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            row = conn.execute(
                "SELECT id, single_file, sheet_file FROM pasfoto_items WHERE id = ? AND user_id = ?",
                (int(item_id), uid),
            ).fetchone()
            if not row:
                return False
            base_resolved = PASFOTO_FILES_DIR.resolve()
            for fn in (row["single_file"], row["sheet_file"]):
                p = (PASFOTO_FILES_DIR / str(fn)).resolve()
                if p.parent == base_resolved and p.exists():
                    try:
                        p.unlink()
                    except OSError:
                        pass
            cur = conn.execute("DELETE FROM pasfoto_items WHERE id = ? AND user_id = ?", (int(item_id), uid))
            conn.commit()
            return cur.rowcount > 0


def get_stats(user_id: str) -> Dict:
    """Mengembalikan jumlah item pas foto dan ukuran penyimpanan lokal pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) AS total_count,
                   COALESCE(SUM(single_size + sheet_size), 0) AS total_bytes
            FROM pasfoto_items
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()
    tb = int(row["total_bytes"] or 0)
    return {
        "total_count": int(row["total_count"] or 0),
        "total_bytes": tb,
        "total_size_label": format_bytes(tb),
    }
