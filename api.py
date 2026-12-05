#!/usr/bin/env python3
"""
ShedapBot REST API Backend (Flask)
Modular entrypoint registering feature blueprints, Gzip compression, ETag static caching,
and background workers.
"""
import gzip
import logging
import os
import threading
import time
from pathlib import Path

from flask import Flask, Response, make_response, request, send_from_directory
from flask_cors import CORS

from config import BASE_DIR, DOWNLOAD_DIR
from routes import register_blueprints
from routes.common import is_within_dir

# Konfigurasi Logging
logging.basicConfig(
    format="%(asctime)s - [ShedapAPI] - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger("ShedapAPI")

# Pastikan direktori inti tersedia
DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
WEBAPP_DIR = BASE_DIR / "webapp"

# Inisialisasi Flask & CORS
app = Flask(__name__, static_folder=None)
CORS(app, resources={r"/*": {"origins": "*"}})

_COMPRESSIBLE_MIMETYPES = (
    "text/html",
    "text/css",
    "text/plain",
    "text/javascript",
    "application/javascript",
    "application/json",
    "image/svg+xml",
    "application/manifest+json",
)


@app.after_request
def apply_headers_and_gzip(response):
    """Apply CORS headers and transparent Gzip compression for eligible responses."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Range, Authorization, X-User-Id"
    response.headers["Access-Control-Expose-Headers"] = "Content-Range, Accept-Ranges, Content-Length"

    if (
        response.status_code != 200
        or response.direct_passthrough
        or response.is_streamed
        or "Content-Encoding" in response.headers
        or "gzip" not in request.headers.get("Accept-Encoding", "").lower()
    ):
        return response

    mimetype = (response.mimetype or "").lower()
    if mimetype == "text/event-stream" or not any(mimetype.startswith(m) for m in _COMPRESSIBLE_MIMETYPES):
        return response

    body = response.get_data()
    if len(body) < 1024:
        return response

    compressed = gzip.compress(body, compresslevel=6)
    if len(compressed) >= len(body):
        return response

    response.set_data(compressed)
    response.headers["Content-Encoding"] = "gzip"
    response.headers["Content-Length"] = str(len(compressed))
    response.vary.add("Accept-Encoding")
    return response


# Daftarkan seluruh blueprint fitur
register_blueprints(app)


# ==============================================================================
# WebApp UI Frontend Serving (Cached Raw + Pre-Gzipped Bytes + ETag 304)
# ==============================================================================
_INDEX_CACHE_LOCK = threading.Lock()
_INDEX_CACHE = {
    "key": None,
    "raw": b"",
    "gz": b"",
    "etag": "",
    "last_build_check": 0.0,
}


def _maybe_auto_rebuild_webapp():
    """Optionally check for src changes if WEBAPP_AUTO_REBUILD=1 (throttled to 3s)."""
    if os.getenv("WEBAPP_AUTO_REBUILD", "0") != "1":
        return
    now = time.monotonic()
    if now - _INDEX_CACHE["last_build_check"] < 3.0:
        return
    _INDEX_CACHE["last_build_check"] = now
    try:
        from webapp.build import build_webapp_if_needed

        build_webapp_if_needed(silent=True)
    except Exception:
        pass


def _get_cached_index():
    """Load and cache webapp/index.html (raw + pre-compressed gzip) keyed by (mtime_ns, size)."""
    _maybe_auto_rebuild_webapp()
    index_path = WEBAPP_DIR / "index.html"
    if not index_path.exists():
        try:
            from webapp.build import build_webapp_if_needed

            build_webapp_if_needed(silent=True)
        except Exception:
            pass
    stat = index_path.stat()
    key = (stat.st_mtime_ns, stat.st_size)

    with _INDEX_CACHE_LOCK:
        if _INDEX_CACHE["key"] == key:
            return _INDEX_CACHE["raw"], _INDEX_CACHE["gz"], _INDEX_CACHE["etag"]

        raw_bytes = index_path.read_bytes()
        gz_bytes = gzip.compress(raw_bytes, compresslevel=6)
        etag = f'W/"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
        _INDEX_CACHE["key"] = key
        _INDEX_CACHE["raw"] = raw_bytes
        _INDEX_CACHE["gz"] = gz_bytes
        _INDEX_CACHE["etag"] = etag
        return raw_bytes, gz_bytes, etag


@app.route("/", methods=["GET"])
def serve_index():
    """Menyajikan halaman utama Web App (index.html) dengan ETag & Gzip pre-compressed."""
    raw_bytes, gz_bytes, etag = _get_cached_index()
    if_none_match = request.headers.get("If-None-Match", "")
    if if_none_match == "*" or etag in if_none_match:
        resp = make_response("", 304)
        resp.headers["ETag"] = etag
        resp.headers["Cache-Control"] = "no-cache"
        return resp

    accepts_gzip = "gzip" in request.headers.get("Accept-Encoding", "").lower()
    payload = gz_bytes if accepts_gzip else raw_bytes
    resp = Response(payload, status=200, mimetype="text/html")
    resp.headers["ETag"] = etag
    resp.headers["Cache-Control"] = "no-cache"
    resp.headers["Content-Length"] = str(len(payload))
    if accepts_gzip:
        resp.headers["Content-Encoding"] = "gzip"
        resp.vary.add("Accept-Encoding")
    return resp


_TEXT_STATIC_MIMES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
}
_STATIC_CACHE_LOCK = threading.Lock()
_STATIC_CACHE = {}


def _get_cached_static(rel_path: str, target: Path):
    """Cache raw + pre-gzipped bytes and ETag for text static assets."""
    stat = target.stat()
    key = (stat.st_mtime_ns, stat.st_size)
    with _STATIC_CACHE_LOCK:
        entry = _STATIC_CACHE.get(rel_path)
        if entry and entry["key"] == key:
            return entry["raw"], entry["gz"], entry["etag"]

        raw_bytes = target.read_bytes()
        gz_bytes = gzip.compress(raw_bytes, compresslevel=6) if len(raw_bytes) >= 1024 else raw_bytes
        etag = f'W/"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
        _STATIC_CACHE[rel_path] = {
            "key": key,
            "raw": raw_bytes,
            "gz": gz_bytes,
            "etag": etag,
        }
        return raw_bytes, gz_bytes, etag


@app.route("/<path:path>", methods=["GET"])
def serve_static(path):
    """Menyajikan aset statis tambahan dari folder webapp dengan proteksi path traversal, Gzip & ETag."""
    target = WEBAPP_DIR / path
    if is_within_dir(WEBAPP_DIR, target) and target.exists() and target.is_file():
        if path in ("service-worker.js", "manifest.json"):
            cache_ctrl = "no-cache"
        elif request.args.get("v"):
            cache_ctrl = "public, max-age=31536000, immutable"
        else:
            cache_ctrl = "public, max-age=3600"

        ext = target.suffix.lower()
        mime = _TEXT_STATIC_MIMES.get(ext)
        if mime:
            raw_bytes, gz_bytes, etag = _get_cached_static(path, target)
            if_none_match = request.headers.get("If-None-Match", "")
            if if_none_match == "*" or etag in if_none_match:
                resp = make_response("", 304)
                resp.headers["ETag"] = etag
                resp.headers["Cache-Control"] = cache_ctrl
                return resp

            accepts_gzip = "gzip" in request.headers.get("Accept-Encoding", "").lower() and len(gz_bytes) < len(raw_bytes)
            payload = gz_bytes if accepts_gzip else raw_bytes
            resp = Response(payload, status=200, mimetype=mime.split(";")[0])
            resp.headers["Content-Type"] = mime
            resp.headers["ETag"] = etag
            resp.headers["Cache-Control"] = cache_ctrl
            resp.headers["Content-Length"] = str(len(payload))
            if accepts_gzip:
                resp.headers["Content-Encoding"] = "gzip"
                resp.vary.add("Accept-Encoding")
            return resp

        resp = make_response(send_from_directory(str(WEBAPP_DIR), path))
        resp.headers["Cache-Control"] = cache_ctrl
        return resp
    return serve_index()


def start_background_workers():
    """Initialize WebApp build, ShedapHabit reminder worker, and Music pre-cacher."""
    try:
        from webapp.build import build_webapp_if_needed

        build_webapp_if_needed(silent=False)
    except Exception as e:
        logger.warning(f"Gagal melakukan initial webapp build: {e}")

    try:
        from modules.habit.service import start_reminder_worker as habit_start_worker

        habit_start_worker()
    except Exception as e:
        logger.warning(f"Gagal memulai ShedapHabit worker: {e}")

    if os.getenv("DISABLE_MUSIC_PRECACHE", "0") != "1":
        try:
            from routes.music import start_background_precache

            start_background_precache()
        except Exception as e:
            logger.warning(f"Gagal memulai Music pre-cacher: {e}")


if __name__ == "__main__":
    start_background_workers()
    port = int(os.getenv("PORT", 5000))
    host = os.getenv("HOST", "0.0.0.0")
    print("=" * 60)
    print(f"🎵 Shedap Hybrid Web Music & Converter API di http://{host}:{port}")
    print(f"📁 Folder Audio Offline: {DOWNLOAD_DIR}")
    print(f"🌐 Web App UI: http://localhost:{port}/")
    print("=" * 60)
    app.run(host=host, port=port, debug=False, threaded=True)
