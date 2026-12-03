"""
Layanan inti ShedapPDF: SQLite WAL history, inspeksi halaman, Merge, Split, Reorder/Rotate,
Foto ke PDF, Watermark (pypdf 7 compatible), dan Proteksi/Buka Password.
"""

import base64
import io
import os
import re
import sqlite3
import subprocess
import tempfile
import threading
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import pypdf
from fpdf import FPDF
from PIL import Image, ImageOps

from .constants import (
    MAX_FILES_PER_OP,
    MAX_HISTORY_PER_USER,
    MAX_UPLOAD_BYTES,
    PDF_TOOLS,
    format_bytes,
    parse_page_spec,
    sanitize_filename,
)

PDF_DIR = Path(__file__).resolve().parent.parent.parent / "cache" / "pdf"
PDF_FILES_DIR = PDF_DIR / "files"
PDF_THUMBS_DIR = PDF_DIR / "thumbs"
PDF_DB_PATH = PDF_DIR / "shedappdf.db"

FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

_DB_LOCK = threading.Lock()
_DB_READY = False


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _get_conn() -> sqlite3.Connection:
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    PDF_FILES_DIR.mkdir(parents=True, exist_ok=True)
    PDF_THUMBS_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(PDF_DB_PATH), check_same_thread=False, timeout=15.0)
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
                CREATE TABLE IF NOT EXISTS pdf_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    tool TEXT NOT NULL,
                    title TEXT NOT NULL,
                    filename TEXT NOT NULL,
                    stored_name TEXT NOT NULL,
                    page_count INTEGER NOT NULL DEFAULT 0,
                    file_size INTEGER NOT NULL DEFAULT 0,
                    summary TEXT DEFAULT '',
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_pdf_history_user_created ON pdf_history(user_id, created_at DESC)"
            )
            conn.commit()
        _DB_READY = True


