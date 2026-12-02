"""
Konstanta Studio PDF, parser spesifikasi halaman, dan utilitas penamaan file aman untuk ShedapPDF.
"""

import os
import re
from typing import Dict, List

MAX_UPLOAD_BYTES = 30 * 1024 * 1024
MAX_FILES_PER_OP = 20
MAX_HISTORY_PER_USER = 50

PDF_TOOLS: Dict[str, Dict[str, str]] = {
    "merge": {
        "id": "merge",
        "label": "Gabung PDF",
        "desc": "Satukan beberapa berkas PDF menjadi satu dokumen rapi",
    },
    "split": {
        "id": "split",
        "label": "Pisah Halaman",
        "desc": "Ekstrak rentang halaman tertentu, ganjil, atau genap",
    },
    "reorder": {
        "id": "reorder",
        "label": "Atur & Putar",
        "desc": "Ubah urutan, putar 90 derajat, atau hapus halaman",
    },
    "img2pdf": {
        "id": "img2pdf",
        "label": "Foto ke PDF",
        "desc": "Ubah banyak foto JPG/PNG menjadi dokumen PDF siap cetak",
    },
    "watermark": {
        "id": "watermark",
        "label": "Watermark",
        "desc": "Beri cap teks diagonal, tengah, atau grid pada tiap halaman",
    },
    "protect": {
        "id": "protect",
        "label": "Kunci / Buka",
        "desc": "Lindungi PDF dengan kata sandi atau buka proteksi PDF",
    },
}


def parse_page_spec(spec: str, total_pages: int) -> List[int]:
    """Mem-parsing ekspresi halaman (1-based) menjadi daftar indeks 0-based yang valid."""
    if total_pages < 1:
        raise ValueError("Dokumen PDF tidak memiliki halaman yang valid.")

    raw = str(spec or "").strip()
    if not raw:
        raise ValueError("Masukkan rentang halaman (contoh: 1-3, 5 atau all/ganjil/genap).")

    low = raw.lower()
    if low in ("all", "semua"):
        return list(range(total_pages))
    if low in ("odd", "ganjil"):
        indices = [i for i in range(total_pages) if (i + 1) % 2 == 1]
        if not indices:
            raise ValueError("Tidak ada halaman ganjil pada dokumen ini.")
        return indices
    if low in ("even", "genap"):
        indices = [i for i in range(total_pages) if (i + 1) % 2 == 0]
        if not indices:
            raise ValueError("Dokumen hanya 1 halaman, tidak memiliki halaman genap.")
        return indices
    if low in ("reverse", "balik"):
        return list(range(total_pages - 1, -1, -1))

    result: List[int] = []
    tokens = [tok.strip() for tok in raw.split(",") if tok.strip()]
    if not tokens:
        raise ValueError("Format halaman tidak valid. Gunakan angka seperti 1-3, 5.")

    for tok in tokens:
        if "-" in tok:
            parts = tok.split("-")
            if len(parts) != 2 or not parts[0].strip().isdigit() or not parts[1].strip().isdigit():
                raise ValueError(f"Format rentang '{tok}' tidak valid. Contoh benar: 1-3.")
            start = int(parts[0].strip())
            end = int(parts[1].strip())
            if start < 1 or end < 1 or start > total_pages or end > total_pages:
                raise ValueError(f"Rentang '{tok}' di luar jumlah halaman (1-{total_pages}).")
            if start > end:
                raise ValueError(f"Rentang '{tok}' tidak valid: halaman awal lebih besar dari akhir.")
            for p in range(start, end + 1):
                result.append(p - 1)
        else:
            if not tok.isdigit():
                raise ValueError(f"Nomor halaman '{tok}' tidak valid. Gunakan angka 1-{total_pages}.")
            p = int(tok)
            if p < 1 or p > total_pages:
                raise ValueError(f"Halaman {p} di luar batas dokumen (1-{total_pages}).")
            result.append(p - 1)

    if not result:
        raise ValueError("Tidak ada halaman valid yang dipilih.")
    return result


def format_bytes(size: int) -> str:
    """Memformat ukuran byte menjadi string B, KB, atau MB yang mudah dibaca."""
    val = max(0, int(size or 0))
    if val < 1024:
        return f"{val} B"
    if val < 1024 * 1024:
        return f"{val / 1024:.1f} KB"
    return f"{val / (1024 * 1024):.2f} MB"


def sanitize_filename(name: str, default: str = "ShedapPDF_Result") -> str:
    """Membersihkan nama berkas dari karakter berbahaya dan memastikan ekstensi .pdf."""
    base = os.path.basename(str(name or "").replace("\\", "/").strip())
    if base.lower().endswith(".pdf"):
        base = base[:-4]
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", base).strip("._-")
    if not cleaned:
        cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", default).strip("._-") or "ShedapPDF_Result"
    return f"{cleaned[:80]}.pdf"
