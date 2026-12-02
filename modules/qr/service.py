"""
Service layer, SQLite storage & QR rendering engine untuk ShedapQR.
Menyediakan CRUD riwayat QR di cache/qr/shedapqr.db, generator matrix boolean,
serta renderer gambar PNG resolusi tinggi memakai qrcode + Pillow.
"""

import io
import json
import logging
import re
import sqlite3
from datetime import datetime
from typing import Dict, List, Optional, Tuple

import qrcode
from PIL import Image, ImageDraw, ImageFont

from config import BASE_DIR
from .constants import TYPE_LABELS, parse_qr_payload

logger = logging.getLogger("QrService")

QR_DIR = BASE_DIR / "cache" / "qr"
QR_DB_PATH = QR_DIR / "shedapqr.db"

ECC_MAP = {
    "L": qrcode.constants.ERROR_CORRECT_L,
    "M": qrcode.constants.ERROR_CORRECT_M,
    "Q": qrcode.constants.ERROR_CORRECT_Q,
    "H": qrcode.constants.ERROR_CORRECT_H,
}


def _get_conn() -> sqlite3.Connection:
    QR_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(QR_DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def init_db() -> None:
    """Inisialisasi tabel SQLite qr_items jika belum ada."""
    QR_DIR.mkdir(parents=True, exist_ok=True)
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS qr_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                mode TEXT NOT NULL CHECK(mode IN ('created', 'scanned')),
                qr_type TEXT NOT NULL DEFAULT 'text',
                title TEXT NOT NULL DEFAULT '',
                payload TEXT NOT NULL,
                style_json TEXT NOT NULL DEFAULT '{}',
                is_pinned INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_qr_user_pin_date ON qr_items(user_id, is_pinned DESC, updated_at DESC)"
        )
        conn.commit()


try:
    init_db()
except Exception as exc:
    logger.warning(f"Inisialisasi DB ShedapQR tertunda: {exc}")


def normalize_user_id(user_id) -> str:
    """Normalisasi user_id menjadi string aman."""
    if user_id is None:
        return "default"
    s = str(user_id).strip()
    return s if s else "default"


def _row_to_dict(row: sqlite3.Row) -> Dict:
    d = dict(row)
    style_raw = d.pop("style_json", "{}") or "{}"
    try:
        d["style"] = json.loads(style_raw)
        if not isinstance(d["style"], dict):
            d["style"] = {}
    except Exception:
        d["style"] = {}
    d["is_pinned"] = bool(d.get("is_pinned", 0))
    d["type_label"] = TYPE_LABELS.get(d.get("qr_type", "text"), "Teks Bebas")
    return d


def get_stats(user_id: str) -> Dict:
    """Mengambil ringkasan jumlah item QR milik pengguna."""
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN mode = 'created' THEN 1 ELSE 0 END) AS created_count,
                SUM(CASE WHEN mode = 'scanned' THEN 1 ELSE 0 END) AS scanned_count,
                SUM(CASE WHEN is_pinned = 1 THEN 1 ELSE 0 END) AS pinned_count
            FROM qr_items
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()

    return {
        "total": int(row["total"] or 0),
        "created_count": int(row["created_count"] or 0),
        "scanned_count": int(row["scanned_count"] or 0),
        "pinned_count": int(row["pinned_count"] or 0),
    }