def _validate_pdf_bytes(raw_bytes: bytes) -> None:
    if not raw_bytes:
        raise ValueError("Berkas PDF kosong.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError(f"Ukuran berkas melebihi batas maksimum ({format_bytes(MAX_UPLOAD_BYTES)}).")
    if b"%PDF-" not in raw_bytes[:1024]:
        raise ValueError("Berkas yang diunggah bukan dokumen PDF yang valid.")


def _open_reader(raw_bytes: bytes, password: str = "") -> pypdf.PdfReader:
    _validate_pdf_bytes(raw_bytes)
    try:
        reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Berkas PDF rusak atau tidak dapat dibaca ({exc}).") from exc

    if reader.is_encrypted:
        pwd = str(password or "")
        if not pwd:
            raise ValueError("PDF ini terkunci password. Masukkan password terlebih dahulu.")
        try:
            res = reader.decrypt(pwd)
        except pypdf.errors.DependencyError as exc:
            raise ValueError("PDF menggunakan enkripsi AES-256 yang belum didukung di server ini.") from exc
        except Exception as exc:
            raise ValueError(f"Gagal membuka enkripsi PDF: {exc}") from exc
        if res == 0:
            raise ValueError("Password PDF salah.")
    return reader


def _render_pdf_thumbnails_b64(
    raw_bytes: bytes,
    password: str = "",
    max_pages: int = 24,
    scale_px: int = 240,
) -> Dict[int, str]:
    """Merender thumbnail JPEG halaman 1..max_pages PDF ke data URL base64 menggunakan pdftoppm."""
    max_p = max(1, min(24, int(max_pages or 24)))
    scale = max(120, min(360, int(scale_px or 240)))
    thumbs: Dict[int, str] = {}
    try:
        with tempfile.TemporaryDirectory(prefix="shedap_pdf_th_") as tmpdir:
            tmp = Path(tmpdir)
            in_pdf = tmp / "input.pdf"
            in_pdf.write_bytes(raw_bytes)
            out_prefix = str(tmp / "page")
            cmd = [
                "pdftoppm",
                "-jpeg",
                "-jpegopt",
                "quality=72",
                "-scale-to",
                str(scale),
                "-f",
                "1",
                "-l",
                str(max_p),
            ]
            if password:
                cmd.extend(["-upw", str(password)])
            cmd.extend([str(in_pdf), out_prefix])
            proc = subprocess.run(cmd, capture_output=True, timeout=12, check=False)
            if proc.returncode != 0:
                return {}
            for img_path in sorted(tmp.glob("page-*.jpg")):
                m = re.search(r"-(\d+)\.jpg$", img_path.name)
                if not m:
                    continue
                pg_num = int(m.group(1))
                b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
                thumbs[pg_num] = f"data:image/jpeg;base64,{b64}"
    except Exception:
        return {}
    return thumbs


def _delete_thumb_file(stored_name: str) -> None:
    if not stored_name:
        return
    try:
        thumb_path = (PDF_THUMBS_DIR / f"{stored_name}.jpg").resolve()
        if thumb_path.parent == PDF_THUMBS_DIR.resolve() and thumb_path.exists():
            thumb_path.unlink()
    except OSError:
        pass


def inspect_pdf(
    raw_bytes: bytes,
    password: str = "",
    include_thumbs: bool = False,
    max_thumbs: int = 24,
    scale_px: int = 240,
) -> Dict:
    """Memeriksa metadata, status enkripsi, jumlah halaman, ukuran, dan opsional thumbnail halaman PDF."""
    _validate_pdf_bytes(raw_bytes)
    try:
        reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Berkas PDF rusak atau tidak dapat dibaca ({exc}).") from exc

    is_enc = bool(reader.is_encrypted)
    if is_enc:
        pwd = str(password or "")
        if not pwd:
            return {
                "is_encrypted": True,
                "unlocked": False,
                "page_count": 0,
                "file_size": len(raw_bytes),
                "file_size_label": format_bytes(len(raw_bytes)),
                "pages": [],
                "thumbs_rendered": 0,
            }
        try:
            res = reader.decrypt(pwd)
        except pypdf.errors.DependencyError as exc:
            raise ValueError("PDF menggunakan enkripsi AES-256 yang belum didukung di server ini.") from exc
        if res == 0:
            raise ValueError("Password PDF salah.")

    total = len(reader.pages)
    thumbs: Dict[int, str] = {}
    if include_thumbs and total > 0:
        thumbs = _render_pdf_thumbnails_b64(
            raw_bytes,
            password=password if is_enc else "",
            max_pages=min(total, max_thumbs),
            scale_px=scale_px,
        )

    pages: List[Dict] = []
    for idx, page in enumerate(reader.pages[:200]):
        w_pt = round(float(page.mediabox.width), 1)
        h_pt = round(float(page.mediabox.height), 1)
        rot = int(page.get("/Rotate") or 0) % 360
        eff_w, eff_h = (h_pt, w_pt) if rot in (90, 270) else (w_pt, h_pt)
        page_entry = {
            "page": idx + 1,
            "width_pt": w_pt,
            "height_pt": h_pt,
            "rotation": rot,
            "orientation": "landscape" if eff_w > eff_h else "portrait",
        }
        if include_thumbs:
            page_entry["thumb"] = thumbs.get(idx + 1, "")
        pages.append(page_entry)

    return {
        "is_encrypted": is_enc,
        "unlocked": True,
        "page_count": total,
        "file_size": len(raw_bytes),
        "file_size_label": format_bytes(len(raw_bytes)),
        "pages": pages,
        "thumbs_rendered": len(thumbs),
    }


def _writer_to_bytes(writer: pypdf.PdfWriter) -> bytes:
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def op_merge_pdfs(files: List[Tuple[str, bytes]]) -> Tuple[bytes, Dict]:
    """Menggabungkan 2..20 berkas PDF menjadi satu dokumen tunggal."""
    if len(files) < 2:
        raise ValueError("Pilih minimal 2 berkas PDF untuk digabungkan.")
    if len(files) > MAX_FILES_PER_OP:
        raise ValueError(f"Maksimal {MAX_FILES_PER_OP} berkas PDF dalam sekali penggabungan.")

    writer = pypdf.PdfWriter()
    total_pages = 0
    for idx, (fname, raw_bytes) in enumerate(files):
        try:
            reader = _open_reader(raw_bytes)
        except ValueError as ve:
            label = os.path.basename(fname or f"File #{idx + 1}")
            raise ValueError(f"{label}: {ve}") from ve
        for page in reader.pages:
            writer.add_page(page)
            total_pages += 1

    out_bytes = _writer_to_bytes(writer)
    return out_bytes, {
        "page_count": total_pages,
        "summary": f"Gabungan {len(files)} file ({total_pages} hal)",
    }


def op_split_pdf(raw_bytes: bytes, page_spec: str, password: str = "") -> Tuple[bytes, Dict]:
    """Mengekstrak halaman tertentu dari dokumen PDF berdasarkan rentang/keyword."""
    reader = _open_reader(raw_bytes, password=password)
    total = len(reader.pages)
    indices = parse_page_spec(page_spec, total)

    writer = pypdf.PdfWriter()
    for idx in indices:
        writer.add_page(reader.pages[idx])

    out_bytes = _writer_to_bytes(writer)
    return out_bytes, {
        "page_count": len(indices),
        "summary": f"Ekstrak {len(indices)} hal ({page_spec.strip()})",
    }


def op_reorder_pdf(raw_bytes: bytes, plan: List[Dict], password: str = "") -> Tuple[bytes, Dict]:
    """Mengatur ulang urutan, menghapus, dan memutar halaman PDF sesuai rencana pengguna."""
    if not isinstance(plan, list) or not plan:
        raise ValueError("Daftar susunan halaman kosong. Minimal sisakan 1 halaman.")

    reader = _open_reader(raw_bytes, password=password)
    total = len(reader.pages)
    writer = pypdf.PdfWriter()

    rotated_count = 0
    for entry in plan:
        if not isinstance(entry, dict):
            raise ValueError("Format rencana susunan halaman tidak valid.")
        try:
            page_num = int(entry.get("page") or 0)
            rot = int(entry.get("rotate") or 0) % 360
        except (TypeError, ValueError) as exc:
            raise ValueError("Nomor halaman atau sudut rotasi tidak valid.") from exc

        if page_num < 1 or page_num > total:
            raise ValueError(f"Halaman {page_num} di luar batas dokumen (1-{total}).")
        if rot not in (0, 90, 180, 270):
            raise ValueError("Sudut rotasi harus kelipatan 90 derajat (0, 90, 180, 270).")

        dst_page = writer.add_page(reader.pages[page_num - 1])
        if rot:
            dst_page.rotate(rot)
            rotated_count += 1

    out_bytes = _writer_to_bytes(writer)
    summary = f"Susun {len(plan)} halaman"
    if rotated_count:
        summary += f" ({rotated_count} diputar)"
    return out_bytes, {
        "page_count": len(plan),
        "summary": summary,
    }


def op_images_to_pdf(
    images: List[Tuple[str, bytes]],
    page_size: str = "a4",
    orientation: str = "auto",
    margin_mm: int = 10,
) -> Tuple[bytes, Dict]:
    """Mengonversi 1..20 foto JPG/PNG menjadi PDF A4, Letter, atau ukuran pas gambar."""
    if not images:
        raise ValueError("Pilih minimal 1 foto untuk dijadikan PDF.")
    if len(images) > MAX_FILES_PER_OP:
        raise ValueError(f"Maksimal {MAX_FILES_PER_OP} foto dalam sekali konversi.")

    size_key = str(page_size or "a4").strip().lower()
    if size_key not in ("a4", "letter", "fit"):
        size_key = "a4"
    orient_key = str(orientation or "auto").strip().lower()
    if orient_key not in ("auto", "portrait", "landscape"):
        orient_key = "auto"
    margin = max(0, min(25, int(margin_mm if margin_mm is not None else 10)))

    paper_dims = {
        "a4": (210.0, 297.0),
        "letter": (215.9, 279.4),
    }

    pdf = FPDF(unit="mm")
    pdf.set_auto_page_break(False)

    for idx, (fname, img_bytes) in enumerate(images):
        if not img_bytes:
            raise ValueError(f"Foto #{idx + 1} kosong.")
        if len(img_bytes) > MAX_UPLOAD_BYTES:
            raise ValueError(f"Ukuran foto '{os.path.basename(fname or 'gambar')}' terlalu besar.")

        try:
            with Image.open(io.BytesIO(img_bytes)) as im:
                im = ImageOps.exif_transpose(im)
                if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
                    rgba = im.convert("RGBA")
                    bg = Image.new("RGB", rgba.size, (255, 255, 255))
                    bg.paste(rgba, mask=rgba.split()[3])
                    rgb = bg
                else:
                    rgb = im.convert("RGB")

                # Batasi resolusi super besar agar PDF cepat diproses namun tetap tajam cetak
                max_dim = 2600
                if max(rgb.size) > max_dim:
                    rgb.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

                w_px, h_px = rgb.size
                jpg_buf = io.BytesIO()
                rgb.save(jpg_buf, format="JPEG", quality=92, optimize=True)
                jpg_buf.seek(0)
        except Exception as exc:
            label = os.path.basename(fname or f"Foto #{idx + 1}")
            raise ValueError(f"{label}: Berkas bukan gambar yang didukung ({exc}).") from exc

        if size_key == "fit":
            # Konversi px ke mm pada ~150 DPI, jaga minimum 40mm
            scale = 25.4 / 150.0
            pg_w = max(40.0, w_px * scale)
            pg_h = max(40.0, h_px * scale)
            if pg_w > 500.0 or pg_h > 500.0:
                ratio = min(500.0 / pg_w, 500.0 / pg_h)
                pg_w *= ratio
                pg_h *= ratio
            pdf.add_page(format=(pg_w, pg_h))
            pdf.image(jpg_buf, x=0, y=0, w=pg_w, h=pg_h)
        else:
            pw, ph = paper_dims[size_key]
            use_landscape = (orient_key == "landscape") or (orient_key == "auto" and w_px > h_px)
            if use_landscape:
                pg_w, pg_h = max(pw, ph), min(pw, ph)
                pdf.add_page(orientation="L", format=size_key.upper() if size_key == "a4" else "Letter")
            else:
                pg_w, pg_h = min(pw, ph), max(pw, ph)
                pdf.add_page(orientation="P", format=size_key.upper() if size_key == "a4" else "Letter")

            avail_w = max(10.0, pg_w - 2 * margin)
            avail_h = max(10.0, pg_h - 2 * margin)
            img_ratio = w_px / max(1, h_px)
            box_ratio = avail_w / avail_h

            if img_ratio > box_ratio:
                draw_w = avail_w
                draw_h = avail_w / img_ratio
            else:
                draw_h = avail_h
                draw_w = avail_h * img_ratio

            pos_x = (pg_w - draw_w) / 2.0
            pos_y = (pg_h - draw_h) / 2.0
            pdf.image(jpg_buf, x=pos_x, y=pos_y, w=draw_w, h=draw_h)

    out_bytes = bytes(pdf.output())
    size_label = "Pas Gambar" if size_key == "fit" else size_key.upper()
    return out_bytes, {
        "page_count": len(images),
        "summary": f"{len(images)} foto -> PDF ({size_label})",
    }


def _parse_hex_rgb(color_hex: str) -> Tuple[int, int, int]:
    cleaned = str(color_hex or "#C8232C").strip().lstrip("#")
    if re.fullmatch(r"[0-9a-fA-F]{6}", cleaned):
        return int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16)
    return 200, 35, 44


