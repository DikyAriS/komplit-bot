#!/usr/bin/env python3
"""
ShedapBot WebApp Build System
Membangun App Shell ringan (webapp/index.html) serta bundel HTML+JS lazy-load
untuk masing-masing 12 mini-app di webapp/assets/apps/.
"""
import hashlib
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
SRC_DIR = BASE_DIR / "src"
ASSETS_DIR = BASE_DIR / "assets"
APPS_OUT_DIR = ASSETS_DIR / "apps"
OUTPUT_FILE = BASE_DIR / "index.html"

APP_BUNDLES = [
    ("music", ["apps/music/music.html", "core/modals.html"], "apps/music/music.js"),
    ("converter", ["apps/converter/converter.html"], "apps/converter/converter.js"),
    ("compressor", ["apps/compressor/compressor.html"], "apps/compressor/compressor.js"),
    ("english", ["apps/english/english.html"], "apps/english/english.js"),
    ("downloader", ["apps/downloader/downloader.html"], "apps/downloader/downloader.js"),
    ("transcribe", ["apps/transcribe/transcribe.html"], "apps/transcribe/transcribe.js"),
    ("shedapbackground", ["apps/shedapbackground/shedapbackground.html"], "apps/shedapbackground/shedapbackground.js"),
    ("dompet", ["apps/dompet/dompet.html"], "apps/dompet/dompet.js"),
    ("qr", ["apps/qr/qr.html"], "apps/qr/qr.js"),
    ("pdf", ["apps/pdf/pdf.html"], "apps/pdf/pdf.js"),
    ("pasfoto", ["apps/pasfoto/pasfoto.html"], "apps/pasfoto/pasfoto.js"),
    ("habit", ["apps/habit/habit.html"], "apps/habit/habit.js"),
]


def compile_tailwind(silent: bool = False) -> None:
    """Opsional: kompilasi ulang tailwind.min.css menggunakan Tailwind v3 CLI."""
    cmd = [
        "npx",
        "--yes",
        "tailwindcss@3",
        "-c",
        str(BASE_DIR / "tailwind.config.js"),
        "-i",
        str(SRC_DIR / "core" / "tailwind.input.css"),
        "-o",
        str(ASSETS_DIR / "tailwind.min.css"),
        "--minify",
    ]
    subprocess.run(cmd, cwd=str(PROJECT_ROOT), check=True)
    if not silent:
        print("✅ [Tailwind] Berhasil mengompilasi webapp/assets/tailwind.min.css")


def _compute_build_version() -> str:
    """Menghasilkan hash versi 8-karakter dari seluruh sumber src/ dan tailwind.min.css."""
    h = hashlib.sha256()
    paths = []
    for root, _, files in os.walk(SRC_DIR):
        for fname in files:
            if fname.endswith(".bak"):
                continue
            paths.append(Path(root) / fname)
    tailwind_css = ASSETS_DIR / "tailwind.min.css"
    if tailwind_css.exists():
        paths.append(tailwind_css)

    for p in sorted(paths):
        try:
            h.update(str(p.relative_to(BASE_DIR)).encode("utf-8"))
            h.update(p.read_bytes())
        except Exception:
            pass
    return h.hexdigest()[:8]


def _read_src(rel_path: str) -> str:
    p = SRC_DIR / rel_path
    if not p.exists():
        raise FileNotFoundError(f"Missing source file: {p}")
    return p.read_text(encoding="utf-8")


def build(silent: bool = False) -> bool:
    """Membangun App Shell index.html dan bundel lazy-load untuk 12 mini-app."""
    t0 = time.time()
    APPS_OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_ver = _compute_build_version()

    # 1. Bangun bundel view.html + app.js untuk setiap mini-app
    for bundle_name, html_rels, js_rel in APP_BUNDLES:
        bundle_dir = APPS_OUT_DIR / bundle_name
        bundle_dir.mkdir(parents=True, exist_ok=True)

        view_html = "\n".join(_read_src(rel) for rel in html_rels)
        (bundle_dir / "view.html").write_text(view_html, encoding="utf-8")

        app_js = _read_src(js_rel)
        (bundle_dir / "app.js").write_text(app_js, encoding="utf-8")

        assets_subdir = SRC_DIR / "apps" / bundle_name / "assets"
        if assets_subdir.exists() and assets_subdir.is_dir():
            for asset_file in assets_subdir.iterdir():
                if asset_file.is_file() and asset_file.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".svg"}:
                    shutil.copy2(asset_file, bundle_dir / asset_file.name)

    # 2. Bangun App Shell (head + body_start + home + mount_root + core JS)
    head_html = _read_src("core/head.html").replace("__BUILD_VER__", build_ver)
    parts = [
        head_html,
        _read_src("core/body_start.html"),
        _read_src("apps/home/home.html"),
        '\n  <div id="app-mount-root"></div>\n',
        f'\n  <script>\n    window.__SHEDAP_BUILD_VER__ = "{build_ver}";\n',
        _read_src("core/launcher.js"),
        "\n",
        _read_src("core/app.js"),
        "\n",
        _read_src("core/footer.html"),
    ]

    combined = "".join(parts)
    OUTPUT_FILE.write_text(combined, encoding="utf-8")

    duration_ms = (time.time() - t0) * 1000
    if not silent:
        print(
            f"✅ [WebApp Build] App Shell {OUTPUT_FILE.name} ({len(combined):,} bytes) + "
            f"{len(APP_BUNDLES)} bundel lazy-load (v={build_ver}) dalam {duration_ms:.2f}ms"
        )
    return True


def get_latest_src_mtime() -> float:
    """Mendapatkan waktu modifikasi terakhir dari seluruh file sumber di src/."""
    latest = 0.0
    for root, _, files in os.walk(SRC_DIR):
        for f in files:
            if f.endswith(".bak"):
                continue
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
    if not OUTPUT_FILE.exists() or not APPS_OUT_DIR.exists():
        return build(silent=silent)
    try:
        if get_latest_src_mtime() > OUTPUT_FILE.stat().st_mtime:
            return build(silent=silent)
    except Exception:
        pass
    return False


if __name__ == "__main__":
    if "--tailwind" in sys.argv:
        compile_tailwind()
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