def list_items(
    user_id: str,
    mode: Optional[str] = None,
    search: Optional[str] = None,
    pinned_only: bool = False,
    limit: int = 100,
) -> List[Dict]:
    """Mengambil daftar riwayat QR berdasarkan filter."""
    uid = normalize_user_id(user_id)
    clauses = ["user_id = ?"]
    params: List = [uid]

    if mode in ("created", "scanned"):
        clauses.append("mode = ?")
        params.append(mode)

    if pinned_only:
        clauses.append("is_pinned = 1")

    if search and search.strip():
        q = f"%{search.strip()}%"
        clauses.append("(title LIKE ? OR payload LIKE ? OR qr_type LIKE ?)")
        params.extend([q, q, q])

    safe_limit = max(1, min(int(limit or 100), 250))
    where_sql = " AND ".join(clauses)
    params.append(safe_limit)

    with _get_conn() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM qr_items
            WHERE {where_sql}
            ORDER BY is_pinned DESC, updated_at DESC, id DESC
            LIMIT ?
            """,
            params,
        ).fetchall()

    return [_row_to_dict(r) for r in rows]


def create_item(
    user_id: str,
    payload: str,
    mode: str = "created",
    qr_type: Optional[str] = None,
    title: Optional[str] = None,
    style: Optional[Dict] = None,
    is_pinned: bool = False,
) -> Dict:
    """Menyimpan QR baru (created atau scanned) ke SQLite."""
    uid = normalize_user_id(user_id)
    clean_payload = (payload or "").strip()
    if not clean_payload:
        raise ValueError("Konten QR tidak boleh kosong.")
    if len(clean_payload.encode("utf-8")) > 2953:
        raise ValueError("Konten QR terlalu panjang (maksimal 2953 byte).")

    clean_mode = "scanned" if mode == "scanned" else "created"
    parsed = parse_qr_payload(clean_payload)
    clean_type = (qr_type or parsed["type"] or "text").strip().lower()
    if clean_type not in TYPE_LABELS:
        clean_type = parsed["type"]

    clean_title = (title or "").strip() or parsed["suggested_title"]
    clean_style = style if isinstance(style, dict) else {}
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    pin_int = 1 if is_pinned else 0

    with _get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO qr_items (
                user_id, mode, qr_type, title, payload, style_json, is_pinned, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid,
                clean_mode,
                clean_type,
                clean_title[:120],
                clean_payload,
                json.dumps(clean_style, ensure_ascii=False),
                pin_int,
                now_iso,
                now_iso,
            ),
        )
        item_id = cur.lastrowid
        row = conn.execute("SELECT * FROM qr_items WHERE id = ?", (item_id,)).fetchone()
        conn.commit()

    return _row_to_dict(row)


def update_item(
    user_id: str,
    item_id: int,
    title: Optional[str] = None,
    is_pinned: Optional[bool] = None,
    payload: Optional[str] = None,
    qr_type: Optional[str] = None,
    style: Optional[Dict] = None,
) -> Optional[Dict]:
    """Memperbarui judul, pin, konten, tipe, atau gaya QR."""
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        existing = conn.execute(
            "SELECT * FROM qr_items WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
        if not existing:
            return None

        new_payload = existing["payload"]
        if payload is not None:
            candidate = payload.strip()
            if not candidate:
                raise ValueError("Konten QR tidak boleh kosong.")
            if len(candidate.encode("utf-8")) > 2953:
                raise ValueError("Konten QR terlalu panjang (maksimal 2953 byte).")
            new_payload = candidate

        new_type = existing["qr_type"]
        if qr_type is not None and qr_type.strip().lower() in TYPE_LABELS:
            new_type = qr_type.strip().lower()

        new_title = existing["title"]
        if title is not None and title.strip():
            new_title = title.strip()[:120]

        new_pin = existing["is_pinned"]
        if is_pinned is not None:
            new_pin = 1 if is_pinned else 0

        new_style_json = existing["style_json"]
        if style is not None and isinstance(style, dict):
            new_style_json = json.dumps(style, ensure_ascii=False)

        now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        conn.execute(
            """
            UPDATE qr_items
            SET title = ?, is_pinned = ?, payload = ?, qr_type = ?, style_json = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (new_title, new_pin, new_payload, new_type, new_style_json, now_iso, int(item_id), uid),
        )
        updated = conn.execute("SELECT * FROM qr_items WHERE id = ?", (int(item_id),)).fetchone()
        conn.commit()

    return _row_to_dict(updated) if updated else None


def delete_item(user_id: str, item_id: int) -> bool:
    """Menghapus item QR dari riwayat pengguna."""
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM qr_items WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        )
        conn.commit()
        return cur.rowcount > 0


# ==============================================================================
# QR MATRIX & PILLOW HIGH-DPI PNG RENDERER
# ==============================================================================

def _parse_hex_color(color: Optional[str], default: Tuple[int, int, int]) -> Tuple[int, int, int]:
    if not color or not isinstance(color, str):
        return default
    c = color.strip().lstrip("#")
    if len(c) == 3 and re.match(r"^[0-9a-fA-F]{3}$", c):
        c = "".join(ch * 2 for ch in c)
    if len(c) == 6 and re.match(r"^[0-9a-fA-F]{6}$", c):
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16))
    return default