def op_watermark_pdf(
    raw_bytes: bytes,
    text: str,
    opacity: float = 0.22,
    color_hex: str = "#C8232C",
    font_size: int = 40,
    position: str = "diagonal",
    password: str = "",
) -> Tuple[bytes, Dict]:
    """Menempelkan cap teks watermark ke setiap halaman PDF (kompatibel pypdf 7.0.0)."""
    wm_text = str(text or "").strip()
    if not wm_text:
        raise ValueError("Teks watermark tidak boleh kosong.")
    if len(wm_text) > 80:
        raise ValueError("Teks watermark maksimal 80 karakter.")

    alpha = max(0.08, min(0.85, float(opacity if opacity is not None else 0.22)))
    fsize = max(14, min(96, int(font_size if font_size is not None else 40)))
    pos_mode = str(position or "diagonal").strip().lower()
    if pos_mode not in ("diagonal", "center", "tile"):
        pos_mode = "diagonal"
    r, g, b = _parse_hex_rgb(color_hex)

    reader = _open_reader(raw_bytes, password=password)
    writer = pypdf.PdfWriter()
    has_dejavu = os.path.exists(FONT_BOLD_PATH)

    for src_page in reader.pages:
        dst_page = writer.add_page(src_page)
        w_pt = max(72.0, float(dst_page.mediabox.width))
        h_pt = max(72.0, float(dst_page.mediabox.height))

        wm = FPDF(unit="pt", format=(w_pt, h_pt))
        wm.add_page()
        wm.set_auto_page_break(False)

        if has_dejavu:
            wm.add_font("DejaVuSans", "B", FONT_BOLD_PATH)
            wm.set_font("DejaVuSans", "B", fsize)
        else:
            wm.set_font("Helvetica", "B", fsize)
        wm.set_text_color(r, g, b)

        with wm.local_context(fill_opacity=alpha):
            if pos_mode == "center":
                wm.set_xy(0, (h_pt - fsize) / 2.0)
                wm.cell(w_pt, fsize * 1.2, wm_text, align="C")
            elif pos_mode == "tile":
                tile_size = max(12, int(fsize * 0.62))
                wm.set_font_size(tile_size)
                cols = [w_pt * 0.2, w_pt * 0.5, w_pt * 0.8]
                rows = [h_pt * 0.2, h_pt * 0.5, h_pt * 0.8]
                box_w = w_pt * 0.48
                for ry in rows:
                    for cx in cols:
                        with wm.rotation(35, x=cx, y=ry):
                            wm.set_xy(cx - box_w / 2.0, ry - tile_size * 0.6)
                            wm.cell(box_w, tile_size * 1.2, wm_text, align="C")
            else:
                with wm.rotation(45, x=w_pt / 2.0, y=h_pt / 2.0):
                    wm.set_xy(0, (h_pt - fsize) / 2.0)
                    wm.cell(w_pt, fsize * 1.2, wm_text, align="C")

        wm_page = pypdf.PdfReader(io.BytesIO(bytes(wm.output()))).pages[0]
        dst_page.merge_page(wm_page)

    out_bytes = _writer_to_bytes(writer)
    return out_bytes, {
        "page_count": len(reader.pages),
        "summary": f"Watermark '{wm_text[:24]}' ({pos_mode})",
    }


