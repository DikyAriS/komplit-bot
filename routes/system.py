"""
System Diagnostics & Cache Cleanup Blueprint.
"""
import shutil
from pathlib import Path

from flask import Blueprint, jsonify

from config import DOWNLOAD_DIR
from routes.common import get_logger

bp = Blueprint("system", __name__)
logger = get_logger()

CONVERTER_TEMP_DIR = DOWNLOAD_DIR / "converter_temp"
COMPRESSOR_TEMP_DIR = DOWNLOAD_DIR / "compressor_temp"
TRANSCRIBE_TEMP_DIR = DOWNLOAD_DIR / "transcribe"


@bp.route("/api/system/status", methods=["GET"])
def api_system_status():
    """Mengembalikan metrik kesehatan server dan modul-modul ShedapBot secara live."""
    try:
        from modules.general.ui import get_ram_info, get_uptime

        total_ram, used_ram, ram_percent = get_ram_info()
        uptime_str = get_uptime()
    except Exception:
        total_ram, used_ram, ram_percent = 0.0, 0.0, 0.0
        uptime_str = "Active"

    check_path = DOWNLOAD_DIR if DOWNLOAD_DIR.exists() else Path("/")
    total_disk, used_disk, free_disk = shutil.disk_usage(str(check_path))
    disk_percent = (used_disk / total_disk * 100) if total_disk > 0 else 0

    music_count = 0
    music_size = 0
    temp_count = 0
    temp_size = 0
    dl_count = 0
    dl_size = 0

    if DOWNLOAD_DIR.exists():
        for f in DOWNLOAD_DIR.glob("**/*"):
            if f.is_file():
                sz = f.stat().st_size
                path_str = str(f)
                if "converter_temp" in path_str or "compressor_temp" in path_str:
                    temp_count += 1
                    temp_size += sz
                elif f.suffix.lower() in [".mp3", ".m4a", ".opus", ".ogg"]:
                    music_count += 1
                    music_size += sz
                elif "downloader" in path_str:
                    dl_count += 1
                    dl_size += sz

    return jsonify({
        "status": "ok",
        "system": "Waydroid 13 / Linux",
        "uptime": uptime_str,
        "ram": {
            "total_gb": round(total_ram, 2),
            "used_gb": round(used_ram, 2),
            "percent": round(ram_percent, 1),
        },
        "disk": {
            "total_gb": round(total_disk / (1024**3), 2),
            "used_gb": round(used_disk / (1024**3), 2),
            "free_gb": round(free_disk / (1024**3), 2),
            "percent": round(disk_percent, 1),
        },
        "music": {
            "cached_songs": music_count,
            "cache_size_mb": round(music_size / (1024**2), 2),
        },
        "converter_temp": {
            "files": temp_count,
            "size_mb": round(temp_size / (1024**2), 2),
        },
        "downloader": {
            "files": dl_count,
            "size_mb": round(dl_size / (1024**2), 2),
        },
        "modules": [
            {"id": "music", "name": "Shedap Music Player", "status": "online"},
            {"id": "english", "name": "Duolingo English Hub", "status": "online"},
            {"id": "converter", "name": "Universal Transcoder", "status": "online"},
            {"id": "compressor", "name": "Media Compressor", "status": "online"},
            {"id": "downloader", "name": "Universal Downloader", "status": "online"},
            {"id": "transcribe", "name": "Editorial Audio Transcribe", "status": "online"},
            {"id": "shedapbackground", "name": "AI Background Remover Studio", "status": "online"},
        ],
    })


@bp.route("/api/system/clean-cache", methods=["POST"])
def api_system_clean_cache():
    """Membersihkan berkas-berkas sementara converter, kompresor, dan transkrip."""
    freed_bytes = 0
    deleted_files = 0
    try:
        for temp_dir in (CONVERTER_TEMP_DIR, COMPRESSOR_TEMP_DIR, TRANSCRIBE_TEMP_DIR):
            if temp_dir.exists():
                for f in temp_dir.glob("*"):
                    if f.is_file():
                        try:
                            sz = f.stat().st_size
                            f.unlink()
                            freed_bytes += sz
                            deleted_files += 1
                        except Exception:
                            pass
    except Exception as e:
        logger.warning(f"Error during clean-cache: {e}")

    return jsonify({
        "status": "ok",
        "deleted_files": deleted_files,
        "freed_mb": round(freed_bytes / (1024**2), 2),
    })