def generate_matrix(payload: str, ecc: str = "M") -> Dict:
    """Menghasilkan matrix boolean QR code (tanpa quiet zone)."""
    clean_payload = (payload or "").strip()
    if not clean_payload:
        raise ValueError("Konten QR tidak boleh kosong.")
    if len(clean_payload.encode("utf-8")) > 2953:
        raise ValueError("Konten QR melebihi kapasitas maksimal (2953 byte).")

    ecc_clean = str(ecc or "M").strip().upper()
    if ecc_clean not in ECC_MAP:
        ecc_clean = "M"

    qr = qrcode.QRCode(
        version=None,
        error_correction=ECC_MAP[ecc_clean],
        box_size=1,
        border=0,
    )
    qr.add_data(clean_payload)
    qr.make(fit=True)
    raw_matrix = qr.get_matrix()
    matrix = [[bool(cell) for cell in row] for row in raw_matrix]
    return {
        "matrix": matrix,
        "size": len(matrix),
        "version": int(qr.version or 1),
        "ecc": ecc_clean,
    }


def _is_in_finder(r: int, c: int, n: int) -> bool:
    if r < 7 and c < 7:
        return True
    if r < 7 and c >= n - 7:
        return True
    if r >= n - 7 and c < 7:
        return True
    return False


def _draw_finder_eye(
    draw: ImageDraw.ImageDraw,
    x0: float,
    y0: float,
    mod: float,
    eye_style: str,
    fg: Tuple[int, int, int],
    bg: Tuple[int, int, int],
) -> None:
    size7 = mod * 7.0
    if eye_style == "circle":
        draw.ellipse([x0, y0, x0 + size7, y0 + size7], fill=fg)
        draw.ellipse([x0 + mod, y0 + mod, x0 + 6 * mod, y0 + 6 * mod], fill=bg)
        draw.ellipse([x0 + 2 * mod, y0 + 2 * mod, x0 + 5 * mod, y0 + 5 * mod], fill=fg)
    elif eye_style == "rounded":
        r_outer = mod * 1.9
        r_mid = mod * 1.35
        r_inner = mod * 0.9
        draw.rounded_rectangle([x0, y0, x0 + size7, y0 + size7], radius=r_outer, fill=fg)
        draw.rounded_rectangle([x0 + mod, y0 + mod, x0 + 6 * mod, y0 + 6 * mod], radius=r_mid, fill=bg)
        draw.rounded_rectangle([x0 + 2 * mod, y0 + 2 * mod, x0 + 5 * mod, y0 + 5 * mod], radius=r_inner, fill=fg)
    else:
        draw.rectangle([x0, y0, x0 + size7, y0 + size7], fill=fg)
        draw.rectangle([x0 + mod, y0 + mod, x0 + 6 * mod, y0 + 6 * mod], fill=bg)
        draw.rectangle([x0 + 2 * mod, y0 + 2 * mod, x0 + 5 * mod, y0 + 5 * mod], fill=fg)


def _load_bold_font(size_px: int) -> ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size_px)
        except Exception:
            continue
    return ImageFont.load_default()


