#!/usr/bin/env python3
"""
ShedapBot WebApp Build System
Menggabungkan modular source files dari webapp/src/ menjadi webapp/index.html tunggal
berkecepatan tinggi tanpa overhead latensi browser atau perulangan HTTP request.
"""
import os
import sys
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
SRC_DIR = BASE_DIR / "src"
OUTPUT_FILE = BASE_DIR / "index.html"

# Urutan penggabungan modular persis sesuai arsitektur SPA
SECTIONS = [
    # 1. HTML Header & Body Start
    SRC_DIR / "core" / "head.html",
    SRC_DIR / "core" / "body_start.html",

    # 2. UI Layar Masing-masing Aplikasi
    SRC_DIR / "apps" / "home" / "home.html",
    SRC_DIR / "apps" / "music" / "music.html",
    SRC_DIR / "apps" / "converter" / "converter.html",
    SRC_DIR / "apps" / "compressor" / "compressor.html",
    SRC_DIR / "apps" / "english" / "english.html",
    SRC_DIR / "apps" / "downloader" / "downloader.html",
    SRC_DIR / "apps" / "transcribe" / "transcribe.html",
    SRC_DIR / "apps" / "shedapbackground" / "shedapbackground.html",
    SRC_DIR / "apps" / "dompet" / "dompet.html",
    SRC_DIR / "apps" / "qr" / "qr.html",
    SRC_DIR / "apps" / "invoice" / "invoice.html",
    SRC_DIR / "apps" / "cv" / "cv.html",
    SRC_DIR / "apps" / "pdf" / "pdf.html",
    SRC_DIR / "apps" / "kartu" / "kartu.html",
    SRC_DIR / "apps" / "pasfoto" / "pasfoto.html",
    SRC_DIR / "apps" / "habit" / "habit.html",
    SRC_DIR / "apps" / "brankas" / "brankas.html",

    # 3. Modals & Sheet Overlays Global
    SRC_DIR / "core" / "modals.html",

    # 4. Pembuka Tag Script
    "  <!-- ============================================================================== -->\n  <!-- JAVASCRIPT LOGIC & STATE MANAGEMENT                                            -->\n  <!-- ============================================================================== -->\n  <script>\n",

    # 5. Logika JS Modular Masing-masing Aplikasi
    SRC_DIR / "core" / "launcher.js",
    SRC_DIR / "apps" / "music" / "music.js",
    SRC_DIR / "apps" / "converter" / "converter.js",
    SRC_DIR / "apps" / "compressor" / "compressor.js",
    SRC_DIR / "apps" / "english" / "english.js",
    SRC_DIR / "apps" / "downloader" / "downloader.js",
    SRC_DIR / "apps" / "transcribe" / "transcribe.js",
    SRC_DIR / "apps" / "shedapbackground" / "shedapbackground.js",
    SRC_DIR / "apps" / "dompet" / "dompet.js",
    SRC_DIR / "apps" / "qr" / "qr.js",
    SRC_DIR / "apps" / "invoice" / "invoice.js",
    SRC_DIR / "apps" / "cv" / "cv.js",
    SRC_DIR / "apps" / "pdf" / "pdf.js",
    SRC_DIR / "apps" / "kartu" / "kartu.js",
    SRC_DIR / "apps" / "pasfoto" / "pasfoto.js",
    SRC_DIR / "apps" / "habit" / "habit.js",
    SRC_DIR / "apps" / "brankas" / "brankas.js",
    SRC_DIR / "core" / "app.js",

    # 6. Penutup Tag Script & HTML
    SRC_DIR / "core" / "footer.html",
]

def build(silent: bool = False) -> bool:
    """Menggabungkan seluruh komponen modular menjadi satu index.html."""
    t0 = time.time()
    parts = []
    for item in SECTIONS:
        if isinstance(item, Path):
            if not item.exists():
                raise FileNotFoundError(f"Missing source file: {item}")
            with open(item, "r", encoding="utf-8") as f:
                parts.append(f.read())
        else:
            parts.append(str(item))

    combined = "".join(parts)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(combined)

    duration_ms = (time.time() - t0) * 1000
    if not silent:
        print(f"✅ [WebApp Build] Sukses mengompilasi {len(SECTIONS)} modul ke {OUTPUT_FILE.name} ({len(combined):,} bytes dalam {duration_ms:.2f}ms)")
    return True

def get_latest_src_mtime() -> float:
    """Mendapatkan waktu modifikasi terakhir dari seluruh file di src/."""
    latest = 0.0
    for root, _, files in os.walk(SRC_DIR):
        for f in files:
            p = Path(root) / f
            try:
                latest = max(latest, p.stat().st_mtime)
            except Exception:
                pass
    return latest

def build_webapp_if_needed(silent: bool = True) -> bool:
    """Otomatis build jika ada file di src/ yang lebih baru dibanding index.html."""
    if not SRC_DIR.exists():
        return False
    if not OUTPUT_FILE.exists():
        return build(silent=silent)
    try:
        if get_latest_src_mtime() > OUTPUT_FILE.stat().st_mtime:
            return build(silent=silent)
    except Exception:
        pass
    return False

if __name__ == "__main__":
    if "--watch" in sys.argv:
        print(f"👀 Memantau perubahan di {SRC_DIR}...")
        build()
        last_mtime = get_latest_src_mtime()
        try:
            while True:
                time.sleep(0.5)
                cur_mtime = get_latest_src_mtime()
                if cur_mtime > last_mtime:
                    last_mtime = cur_mtime
                    build()
        except KeyboardInterrupt:
            print("\nBerhenti memantau.")
    else:
        build()