def op_protect_pdf(
    raw_bytes: bytes,
    mode: str,
    password: str,
    current_password: str = "",
) -> Tuple[bytes, Dict]:
    """Mengunci PDF dengan kata sandi atau menghapus proteksi password PDF."""
    op_mode = str(mode or "lock").strip().lower()
    if op_mode not in ("lock", "unlock"):
        raise ValueError("Mode proteksi tidak dikenal. Gunakan 'lock' atau 'unlock'.")

    pwd = str(password or "").strip()
    if not pwd:
        raise ValueError("Masukkan password terlebih dahulu.")

    if op_mode == "lock":
        reader = _open_reader(raw_bytes, password=current_password)
        writer = pypdf.PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
        writer.encrypt(pwd)
        out_bytes = _writer_to_bytes(writer)
        return out_bytes, {
            "page_count": len(reader.pages),
            "summary": f"PDF dikunci password ({len(reader.pages)} hal)",
        }

    reader = _open_reader(raw_bytes, password=pwd)
    if not reader.is_encrypted:
        raise ValueError("Dokumen PDF ini sudah tidak terkunci password.")
    writer = pypdf.PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    out_bytes = _writer_to_bytes(writer)
    return out_bytes, {
        "page_count": len(reader.pages),
        "summary": f"Kunci password dibuka ({len(reader.pages)} hal)",
    }


