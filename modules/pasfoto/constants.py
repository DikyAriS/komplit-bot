"""
Konstanta ukuran pas foto resmi 300 DPI, preset warna latar, kertas cetak 4R/A4,
dan penghitung tata letak lembar cetak untuk ShedapPasFoto.
"""

import re
from typing import Dict, List, Tuple

DPI = 300
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_HISTORY_PER_USER = 40

PASFOTO_SIZES: Dict[str, Dict] = {
    "2x3": {"id": "2x3", "label": "2x3 cm", "desc": "Kartu Anggota & Pelajar", "w_mm": 21.6, "h_mm": 27.9, "w_px": 255, "h_px": 330},
    "3x4": {"id": "3x4", "label": "3x4 cm", "desc": "KTP, Ijazah, CPNS & SKCK", "w_mm": 27.9, "h_mm": 38.1, "w_px": 330, "h_px": 450},
    "4x6": {"id": "4x6", "label": "4x6 cm", "desc": "Lamaran Kerja & Buku Nikah", "w_mm": 38.1, "h_mm": 55.9, "w_px": 450, "h_px": 660},
    "35x45": {"id": "35x45", "label": "3.5x4.5 cm", "desc": "Paspor & Visa Schengen", "w_mm": 35.0, "h_mm": 45.0, "w_px": 413, "h_px": 531},
    "5x5": {"id": "5x5", "label": "5x5 cm", "desc": "Visa AS & Internasional", "w_mm": 50.8, "h_mm": 50.8, "w_px": 600, "h_px": 600},
}

BG_PRESETS: Dict[str, Dict] = {
    "keep": {"id": "keep", "label": "Asli", "hex": ""},
    "red": {"id": "red", "label": "Merah Resmi", "hex": "#CC1B2B"},
    "blue": {"id": "blue", "label": "Biru Resmi", "hex": "#0B4EA2"},
    "white": {"id": "white", "label": "Putih Visa", "hex": "#FFFFFF"},
    "gray": {"id": "gray", "label": "Abu Studio", "hex": "#E5E7EB"},
}

SHEET_PRESETS: Dict[str, Dict] = {
    "4r": {"id": "4r", "label": "Kertas 4R (10x15 cm)", "w_mm": 102.0, "h_mm": 152.0, "w_px": 1205, "h_px": 1795},
    "a4": {"id": "a4", "label": "Kertas A4 (21x29.7 cm)", "w_mm": 210.0, "h_mm": 297.0, "w_px": 2480, "h_px": 3508},
}


def compute_sheet_layout(
    photo_w_px: int,
    photo_h_px: int,
    sheet_key: str,
    copies: int = 0,
    gap_px: int = 24,
    margin_px: int = 44,
) -> Dict:
    """Menghitung kisi-kisi pas foto terpusat pada lembar cetak 4R/A4 300 DPI."""
    sheet = SHEET_PRESETS.get(str(sheet_key or "4r").lower(), SHEET_PRESETS["4r"])
    sheet_w = int(sheet["w_px"])
    sheet_h = int(sheet["h_px"])
    footer_reserved = 54

    usable_w = max(photo_w_px, sheet_w - 2 * margin_px)
    usable_h = max(photo_h_px, sheet_h - 2 * margin_px - footer_reserved)

    cols = max(1, (usable_w + gap_px) // (photo_w_px + gap_px))
    rows = max(1, (usable_h + gap_px) // (photo_h_px + gap_px))
    max_copies = cols * rows

    req = int(copies or 0)
    count = max_copies if req <= 0 else min(max_copies, req)

    grid_w = cols * photo_w_px + (cols - 1) * gap_px
    used_rows = max(1, (count + cols - 1) // cols)
    grid_h = used_rows * photo_h_px + (used_rows - 1) * gap_px

    start_x = max(margin_px, (sheet_w - grid_w) // 2)
    avail_top = sheet_h - footer_reserved
    start_y = max(margin_px, (avail_top - grid_h) // 2)

    positions: List[Tuple[int, int]] = []
    for idx in range(count):
        r = idx // cols
        c = idx % cols
        # Jika baris terakhir tidak penuh dan kurang dari cols, pusatkan baris terakhir? Tetap rata kiri grid agar rapi saat dipotong penggaris!
        x = start_x + c * (photo_w_px + gap_px)
        y = start_y + r * (photo_h_px + gap_px)
        positions.append((int(x), int(y)))

    return {
        "sheet_w_px": sheet_w,
        "sheet_h_px": sheet_h,
        "cols": cols,
        "rows": rows,
        "max_copies": max_copies,
        "count": count,
        "positions": positions,
    }


def parse_hex_rgb(hex_str: str, default: Tuple[int, int, int] = (204, 27, 43)) -> Tuple[int, int, int]:
    """Mengonversi string warna hex #RRGGBB menjadi tuple RGB."""
    cleaned = str(hex_str or "").strip().lstrip("#")
    if re.fullmatch(r"[0-9a-fA-F]{6}", cleaned):
        return int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16)
    return default


def format_bytes(size: int) -> str:
    """Memformat ukuran byte menjadi string B, KB, atau MB."""
    val = max(0, int(size or 0))
    if val < 1024:
        return f"{val} B"
    if val < 1024 * 1024:
        return f"{val / 1024:.1f} KB"
    return f"{val / (1024 * 1024):.2f} MB"