def render_qr_png(
    payload: str,
    fg_color: str = "#0F172A",
    bg_color: str = "#FFFFFF",
    dot_style: str = "rounded",
    eye_style: str = "rounded",
    ecc: str = "M",
    frame_style: str = "none",
    frame_text: str = "SCAN ME",
    size_px: int = 960,
) -> bytes:
    """Merender QR Code PNG resolusi tinggi beserta gaya modul, sudut, dan bingkai."""
    mat_info = generate_matrix(payload, ecc=ecc)
    matrix = mat_info["matrix"]
    n = mat_info["size"]

    fg = _parse_hex_color(fg_color, (15, 23, 42))
    bg = _parse_hex_color(bg_color, (255, 255, 255))
    dot = dot_style if dot_style in ("square", "rounded", "dots", "classy") else "rounded"
    eye = eye_style if eye_style in ("square", "rounded", "circle") else "rounded"
    frame = frame_style if frame_style in ("none", "card", "pill_bottom", "badge_top") else "none"
    label_txt = (frame_text or "SCAN ME").strip()[:28] or "SCAN ME"

    out_w = max(320, min(int(size_px or 960), 2048))
    quiet = 4
    top_extra = 0
    bottom_extra = 0
    outer_pad = 0

    if frame == "card":
        outer_pad = int(out_w * 0.05)
    elif frame == "pill_bottom":
        outer_pad = int(out_w * 0.05)
        bottom_extra = int(out_w * 0.14)
    elif frame == "badge_top":
        outer_pad = int(out_w * 0.05)
        top_extra = int(out_w * 0.14)

    qr_box = out_w - outer_pad * 2
    out_h = out_w + top_extra + bottom_extra

    # Background canvas
    canvas_bg = (241, 245, 249) if frame != "none" else bg
    img = Image.new("RGB", (out_w, out_h), canvas_bg)
    draw = ImageDraw.Draw(img)

    if frame != "none":
        card_radius = int(out_w * 0.06)
        draw.rounded_rectangle(
            [outer_pad // 2, outer_pad // 2, out_w - outer_pad // 2, out_h - outer_pad // 2],
            radius=card_radius,
            fill=bg,
            outline=(226, 232, 240),
            width=max(2, out_w // 320),
        )

    qr_x0 = outer_pad
    qr_y0 = outer_pad + top_extra
    mod = qr_box / float(n + quiet * 2)
    origin_x = qr_x0 + quiet * mod
    origin_y = qr_y0 + quiet * mod

    # Data modules
    for r in range(n):
        for c in range(n):
            if not matrix[r][c] or _is_in_finder(r, c, n):
                continue
            x0 = origin_x + c * mod
            y0 = origin_y + r * mod
            x1 = x0 + mod
            y1 = y0 + mod
            if dot == "dots":
                pad = mod * 0.11
                draw.ellipse([x0 + pad, y0 + pad, x1 - pad, y1 - pad], fill=fg)
            elif dot == "rounded":
                pad = mod * 0.06
                draw.rounded_rectangle(
                    [x0 + pad, y0 + pad, x1 - pad, y1 - pad],
                    radius=mod * 0.34,
                    fill=fg,
                )
            elif dot == "classy":
                pad = mod * 0.05
                # Connect horizontally with neighbors for sleek capsule look
                has_left = c > 0 and matrix[r][c - 1] and not _is_in_finder(r, c - 1, n)
                has_right = c + 1 < n and matrix[r][c + 1] and not _is_in_finder(r, c + 1, n)
                lx = x0 if has_left else x0 + pad
                rx = x1 if has_right else x1 - pad
                draw.rounded_rectangle(
                    [lx, y0 + pad, rx, y1 - pad],
                    radius=mod * 0.38 if (not has_left or not has_right) else 0,
                    fill=fg,
                )
            else:
                draw.rectangle([x0, y0, x1 + 0.5, y1 + 0.5], fill=fg)

    # 3 Finder patterns
    for fr, fc in ((0, 0), (0, n - 7), (n - 7, 0)):
        _draw_finder_eye(
            draw,
            origin_x + fc * mod,
            origin_y + fr * mod,
            mod,
            eye,
            fg,
            bg,
        )

    # Frame banners
    if frame in ("pill_bottom", "badge_top"):
        font_sz = max(18, int(out_w * 0.044))
        font = _load_bold_font(font_sz)
        bbox = draw.textbbox((0, 0), label_txt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]

        if frame == "pill_bottom":
            pill_w = min(out_w - outer_pad * 2, max(int(out_w * 0.44), tw + int(out_w * 0.12)))
            pill_h = int(bottom_extra * 0.68)
            px0 = (out_w - pill_w) // 2
            py0 = qr_y0 + qr_box + (bottom_extra - pill_h) // 2
            draw.rounded_rectangle([px0, py0, px0 + pill_w, py0 + pill_h], radius=pill_h // 2, fill=fg)
            tx = px0 + (pill_w - tw) // 2 - bbox[0]
            ty = py0 + (pill_h - th) // 2 - bbox[1]
            draw.text((tx, ty), label_txt, fill=bg, font=font)
        else:
            band_h = int(top_extra * 0.72)
            bx0 = outer_pad
            by0 = outer_pad + (top_extra - band_h) // 2
            bw = out_w - outer_pad * 2
            draw.rounded_rectangle([bx0, by0, bx0 + bw, by0 + band_h], radius=int(out_w * 0.03), fill=fg)
            tx = bx0 + (bw - tw) // 2 - bbox[0]
            ty = by0 + (band_h - th) // 2 - bbox[1]
            draw.text((tx, ty), label_txt, fill=bg, font=font)

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()