def _row_to_dict(row: sqlite3.Row) -> Dict:
    item = dict(row)
    item["file_size_label"] = format_bytes(int(item.get("file_size") or 0))
    tool_meta = PDF_TOOLS.get(item.get("tool") or "", {})
    item["tool_label"] = tool_meta.get("label") or str(item.get("tool") or "PDF").upper()
    return item


def save_result(
    user_id: str,
    tool: str,
    title: str,
    filename: str,
    pdf_bytes: bytes,
    page_count: int,
    summary: str = "",
) -> Dict:
    """Menyimpan berkas PDF hasil olahan ke cache lokal & mencatat riwayatnya di SQLite."""
    _ensure_db()
    uid = str(user_id or "default")
    safe_name = sanitize_filename(filename)
    stored_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"
    target = PDF_FILES_DIR / stored_name
    target.write_bytes(pdf_bytes)

    now = _now_str()
    clean_title = (str(title or "").strip() or safe_name[:-4])[:100]
    clean_summary = str(summary or "").strip()[:160]
    file_size = len(pdf_bytes)

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO pdf_history
                (user_id, tool, title, filename, stored_name, page_count, file_size, summary, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (uid, str(tool), clean_title, safe_name, stored_name, int(page_count), file_size, clean_summary, now),
            )
            new_id = int(cur.lastrowid)

            # Pangkas riwayat lama melebihi MAX_HISTORY_PER_USER beserta berkas fisiknya
            old_rows = conn.execute(
                """
                SELECT id, stored_name FROM pdf_history
                WHERE user_id = ?
                ORDER BY id DESC
                LIMIT -1 OFFSET ?
                """,
                (uid, MAX_HISTORY_PER_USER),
            ).fetchall()
            for r in old_rows:
                old_path = (PDF_FILES_DIR / str(r["stored_name"])).resolve()
                if old_path.parent == PDF_FILES_DIR.resolve() and old_path.exists():
                    try:
                        old_path.unlink()
                    except OSError:
                        pass
                _delete_thumb_file(str(r["stored_name"]))
                conn.execute("DELETE FROM pdf_history WHERE id = ?", (int(r["id"]),))

            conn.commit()
            row = conn.execute("SELECT * FROM pdf_history WHERE id = ?", (new_id,)).fetchone()
            return _row_to_dict(row)


def list_history(user_id: str, search: Optional[str] = None, limit: int = 50) -> List[Dict]:
    """Mengambil riwayat berkas PDF pengguna terbaru."""
    _ensure_db()
    uid = str(user_id or "default")
    lim = max(1, min(100, int(limit or 50)))
    q = str(search or "").strip()

    with _get_conn() as conn:
        if q:
            like = f"%{q}%"
            rows = conn.execute(
                """
                SELECT * FROM pdf_history
                WHERE user_id = ? AND (title LIKE ? OR filename LIKE ? OR summary LIKE ? OR tool LIKE ?)
                ORDER BY id DESC LIMIT ?
                """,
                (uid, like, like, like, like, lim),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM pdf_history WHERE user_id = ? ORDER BY id DESC LIMIT ?",
                (uid, lim),
            ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_history_item(user_id: str, item_id: int) -> Optional[Dict]:
    """Mengambil detail 1 entri riwayat milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM pdf_history WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
    return _row_to_dict(row) if row else None


def get_history_file_bytes(user_id: str, item_id: int) -> Optional[Tuple[bytes, Dict]]:
    """Membaca isi biner PDF tersimpan secara aman (anti path traversal)."""
    item = get_history_item(user_id, item_id)
    if not item:
        return None
    target = (PDF_FILES_DIR / str(item["stored_name"])).resolve()
    if target.parent != PDF_FILES_DIR.resolve() or not target.exists():
        return None
    return target.read_bytes(), item


def get_history_thumbnail_bytes(user_id: str, item_id: int) -> Optional[bytes]:
    """Mengambil atau merender thumbnail JPEG halaman 1 untuk item riwayat PDF (dengan cache disk)."""
    _ensure_db()
    item = get_history_item(user_id, item_id)
    if not item:
        return None
    stored_name = str(item.get("stored_name") or "")
    if not stored_name:
        return None

    PDF_THUMBS_DIR.mkdir(parents=True, exist_ok=True)
    thumb_path = (PDF_THUMBS_DIR / f"{stored_name}.jpg").resolve()
    if thumb_path.parent != PDF_THUMBS_DIR.resolve():
        return None
    if thumb_path.exists():
        try:
            return thumb_path.read_bytes()
        except OSError:
            pass

    loaded = get_history_file_bytes(user_id, item_id)
    if not loaded:
        return None
    raw_bytes, _ = loaded
    try:
        reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
        if reader.is_encrypted or len(reader.pages) == 0:
            return None
    except Exception:
        return None

    try:
        with tempfile.TemporaryDirectory(prefix="shedap_pdf_hist_") as tmpdir:
            tmp = Path(tmpdir)
            in_pdf = tmp / "input.pdf"
            in_pdf.write_bytes(raw_bytes)
            out_prefix = str(tmp / "cover")
            proc = subprocess.run(
                [
                    "pdftoppm",
                    "-jpeg",
                    "-jpegopt",
                    "quality=76",
                    "-scale-to",
                    "260",
                    "-f",
                    "1",
                    "-l",
                    "1",
                    str(in_pdf),
                    out_prefix,
                ],
                capture_output=True,
                timeout=12,
                check=False,
            )
            if proc.returncode != 0:
                return None
            imgs = sorted(tmp.glob("cover-*.jpg"))
            if not imgs:
                return None
            jpg_bytes = imgs[0].read_bytes()
            try:
                thumb_path.write_bytes(jpg_bytes)
            except OSError:
                pass
            return jpg_bytes
    except Exception:
        return None


def delete_history_item(user_id: str, item_id: int) -> bool:
    """Menghapus entri riwayat dan berkas fisiknya."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            row = conn.execute(
                "SELECT id, stored_name FROM pdf_history WHERE id = ? AND user_id = ?",
                (int(item_id), uid),
            ).fetchone()
            if not row:
                return False
            target = (PDF_FILES_DIR / str(row["stored_name"])).resolve()
            if target.parent == PDF_FILES_DIR.resolve() and target.exists():
                try:
                    target.unlink()
                except OSError:
                    pass
            _delete_thumb_file(str(row["stored_name"]))
            cur = conn.execute("DELETE FROM pdf_history WHERE id = ? AND user_id = ?", (int(item_id), uid))
            conn.commit()
            return cur.rowcount > 0


def get_stats(user_id: str) -> Dict:
    """Mengembalikan statistik ringkas dokumen PDF pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) AS total_docs,
                   COALESCE(SUM(page_count), 0) AS total_pages,
                   COALESCE(SUM(file_size), 0) AS total_bytes
            FROM pdf_history
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()
    total_bytes = int(row["total_bytes"] or 0)
    return {
        "total_docs": int(row["total_docs"] or 0),
        "total_pages": int(row["total_pages"] or 0),
        "total_bytes": total_bytes,
        "total_size_label": format_bytes(total_bytes),
    }
