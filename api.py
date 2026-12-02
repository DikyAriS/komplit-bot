#!/usr/bin/env python3
"""
Shedap Music & Converter Engine - REST API Backend (Flask)
Melayani Spotify-like Hybrid Web Player & Universal Transcoder (Telegram Mini App):
1. GET  /api/search?q=...       -> Pencarian lagu YouTube Music
2. GET  /api/stream?id=...      -> Ekstraksi direct stream URL mentah (m4a/webm) via yt-dlp
3. POST /api/download           -> Unduh MP3 320kbps ke folder lokal downloads/
4. GET  /api/offline-songs      -> Daftar lagu yang tersimpan di disk lokal
5. POST /api/convert            -> Konversi berkas lokal (dokumen, media, gambar) secara in-app
6. GET  /file/<filename>        -> Streaming audio statis (206) & unduhan berkas konversi
"""

import os
import io
import sys
import urllib.parse
import json
import time
import re
import queue
import logging
import threading
from typing import Dict, Tuple, Optional, List
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory, Response, send_file, make_response
import hashlib
import base64
import asyncio
import sqlite3
import random
import uuid
import edge_tts
from flask_cors import CORS
import requests
from yt_dlp import YoutubeDL
import html as html_lib

# Import konfigurasi dan service yang sudah ada di ShedapBot
from config import BASE_DIR, DOWNLOAD_DIR, METADATA_FILE, MAX_SEARCH_RESULTS
from modules.music.service import (
    search_song_sync,
    download_audio_sync,
    get_cached_file,
    get_lrc_file,
    get_txt_file,
    fetch_lyrics_from_lrclib,
    build_structured_lyrics,
    format_duration,
    time_to_seconds,
    _METADATA_CACHE,
    _load_metadata,
    _save_metadata,
)
from modules.converter.service import (
    CONVERTER_TEMP_DIR,
    perform_conversion_sync,
    cleanup_temp_files,
)
from modules.compressor.service import (
    COMPRESSOR_TEMP_DIR,
    perform_compression_sync as perform_compression_sync_backend,
)
from modules.downloader.service import (
    DOWNLOADER_DIR,
    detect_platform as downloader_detect_platform,
    extract_media_info_sync as downloader_extract_info,
    download_media_sync as downloader_download_sync,
    start_download_task as downloader_start_task,
    get_task_status as downloader_get_task_status,
)
from modules.transcribe.service import (
    TRANSCRIBE_TEMP_DIR,
    extract_audio_with_ffmpeg,
    download_audio_from_url,
    perform_transcription,
    cleanup_transcribe_temp,
    create_transcribe_job,
    update_transcribe_job,
    get_transcribe_job,
    run_async_transcribe_upload_job,
    run_async_transcribe_link_job,
)
from modules.transcribe.export import (
    generate_docx_export,
    generate_pdf_export,
    generate_csv_export,
    generate_txt_export,
    generate_srt_export,
    generate_vtt_export,
    generate_json_export,
)
from modules.transcribe.constants import (
    SUPPORTED_LANGUAGES,
    SUPPORTED_EXTENSIONS,
    LANGUAGE_MAP,
    WHISPER_MODE_CONFIG,
)

# Modul SHEDAPBACKGROUND (AI Background Remover Studio)
from modules.shedapbackground import (
    TEMP_DIR as SHEDAPBACKGROUND_TEMP_DIR,
    validate_image_file as sdb_validate_image_file,
    remove_background as sdb_remove_background,
    create_composite_image as sdb_create_composite_image,
    save_temp_result as sdb_save_temp_result,
    get_temp_file_path as sdb_get_temp_file_path,
    cleanup_temp_files as sdb_cleanup_temp_files,
    get_available_models_status as sdb_get_available_models_status,
)

# Modul SHEDAPDOMPET (Catatan Keuangan & Split Bill)
from modules.dompet.constants import (
    EXPENSE_CATEGORIES as DOMPET_EXPENSE_CATEGORIES,
    INCOME_CATEGORIES as DOMPET_INCOME_CATEGORIES,
)
from modules.dompet.service import (
    DOMPET_DIR,
    add_transaction as dompet_add_transaction,
    update_transaction as dompet_update_transaction,
    delete_transaction as dompet_delete_transaction,
    list_transactions as dompet_list_transactions,
    get_monthly_summary as dompet_get_monthly_summary,
    set_budget as dompet_set_budget,
    generate_csv_export as dompet_generate_csv_export,
)
from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id

# Modul SHEDAPQR (QR Code Studio & Smart Scanner)
from modules.qr.constants import (
    QR_TYPES as QR_TYPE_OPTIONS,
    STYLE_PRESETS as QR_STYLE_PRESETS,
    parse_qr_payload as qr_parse_payload,
)
from modules.qr.service import (
    generate_matrix as qr_generate_matrix,
    render_qr_png as qr_render_png,
    get_stats as qr_get_stats,
    list_items as qr_list_items,
    create_item as qr_create_item,
    update_item as qr_update_item,
    delete_item as qr_delete_item,
)

# Modul SHEDAPINVOICE (Invoice, Nota & Kwitansi Digital)
from modules.invoice.constants import (
    format_rupiah as inv_format_rupiah,
)
from modules.invoice.service import (
    get_profile as inv_get_profile,
    save_profile as inv_save_profile,
    generate_next_doc_number as inv_next_doc_number,
    get_summary as inv_get_summary,
    list_invoices as inv_list_invoices,
    get_invoice as inv_get_invoice,
    create_invoice as inv_create_invoice,
    update_invoice as inv_update_invoice,
    delete_invoice as inv_delete_invoice,
    render_invoice_pdf as inv_render_pdf,
    render_invoice_png as inv_render_png,
    _build_draft_render_payload as inv_build_draft_payload,
)

# Modul SHEDAPCV (ATS-Friendly CV & Cover Letter Studio)
from modules.cv.service import (
    get_stats as cv_get_stats,
    list_cvs as cv_list_cvs,
    get_cv as cv_get_cv,
    create_cv as cv_create_cv,
    update_cv as cv_update_cv,
    delete_cv as cv_delete_cv,
    render_cv_pdf as cv_render_pdf,
    render_cv_docx as cv_render_docx,
    render_cover_letter_pdf as cv_render_letter_pdf,
    render_cover_letter_docx as cv_render_letter_docx,
)

# Modul SHEDAPPDF (PDF Studio: Merge, Split, Reorder, Foto ke PDF, Watermark, Kunci/Buka)
from modules.pdf.constants import (
    format_bytes as pdf_format_bytes,
    sanitize_filename as pdf_sanitize_filename,
)
from modules.pdf.service import (
    get_stats as pdf_get_stats,
    list_history as pdf_list_history,
    get_history_item as pdf_get_item,
    get_history_file_bytes as pdf_get_file_bytes,
    save_result as pdf_save_result,
    delete_history_item as pdf_delete_item,
    inspect_pdf as pdf_inspect,
    op_merge_pdfs as pdf_op_merge,
    op_split_pdf as pdf_op_split,
    op_reorder_pdf as pdf_op_reorder,
    op_images_to_pdf as pdf_op_img2pdf,
    op_watermark_pdf as pdf_op_watermark,
    op_protect_pdf as pdf_op_protect,
)

# Modul SHEDAPKARTU (Flashcard & Kuis Pintar SRS Multi-Pelajaran)
from modules.kartu.constants import STARTER_PACKS as kartu_starter_packs
from modules.kartu.service import (
    list_decks as kartu_list_decks,
    get_stats as kartu_get_stats,
    get_deck as kartu_get_deck,
    create_deck as kartu_create_deck,
    update_deck as kartu_update_deck,
    delete_deck as kartu_delete_deck,
    install_starter_pack as kartu_install_starter,
    list_cards as kartu_list_cards,
    create_card as kartu_create_card,
    bulk_create_cards as kartu_bulk_create_cards,
    update_card as kartu_update_card,
    delete_card as kartu_delete_card,
    get_due_cards as kartu_get_due_cards,
    review_card as kartu_review_card,
    generate_quiz as kartu_generate_quiz,
    log_quiz_session as kartu_log_quiz_session,
)

# Modul SHEDAPPASFOTO (Studio Pas Foto 2x3, 3x4, 4x6, Paspor & Visa 300 DPI)
from modules.pasfoto.constants import (
    PASFOTO_SIZES,
    BG_PRESETS,
    SHEET_PRESETS,
    format_bytes as pf_format_bytes,
)
from modules.pasfoto.service import (
    process_pasfoto as pf_process,
    save_pasfoto_item as pf_save_item,
    list_items as pf_list_items,
    get_item as pf_get_item,
    get_file_bytes as pf_get_file_bytes,
    delete_item as pf_delete_item,
    get_stats as pf_get_stats,
)

# Modul SHEDAPHABIT (Pelacak Kebiasaan Harian, Heatmap & Pengingat Telegram)
from modules.habit.constants import HABIT_PRESETS
from modules.habit.service import (
    get_overview as habit_get_overview,
    create_habit as habit_create_habit,
    update_habit as habit_update_habit,
    delete_habit as habit_delete_habit,
    toggle_habit_log as habit_toggle_log,
    create_reminder as habit_create_reminder,
    update_reminder as habit_update_reminder,
    delete_reminder as habit_delete_reminder,
    get_reminder as habit_get_reminder,
    send_telegram_text as habit_send_telegram_text,
    format_reminder_message as habit_format_reminder_message,
    start_reminder_worker as habit_start_worker,
)

# Modul SHEDAPBRANKAS (Second Brain: Link, Catatan & Dokumen Cepat)
from modules.brankas.constants import format_bytes as brankas_format_bytes
from modules.brankas.service import (
    list_items as brankas_list_items,
    get_item as brankas_get_item,
    get_stats_and_tags as brankas_stats_and_tags,
    create_note_or_link as brankas_create_note_or_link,
    create_file_item as brankas_create_file_item,
    update_item as brankas_update_item,
    toggle_pin as brankas_toggle_pin,
    get_file_bytes as brankas_get_file_bytes,
    delete_item as brankas_delete_item,
)

# Konfigurasi Logging
logging.basicConfig(
    format="%(asctime)s - [ShedapAPI] - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger("ShedapAPI")

# Pastikan folder penyimpanan tersedia
CONVERTER_TEMP_DIR.mkdir(parents=True, exist_ok=True)
COMPRESSOR_TEMP_DIR.mkdir(parents=True, exist_ok=True)
DOWNLOADER_DIR.mkdir(parents=True, exist_ok=True)
DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
TRANSCRIBE_TEMP_DIR.mkdir(parents=True, exist_ok=True)
DOMPET_DIR.mkdir(parents=True, exist_ok=True)

# Inisialisasi Flask & CORS
WEBAPP_DIR = BASE_DIR / "webapp"
app = Flask(__name__, static_folder=str(WEBAPP_DIR), static_url_path="")
CORS(app, resources={r"/*": {"origins": "*"}})

# Header CORS tambahan untuk memastikan audio streaming lancar di semua browser / WebView
@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Range, Authorization"
    response.headers["Access-Control-Expose-Headers"] = "Content-Range, Accept-Ranges, Content-Length"
    return response


# ==============================================================================
# PERFORMANCE ENGINE: In-Memory Caches & Background Worker Queue
# ==============================================================================
_STREAM_URL_CACHE: Dict[str, dict] = {} # {video_id: {"url": str, "headers": dict, "expires": float}}
_SEARCH_CACHE: Dict[str, dict] = {}     # {cache_key: {"results": list, "time": float}}


class BackgroundDownloadManager:
    """
    Manajer antrean unduhan audio background yang hemat sumber daya.
    - Menghindari tabrakan proses yt-dlp ganda untuk video yang sama (race conditions & .part error).
    - Membatasi konkurensi (hanya 1 unduhan sekaligus) agar CPU & bandwidth streaming tidak tertekan.
    - Memberikan jeda waktu 1.5 detik agar browser klien dapat mengisi buffer audio terlebih dahulu.
    """
    def __init__(self):
        self.queue = queue.Queue()
        self.active_set = set()
        self.lock = threading.Lock()
        self.worker = threading.Thread(target=self._run, daemon=True)
        self.worker.start()

    def enqueue(self, video_id: str, title_hint: Optional[str] = None, artist_hint: Optional[str] = None):
        if not video_id:
            return
        with self.lock:
            if video_id in self.active_set:
                return
            if get_cached_file(video_id):
                return
            self.active_set.add(video_id)
            self.queue.put((video_id, title_hint, artist_hint))

    def _run(self):
        while True:
            vid = None
            try:
                vid, title, artist = self.queue.get()
                # Beri jeda kecil agar request streaming klien tidak tertekan
                time.sleep(1.5)
                if not get_cached_file(vid):
                    logger.info(f"[BgCacher] Memulai auto-cache MP3 320k untuk: {vid}")
                    download_audio_sync(vid, title, artist)
                    logger.info(f"[BgCacher] Auto-cache selesai: {vid}")
            except Exception as e:
                logger.debug(f"[BgCacher] Error auto-cache ({vid}): {e}")
            finally:
                if vid is not None:
                    with self.lock:
                        self.active_set.discard(vid)
                    self.queue.task_done()


download_manager = BackgroundDownloadManager()


def extract_stream_url_fast(video_id: str) -> Optional[Tuple[str, dict]]:
    """
    Ekstraksi direct audio stream URL mentah secepat kilat menggunakan client android/web
    dan cache memori _STREAM_URL_CACHE (valid 5 jam).
    Mengurangi waktu ekstraksi dari 18 detik menjadi ~1.4 detik (atau 0.001s jika cache hit).
    """
    now = time.time()
    cached = _STREAM_URL_CACHE.get(video_id)
    if cached and cached.get("expires", 0) > now:
        return cached["url"], cached["headers"]

    fast_ydl_opts = {
        "format": "bestaudio[ext=m4a]/bestaudio/best",
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "extractor_args": {
            "youtube": {
                "player_client": ["android", "web"]
            }
        },
        "skip_download": True,
    }
    try:
        with YoutubeDL(fast_ydl_opts) as ydl:
            info = ydl.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=False)
            stream_url = info.get("url")
            if not stream_url:
                return None
            http_headers = info.get("http_headers", {})
            _STREAM_URL_CACHE[video_id] = {
                "url": stream_url,
                "headers": http_headers,
                "expires": now + 18000, # 5 jam
                "info": info
            }
            return stream_url, http_headers
    except Exception as e:
        logger.warning(f"Fast stream extraction failed ({video_id}): {e}")
        return None


# ==============================================================================
# 1. GET /api/search?q=... -> Pencarian YT Music (Dengan Caching Cerdas)
# ==============================================================================
@app.route("/api/search", methods=["GET"])
def api_search():
    """
    Mencari lagu di YouTube Music.
    Dilengkapi memory caching cerdas (30 menit) dan otomatis memicu background pre-warm
    untuk stream 3 lagu teratas agar saat diklik langsung berbunyi instan tanpa delay.
    """
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"status": "error", "message": "Parameter 'q' (kueri pencarian) wajib diisi."}), 400

    limit = int(request.args.get("limit", MAX_SEARCH_RESULTS))
    cache_key = f"{query.lower()}_{limit}"
    now = time.time()

    cached_entry = _SEARCH_CACHE.get(cache_key)
    if cached_entry and (now - cached_entry["time"] < 1800):
        results = [dict(item) for item in cached_entry["results"]]
    else:
        logger.info(f"Menerima pencarian lagu: '{query}' (limit: {limit})")
        try:
            results = search_song_sync(query, limit=limit)
            _SEARCH_CACHE[cache_key] = {"results": results, "time": now}
        except Exception as e:
            logger.error(f"Gagal melakukan pencarian untuk '{query}': {e}", exc_info=True)
            return jsonify({"status": "error", "message": f"Gagal mencari lagu: {str(e)}"}), 500

    # Perbarui status file lokal secara dinamis
    for item in results:
        vid = item.get("id")
        cached = get_cached_file(vid) if vid else None
        item["is_downloaded"] = bool(cached)
        item["local_url"] = f"/file/{cached.name}" if cached else None
        item["thumbnail"] = f"https://img.youtube.com/vi/{vid}/hqdefault.jpg"

    # Pre-warm 3 lagu teratas di latar belakang agar siap putar seketika
    def _prewarm_top(items):
        for it in items[:3]:
            v = it.get("id")
            if v and not get_cached_file(v):
                extract_stream_url_fast(v)
    threading.Thread(target=_prewarm_top, args=(results,), daemon=True).start()

    return jsonify({
        "status": "success",
        "query": query,
        "total": len(results),
        "results": results
    })


# ==============================================================================
# 2. GET /api/stream?id=... -> Direct Stream URL Mentah (m4a/webm)
# ==============================================================================
@app.route("/api/stream", methods=["GET"])
def api_stream():
    """
    Mengekstrak Direct Audio Stream URL mentah dari YouTube secepat kilat.
    Jika file sudah tersimpan di cache lokal, otomatis mengembalikan URL file lokal.
    """
    video_id = request.args.get("id", "").strip()
    if not video_id:
        return jsonify({"status": "error", "message": "Parameter 'id' (YouTube Video ID) wajib diisi."}), 400

    # 1. Cek apakah sudah ada file di cache lokal
    cached = get_cached_file(video_id)
    if cached:
        logger.info(f"Stream hit cache lokal untuk video_id: {video_id} -> {cached.name}")
        meta = _METADATA_CACHE.get(video_id, {})
        return jsonify({
            "status": "success",
            "id": video_id,
            "url": f"/file/{cached.name}",
            "is_local": True,
            "filename": cached.name,
            "title": meta.get("title", cached.stem),
            "artist": meta.get("artist", "Artis"),
            "duration": meta.get("duration"),
            "duration_str": meta.get("duration_str"),
            "format": cached.suffix.replace(".", "")
        })

    # 2. Ekstraksi cepat menggunakan extractor teroptimasi
    logger.info(f"Mengekstrak fast direct stream URL untuk video_id: {video_id}")
    extracted = extract_stream_url_fast(video_id)
    if not extracted:
        return jsonify({"status": "error", "message": "Gagal mengekstrak direct stream URL dari video ini."}), 404

    stream_url, http_headers = extracted
    cached_info = _STREAM_URL_CACHE.get(video_id, {}).get("info", {})

    title = cached_info.get("title", "Unknown Title")
    artist = cached_info.get("uploader") or cached_info.get("channel") or "Unknown Artist"
    duration = cached_info.get("duration")

    if video_id not in _METADATA_CACHE:
        _METADATA_CACHE[video_id] = {
            "id": video_id,
            "title": title,
            "artist": artist,
            "duration": duration,
            "duration_str": format_duration(duration),
            "url": f"https://music.youtube.com/watch?v={video_id}"
        }
        _save_metadata()
    else:
        meta = _METADATA_CACHE[video_id]
        changed = False
        if (not meta.get("title") or meta.get("title") == "Unknown Title") and title:
            meta["title"] = title
            changed = True
        if (not meta.get("artist") or meta.get("artist") == "Unknown Artist") and artist:
            meta["artist"] = artist
            changed = True
        if not meta.get("duration") and duration:
            meta["duration"] = duration
            meta["duration_str"] = format_duration(duration)
            changed = True
        if changed:
            _save_metadata()

    return jsonify({
        "status": "success",
        "id": video_id,
        "url": f"/api/stream-audio/{video_id}",
        "proxy_url": f"/api/stream-audio/{video_id}",
        "raw_stream_url": stream_url,
        "is_local": False,
        "title": title,
        "artist": artist,
        "duration": duration,
        "duration_str": format_duration(duration),
        "ext": cached_info.get("ext", "m4a"),
        "acodec": cached_info.get("acodec", "aac"),
    })


# ==============================================================================
# 2B. GET /api/stream-audio/<video_id> -> Reverse Audio Stream Proxy
# ==============================================================================
@app.route("/api/stream-audio/<video_id>", methods=["GET", "HEAD"])
def api_stream_audio_proxy(video_id):
    """
    Reverse Audio Stream Proxy Ultra-Responsif (Spotify-Like Performance).
    1. Jika file MP3 lokal ada -> langsung disajikan seketika (3ms TTFB) dengan byte-range 206.
    2. Mendukung ?preload=1 untuk pemanasan awal tanpa streaming konten.
    3. Jika file belum lokal -> dialirkan realtime dari stream URL yang sudah di-cache di memori,
       serta mendaftarkan auto-cache background yang terkontrol via BackgroundDownloadManager.
    """
    # 1. Penyajian file MP3 lokal instan (0-3 ms)
    cached = get_cached_file(video_id)
    if cached:
        return send_from_directory(str(DOWNLOAD_DIR), cached.name, conditional=True)

    # 2. Tangani request preload
    if request.args.get("preload") == "1":
        def _bg_warm(vid):
            extract_stream_url_fast(vid)
            download_manager.enqueue(vid)
        threading.Thread(target=_bg_warm, args=(video_id,), daemon=True).start()
        return jsonify({"status": "preloaded", "id": video_id})

    # Daftarkan ke background download manager dengan antrean teratur
    download_manager.enqueue(video_id)

    # 3. Ambil stream URL (dari memory cache jika sudah hangat, atau fast extractor ~1.4s)
    extracted = extract_stream_url_fast(video_id)
    if not extracted:
        return jsonify({"status": "error", "message": "Direct stream tidak ditemukan."}), 404

    stream_url, http_headers = extracted
    upstream_headers = dict(http_headers)
    if "Range" in request.headers:
        upstream_headers["Range"] = request.headers["Range"]

    try:
        upstream = requests.get(stream_url, headers=upstream_headers, stream=True, timeout=(8, None))

        # Jika upstream URL kedaluwarsa (403/410), invalidasi cache dan coba ekstrak ulang sekali
        if upstream.status_code in (403, 410):
            logger.warning(f"Upstream stream expired ({upstream.status_code}) untuk {video_id}. Memperbarui...")
            _STREAM_URL_CACHE.pop(video_id, None)
            extracted = extract_stream_url_fast(video_id)
            if extracted:
                stream_url, http_headers = extracted
                upstream_headers = dict(http_headers)
                if "Range" in request.headers:
                    upstream_headers["Range"] = request.headers["Range"]
                try:
                    upstream.close()
                except Exception:
                    pass
                upstream = requests.get(stream_url, headers=upstream_headers, stream=True, timeout=(8, None))

        res_headers = {
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=14400"
        }
        for h in ["Content-Type", "Content-Length", "Content-Range"]:
            if h in upstream.headers:
                res_headers[h] = upstream.headers[h]

        if request.method == "HEAD":
            upstream.close()
            return Response(b"", status=upstream.status_code, headers=res_headers)

        def stream_generator():
            try:
                for chunk in upstream.iter_content(chunk_size=65536):
                    if chunk:
                        yield chunk
            except Exception as e:
                logger.debug(f"Stream client disconnected ({video_id}): {e}")
            finally:
                upstream.close()

        return Response(
            stream_generator(),
            status=upstream.status_code,
            headers=res_headers
        )
    except Exception as e:
        logger.error(f"Proxy stream error ({video_id}): {e}")
        return jsonify({"status": "error", "message": f"Proxy streaming gagal: {str(e)}"}), 500


# ==============================================================================
# 2B-2. GET /api/preload?id=... / ?ids=... -> Eager Pre-warm Helper
# ==============================================================================
@app.route("/api/preload", methods=["GET"])
def api_preload():
    """
    Endpoint pemanasan awal stream audio untuk lagu berikutnya atau beberapa lagu teratas.
    Mengunduh ke cache memori sehingga saat user klik, pemutaran langsung instan.
    """
    ids_param = request.args.get("ids", "").strip() or request.args.get("id", "").strip()
    if not ids_param:
        return jsonify({"status": "error", "message": "Parameter 'id' atau 'ids' diperlukan."}), 400

    vids = [v.strip() for v in ids_param.split(",") if v.strip()][:6]

    def _preload_worker(vids_to_warm):
        for vid in vids_to_warm:
            if not get_cached_file(vid):
                extract_stream_url_fast(vid)
                download_manager.enqueue(vid)

    threading.Thread(target=_preload_worker, args=(vids,), daemon=True).start()
    return jsonify({"status": "success", "queued": vids})


# ==============================================================================
# 2C. GET /api/lyrics -> Mengambil Lirik Lagu (Structured & LRC)
# ==============================================================================
@app.route("/api/lyrics", methods=["GET"])
def api_lyrics():
    """
    Mengambil lirik lagu berstruktur rapi (.txt) dan lirik sinkron (.lrc)
    berdasarkan video_id atau judul/artis untuk Web App & Telegram Mini App.
    Mendukung parameter refresh=1 untuk memaksa pengambilan ulang lirik bersih dari LRCLIB.
    """
    video_id = request.args.get("id", "").strip()
    title = request.args.get("title", "").strip()
    artist = request.args.get("artist", "").strip()
    duration_arg = request.args.get("duration", "").strip()
    force_refresh = request.args.get("refresh", "").lower() in ["1", "true"] or request.args.get("force", "").lower() in ["1", "true"]

    meta = _METADATA_CACHE.get(video_id, {})
    if (not title or not artist) and video_id:
        from modules.music.service import get_or_fetch_song_meta
        fetched = get_or_fetch_song_meta(video_id)
        if not title:
            title = fetched.get("title", "")
        if not artist:
            artist = fetched.get("artist", "")
        if video_id not in _METADATA_CACHE:
            _METADATA_CACHE[video_id] = fetched
        meta = _METADATA_CACHE.get(video_id, fetched)
    else:
        if not title:
            title = meta.get("title", "")
        if not artist:
            artist = meta.get("artist", "")

    # Normalisasi cerdas: jika artist adalah nama channel/label dan title berisi "Artist - Song"
    if " - " in title and (
        not artist or artist.lower() in ["unknown", "unknown artist", "various artists", "youtube audio"]
        or any(k in artist.lower() for k in ["records", "official", "channel", "topic", "studio", "vevo", "entertainment", "media", "musica"])
    ):
        parts = title.split(" - ", 1)
        artist = parts[0].strip()
        title = parts[1].strip()
    target_dur = None
    if duration_arg:
        try:
            target_dur = float(duration_arg)
        except Exception:
            pass
    if not target_dur and meta.get("duration"):
        try:
            target_dur = float(meta["duration"])
        except Exception:
            pass
    duration = target_dur

    # 1. Cek file lokal jika tidak dipaksa refresh
    txt_file = get_txt_file(video_id) if video_id else None
    lrc_file = get_lrc_file(video_id) if video_id else None

    structured = None
    raw_lrc = None
    is_cached_lrc_valid = False

    if not force_refresh:
        if txt_file and txt_file.exists():
            try:
                with open(txt_file, "r", encoding="utf-8") as f:
                    structured = f.read()
            except Exception:
                pass

        if lrc_file and lrc_file.exists():
            try:
                with open(lrc_file, "r", encoding="utf-8") as f:
                    cached_content = f.read()
                # Validasi kualitas timestamp lrc lokal (Anti-Snippet / Anti-Mismatch)
                ts = [int(m[0])*60 + float(m[1]) for m in re.findall(r'\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]', cached_content)]
                if ts:
                    last_ts = ts[-1]
                    first_ts = ts[0]
                    if target_dur:
                        cov = last_ts / target_dur
                        # Validasi: Lirik harus mencakup minimal 65% durasi lagu (tidak boleh truncated)
                        # dan tidak boleh melampaui durasi audio > 8%
                        if 0.65 <= cov <= 1.08 and first_ts < (target_dur * 0.5):
                            raw_lrc = cached_content
                            is_cached_lrc_valid = True
                    else:
                        raw_lrc = cached_content
                        is_cached_lrc_valid = True
            except Exception:
                pass

    # 2. Jika belum ada di disk, lrc lokal terpotong/mismatch, atau dipaksa refresh, ambil dari LRCLIB
    if force_refresh or not is_cached_lrc_valid or not structured or not raw_lrc:
        synced_lyr, plain_lyr, _, is_synced = fetch_lyrics_from_lrclib(artist, title, target_dur)
        if synced_lyr or plain_lyr:
            raw_lrc = synced_lyr or plain_lyr
            if video_id:
                try:
                    with open(DOWNLOAD_DIR / f"{video_id}.lrc", "w", encoding="utf-8") as f:
                        f.write(raw_lrc)
                    meta["has_lrc"] = True
                    meta["is_synced"] = is_synced
                    meta["raw_lyrics"] = raw_lrc
                except Exception:
                    pass

        if plain_lyr or synced_lyr:
            new_structured = build_structured_lyrics(title, artist, plain_lyr, synced_lyr)
            if new_structured:
                structured = new_structured
                if video_id:
                    try:
                        with open(DOWNLOAD_DIR / f"{video_id}.txt", "w", encoding="utf-8") as f:
                            f.write(structured)
                        meta["has_txt"] = True
                        meta["structured_lyrics"] = structured
                    except Exception:
                        pass
        if video_id and meta:
            _METADATA_CACHE[video_id] = meta
            _save_metadata()

    # Validasi ketat format timestamp LRC [mm:ss.xx]
    has_valid_lrc_timestamps = bool(raw_lrc and re.search(r"\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]", raw_lrc))

    return jsonify({
        "status": "success",
        "id": video_id,
        "title": title,
        "artist": artist,
        "structured_lyrics": structured,
        "message": "Lirik berhasil dimuat" if (structured or raw_lrc) else "Lirik belum tersedia di database.",
        "raw_lyrics": raw_lrc or "",
        "has_lrc": bool(raw_lrc),
        "has_txt": bool(structured),
        "is_synced": has_valid_lrc_timestamps,
        "lrc_url": f"/file/{video_id}.lrc" if raw_lrc and video_id else None,
        "txt_url": f"/file/{video_id}.txt" if structured and video_id else None,
    })


# ==============================================================================
# 3. POST /api/download -> Unduh MP3 320kbps ke Disk Lokal
# ==============================================================================
@app.route("/api/download", methods=["POST"])
def api_download():
    """
    Menerima JSON body: {"id": "...", "title": "...", "artist": "..."}
    Memicu yt-dlp untuk mengunduh audio berkualitas MP3 320kbps ke folder lokal downloads/
    lengkap dengan cover artwork dan auto-sync lirik (.lrc/.txt).
    """
    data = request.get_json(silent=True) or {}
    video_id = data.get("id", "").strip() or request.args.get("id", "").strip()

    if not video_id:
        return jsonify({"status": "error", "message": "Field 'id' lagu wajib disertakan."}), 400

    title_hint = data.get("title")
    artist_hint = data.get("artist")

    logger.info(f"Memicu unduhan MP3 320k untuk video_id: {video_id} ('{title_hint}' by '{artist_hint}')")

    try:
        cached_file = get_cached_file(video_id)
        if cached_file:
            logger.info(f"Lagu {video_id} sudah ada di disk: {cached_file.name}")
            meta = _METADATA_CACHE.get(video_id, {})
            meta["user_downloaded"] = True
            _METADATA_CACHE[video_id] = meta
            _save_metadata()

            # Skenario A: Kirim audio ke Telegram chat jika belum terkirim
            def _bg_send_existing():
                try:
                    from modules.common.telegram_sync import send_downloaded_audio_to_telegram
                    send_downloaded_audio_to_telegram(video_id, chat_id=data.get("chat_id"))
                except Exception as e_send:
                    logger.warning(f"Gagal melempar lagu lama ke Telegram chat ({video_id}): {e_send}")

            threading.Thread(target=_bg_send_existing, daemon=True).start()

            return jsonify({
                "status": "success",
                "message": "Lagu sudah tersedia di penyimpanan lokal.",
                "already_exists": True,
                "id": video_id,
                "filename": cached_file.name,
                "file_url": f"/file/{cached_file.name}",
                "title": meta.get("title", cached_file.stem),
                "artist": meta.get("artist", "Artis"),
            })

        file_path_str, meta = download_audio_sync(video_id, title_hint, artist_hint)
        if not file_path_str or not Path(file_path_str).exists():
            return jsonify({"status": "error", "message": "Proses unduh gagal, file tidak tersimpan."}), 500

        meta["user_downloaded"] = True
        _METADATA_CACHE[video_id] = meta
        _save_metadata()

        filename = Path(file_path_str).name
        logger.info(f"Berhasil mengunduh lagu ke: {filename}")

        # Skenario A: Kirim audio baru ke Telegram chat di background thread
        def _bg_send_new():
            try:
                from modules.common.telegram_sync import send_downloaded_audio_to_telegram
                send_downloaded_audio_to_telegram(video_id, chat_id=data.get("chat_id"))
            except Exception as e_send:
                logger.warning(f"Gagal melempar lagu baru ke Telegram chat ({video_id}): {e_send}")

        threading.Thread(target=_bg_send_new, daemon=True).start()

        return jsonify({
            "status": "success",
            "message": "Lagu berhasil diunduh ke disk server (MP3 320kbps).",
            "already_exists": False,
            "id": video_id,
            "filename": filename,
            "file_url": f"/file/{filename}",
            "title": meta.get("title", title_hint or filename),
            "artist": meta.get("artist", artist_hint or "Artis"),
            "duration": meta.get("duration"),
            "duration_str": meta.get("duration_str"),
        })

    except Exception as e:
        logger.error(f"Gagal mengunduh audio {video_id}: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Gagal mengunduh lagu: {str(e)}"}), 500


# ==============================================================================
# 4. GET /api/offline-songs -> Daftar Playlist Lagu Offline
# ==============================================================================
@app.route("/api/offline-songs", methods=["GET"])
def api_offline_songs():
    """
    Membaca folder downloads/ dan metadata.json, mengembalikan daftar lagu
    yang tersedia di disk lokal sebagai Playlist Offline.
    """
    _load_metadata()
    valid_extensions = {".mp3", ".m4a", ".opus", ".ogg", ".wav", ".flac"}
    songs = []

    if DOWNLOAD_DIR.exists():
        audio_files = [
            f for f in DOWNLOAD_DIR.iterdir()
            if f.is_file() and f.suffix.lower() in valid_extensions and f.stat().st_size > 1000
        ]
        audio_files.sort(key=lambda f: f.stat().st_mtime, reverse=True)

        user_downloaded_found = any(
            _METADATA_CACHE.get(f.stem, {}).get("user_downloaded") for f in audio_files
        )

        for file in audio_files:
            video_id = file.stem
            meta = _METADATA_CACHE.get(video_id, {})
            if not request.args.get("all") and user_downloaded_found and not meta.get("user_downloaded"):
                continue

            thumb_file = DOWNLOAD_DIR / f"{video_id}.jpg"
            if thumb_file.exists():
                thumbnail_url = f"/file/{thumb_file.name}"
            else:
                thumbnail_url = f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"

            title = meta.get("title") or file.stem
            artist = meta.get("artist") or "Koleksi Offline"
            duration = meta.get("duration")
            duration_str = meta.get("duration_str")

            if not duration or duration <= 0:
                try:
                    from mutagen.mp3 import MP3
                    audio_tag = MP3(file)
                    duration = int(audio_tag.info.length)
                    duration_str = format_duration(duration)
                except Exception:
                    pass

            if not duration_str or duration_str == "--:--":
                duration_str = format_duration(duration)

            songs.append({
                "id": video_id,
                "filename": file.name,
                "title": title,
                "artist": artist,
                "album": meta.get("album", "Shedap Offline Storage"),
                "duration": duration,
                "duration_str": duration_str,
                "size_bytes": file.stat().st_size,
                "size_mb": round(file.stat().st_size / (1024 * 1024), 2),
                "url": f"/file/{file.name}",
                "thumbnail": thumbnail_url,
                "has_lrc": (DOWNLOAD_DIR / f"{video_id}.lrc").exists(),
                "is_offline": True,
            })

    return jsonify({
        "status": "success",
        "total": len(songs),
        "songs": songs
    })


# ==============================================================================
# 4B. DELETE /api/offline-songs/<video_id> -> Hapus Lagu Offline dari Disk & Telegram Chat
# ==============================================================================
@app.route("/api/offline-songs/<video_id>", methods=["DELETE"])
def api_delete_offline_song(video_id):
    """Menghapus berkas lagu lokal (audio, thumbnail, lirik) dari disk server & pesan Telegram (Skenario A)."""
    video_id = video_id.strip()
    try:
        from modules.common.telegram_sync import delete_song_fully
        res = delete_song_fully(video_id)
        _load_metadata()
        return jsonify(res)
    except Exception as e:
        logger.error(f"Gagal menghapus lagu offline {video_id}: {e}", exc_info=True)
        return jsonify({"status": "error", "message": str(e)}), 500


# ==============================================================================
# 4C. GET /api/recommendations -> Spotify Autoplay & Radio Engine
# ==============================================================================
@app.route("/api/recommendations", methods=["GET"])
def api_recommendations():
    """
    Mengambil rekomendasi lagu (Spotify Autoplay / Radio Engine)
    berdasarkan YouTube Music Watch Playlist atau artis yang sedang diputar.
    """
    video_id = request.args.get("id", "").strip()
    artist = request.args.get("artist", "").strip()
    title = request.args.get("title", "").strip()

    recommendations = []

    # 1. Coba ytmusicapi get_watch_playlist jika ada video_id
    if video_id:
        try:
            from ytmusicapi import YTMusic
            yt = YTMusic()
            wp = yt.get_watch_playlist(videoId=video_id, limit=10)
            tracks = wp.get("tracks", [])
            for t in tracks:
                vid = t.get("videoId")
                if not vid or vid == video_id:
                    continue
                artists_list = t.get("artists", [])
                if isinstance(artists_list, list):
                    art_str = ", ".join([a.get("name", "") for a in artists_list if isinstance(a, dict) and a.get("name")])
                else:
                    art_str = str(artists_list)

                cached = get_cached_file(vid) if vid else None
                dur_str = t.get("length", "--:--")
                rec_item = {
                    "id": vid,
                    "title": t.get("title", "Unknown Title"),
                    "artist": art_str or artist or "Unknown Artist",
                    "album": t.get("album", {}).get("name", "Single") if isinstance(t.get("album"), dict) else "Single",
                    "duration": time_to_seconds(dur_str),
                    "duration_str": dur_str,
                    "thumbnail": f"https://img.youtube.com/vi/{vid}/hqdefault.jpg",
                    "is_downloaded": bool(cached),
                    "local_url": f"/file/{cached.name}" if cached else None,
                }
                recommendations.append(rec_item)
                if vid in _METADATA_CACHE:
                    _METADATA_CACHE[vid].update(rec_item)
                else:
                    _METADATA_CACHE[vid] = rec_item

            if recommendations:
                _save_metadata()
                return jsonify({
                    "status": "success",
                    "source": "radio",
                    "songs": recommendations[:10],
                    "results": recommendations[:10]
                })
        except Exception as e:
            logger.warning(f"Error fetching watch playlist for {video_id}: {e}")

    # 2. Fallback pencarian lagu serupa
    fallback_q = f"{artist} hits" if artist else (f"{title} radio" if title else "Top Hits Indonesia 2026")
    try:
        results = search_song_sync(fallback_q, limit=8)
        filtered = [s for s in results if s.get("id") != video_id]
        for item in filtered:
            vid = item.get("id")
            cached = get_cached_file(vid) if vid else None
            item["is_downloaded"] = bool(cached)
            item["local_url"] = f"/file/{cached.name}" if cached else None
            item["thumbnail"] = f"https://img.youtube.com/vi/{vid}/hqdefault.jpg"
        return jsonify({
            "status": "success",
            "source": "search_fallback",
            "songs": filtered[:8],
            "results": filtered[:8]
        })
    except Exception as e:
        logger.error(f"Error fallback recommendations: {e}")
        return jsonify({"status": "error", "message": str(e), "songs": []}), 500


# ==============================================================================
# 5. POST /api/convert -> In-App Universal File Transcoder
# ==============================================================================
@app.route("/api/convert", methods=["POST"])
def api_convert():
    """
    Menerima file dari request.files['file'] dan target format dari request.form['target_format'].
    Menyimpan file yang diunggah ke CONVERTER_TEMP_DIR, menjalankan perform_conversion_sync(),
    dan mengembalikan URL file hasil konversi untuk diunduh langsung oleh browser Web App.
    """
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "Field 'file' tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"status": "error", "message": "Tidak ada berkas yang dipilih."}), 400

    target_format = request.form.get("target_format", "").strip().lower().replace(".", "")
    if not target_format:
        return jsonify({"status": "error", "message": "Parameter 'target_format' wajib diisi."}), 400

    original_name = uploaded_file.filename
    raw_stem = Path(original_name).stem
    clean_stem = re.sub(r'[^\w\-.]', '_', raw_stem).strip('_')[:50] or "document"
    src_ext = Path(original_name).suffix.lower()
    timestamp = int(time.time() * 1000)

    temp_input_filename = f"{clean_stem}_{timestamp}{src_ext}"
    temp_input_path = CONVERTER_TEMP_DIR / temp_input_filename

    logger.info(f"Menerima upload berkas untuk konversi: '{original_name}' -> '.{target_format}'")

    try:
        uploaded_file.save(str(temp_input_path))

        if not temp_input_path.exists() or temp_input_path.stat().st_size == 0:
            return jsonify({"status": "error", "message": "Berkas yang diunggah kosong (0 bytes)."}), 400

        success, output_path, message = perform_conversion_sync(str(temp_input_path), target_format)
        if not success or not output_path or not Path(output_path).exists():
            return jsonify({"status": "error", "message": message or "Gagal mengonversi berkas."}), 500

        out_file = Path(output_path)
        logger.info(f"Konversi berhasil: {out_file.name} ({out_file.stat().st_size} bytes)")

        return jsonify({
            "status": "success",
            "message": "Konversi berhasil! Berkas siap diunduh.",
            "filename": out_file.name,
            "original_filename": original_name,
            "target_format": target_format,
            "file_url": f"/file/{out_file.name}",
            "size_bytes": out_file.stat().st_size,
            "size_mb": round(out_file.stat().st_size / (1024 * 1024), 2)
        })

    except Exception as e:
        logger.error(f"Error pada /api/convert: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan sistem saat konversi: {str(e)}"}), 500
    finally:
        try:
            if temp_input_path.exists():
                temp_input_path.unlink()
        except Exception:
            pass
        try:
            cleanup_temp_files(max_age_seconds=3600)
        except Exception:
            pass


# ==============================================================================
# 5b. POST /api/compress -> In-App Universal File Compressor
# ==============================================================================
@app.route("/api/compress", methods=["POST"])
def api_compress():
    """
    Menerima file dari request.files['file'] dan tingkat kompresi dari request.form['level'].
    Menyimpan file yang diunggah ke COMPRESSOR_TEMP_DIR, menjalankan perform_compression_sync_backend(),
    dan mengembalikan URL file hasil kompresi beserta metrik penghematan memori.
    """
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "Field 'file' tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"status": "error", "message": "Tidak ada berkas yang dipilih."}), 400

    level = request.form.get("level", "medium").strip().lower()
    valid_levels = ["lossless", "low", "medium", "high", "extreme", "ultra_low", "light", "balanced", "strong", "ultra"]
    if level not in valid_levels:
        level = "medium"

    options = {
        "convert_webp": request.form.get("convert_webp", "").lower() in ["true", "1", "yes"],
        "mute_audio": request.form.get("mute_audio", "").lower() in ["true", "1", "yes"],
        "target_resolution": request.form.get("target_resolution", "").strip() or None,
        "target_bitrate": request.form.get("target_bitrate", "").strip() or None,
        "to_mono": request.form.get("to_mono", "").lower() in ["true", "1", "yes"],
    }

    original_name = uploaded_file.filename
    clean_stem = re.sub(r'[^\w\-.]', '_', Path(original_name).stem)[:60]
    src_ext = Path(original_name).suffix.lower()
    timestamp = int(time.time())

    temp_input_filename = f"{clean_stem}_{timestamp}{src_ext}"
    temp_input_path = COMPRESSOR_TEMP_DIR / temp_input_filename

    logger.info(f"Menerima upload berkas untuk kompresi: '{original_name}' (level={level}, options={options})")

    try:
        uploaded_file.save(str(temp_input_path))

        success, output_path, meta = perform_compression_sync_backend(
            str(temp_input_path), level, options=options, original_filename=original_name
        )
        if not success or not output_path or not Path(output_path).exists():
            return jsonify({"status": "error", "message": meta.get("message", "Gagal mengompresi berkas.")}), 500

        logger.info(f"Kompresi berhasil: {meta.get('filename')} (Hemat {meta.get('saved_percent')})")
        return jsonify(meta)

    except Exception as e:
        logger.error(f"Error pada /api/compress: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan sistem saat kompresi: {str(e)}"}), 500
    finally:
        try:
            if temp_input_path.exists():
                temp_input_path.unlink()
        except Exception:
            pass


# ==============================================================================
# 6. GET /file/<filename> -> Serving Audio Statis (206) & Unduhan Berkas
# ==============================================================================
@app.route("/file/<filename>", methods=["GET"])
def serve_downloaded_file(filename):
    """
    Menyajikan file audio atau dokumen hasil konversi dari DOWNLOAD_DIR, CONVERTER_TEMP_DIR,
    atau COMPRESSOR_TEMP_DIR.
    Flask send_from_directory dengan conditional=True otomatis mendukung
    HTTP 206 Partial Content (Byte Range) agar progress bar audio dapat di-seek di browser
    dan file dapat diunduh langsung ke memori lokal HP/komputer.
    """
    # 1. Cek di folder DOWNLOAD_DIR (Audio & Cover)
    file_path = DOWNLOAD_DIR / filename
    if file_path.exists() and file_path.is_file():
        force_download = request.args.get("download", "0") == "1"
        return send_from_directory(
            str(DOWNLOAD_DIR),
            filename,
            as_attachment=force_download,
            download_name=filename,
            conditional=True
        )

    # 2. Cek di folder CONVERTER_TEMP_DIR (File hasil konversi)
    conv_file_path = CONVERTER_TEMP_DIR / filename
    if conv_file_path.exists() and conv_file_path.is_file():
        return send_from_directory(
            str(CONVERTER_TEMP_DIR),
            filename,
            as_attachment=True,
            download_name=filename,
            conditional=True
        )

    # 3. Cek di folder COMPRESSOR_TEMP_DIR (File hasil kompresi)
    comp_file_path = COMPRESSOR_TEMP_DIR / filename
    if comp_file_path.exists() and comp_file_path.is_file():
        return send_from_directory(
            str(COMPRESSOR_TEMP_DIR),
            filename,
            as_attachment=True,
            download_name=filename,
            conditional=True
        )

    # 4. Cek di folder DOWNLOADER_DIR (Berkas hasil SHEDAPDOWNLOADER)
    down_file_path = DOWNLOADER_DIR / filename
    if down_file_path.exists() and down_file_path.is_file():
        is_stream = request.args.get("stream", "0") == "1"
        custom_name = request.args.get("name")
        download_name = custom_name.strip() if custom_name else filename
        return send_from_directory(
            str(DOWNLOADER_DIR),
            filename,
            as_attachment=not is_stream,
            download_name=download_name,
            conditional=True
        )

    return jsonify({"status": "error", "message": "File tidak ditemukan di server."}), 404


# ==============================================================================
# 6A. SHEDAPDOWNLOADER - Universal Media & Video Downloader API
# ==============================================================================
@app.route("/api/downloader/detect", methods=["POST"])
def api_downloader_detect():
    """Mendeteksi platform media sosial dari URL link."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400
    info = downloader_detect_platform(url)
    return jsonify({"status": "success", "platform": info})


@app.route("/api/downloader/info", methods=["POST"])
def api_downloader_info():
    """Menganalisis link media sosial dan mengembalikan metadata serta pilihan format."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400
    try:
        info = downloader_extract_info(url)
        return jsonify(info)
    except ValueError as ve:
        return jsonify({"status": "error", "message": str(ve)}), 400
    except Exception as e:
        logger.error(f"Error pada /api/downloader/info: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan saat memeriksa tautan: {str(e)[:120]}"}), 500


@app.route("/api/downloader/download", methods=["POST"])
def api_downloader_download():
    """Memulai proses pengunduhan media sosial di latar belakang dengan tracking progres."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400

    format_type = data.get("format_type", "mp4").strip().lower()
    quality = data.get("quality", "720p" if format_type == "mp4" else "320k").strip().lower()

    if format_type not in ["mp4", "mp3"]:
        return jsonify({"status": "error", "message": "Format harus 'mp4' atau 'mp3'."}), 400

    try:
        task_id = downloader_start_task(url, format_type, quality)
        return jsonify({
            "status": "processing",
            "task_id": task_id,
            "message": "Pengunduhan sedang diproses di latar belakang.",
        })
    except Exception as e:
        logger.error(f"Error pada /api/downloader/download: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Gagal memulai unduhan: {str(e)[:120]}"}), 500


@app.route("/api/downloader/status/<task_id>", methods=["GET"])
def api_downloader_status(task_id):
    """Mengecek progres atau hasil pengunduhan berdasarkan task_id."""
    status_data = downloader_get_task_status(task_id)
    if not status_data:
        return jsonify({"status": "error", "message": "Task ID tidak ditemukan atau telah kedaluwarsa."}), 404
    return jsonify(status_data)


# ==============================================================================
# 6B. GET /api/duo/tts -> Microsoft Azure Custom Neural Voice TTS (Duolingo AI)
# ==============================================================================
DUO_TTS_CACHE_DIR = Path(__file__).resolve().parent / "cache" / "duo_tts"
DUO_TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Duolingo Characters mapped to authentic Microsoft Azure Custom Neural Voices
DUO_CHARACTER_VOICES = {
    "junior": {"voice": "en-US-AnaNeural", "rate": "+8%", "pitch": "+10Hz"},
    "zari": {"voice": "en-US-AriaNeural", "rate": "+10%", "pitch": "+5Hz"},
    "oscar": {"voice": "en-US-GuyNeural", "rate": "-2%", "pitch": "-6Hz"},
    "lily": {"voice": "en-US-JennyNeural", "rate": "-8%", "pitch": "-10Hz"},
    "bea": {"voice": "en-US-AvaNeural", "rate": "+3%", "pitch": "+2Hz"},
    "duo": {"voice": "en-US-AndrewMultilingualNeural", "rate": "+4%", "pitch": "+4Hz"},
    "eddy": {"voice": "en-US-EricNeural", "rate": "+2%", "pitch": "+0Hz"},
    "lin": {"voice": "en-US-EmmaMultilingualNeural", "rate": "-2%", "pitch": "-2Hz"},
}


@app.route("/api/duo/tts", methods=["GET"])
def duo_tts_endpoint():
    """
    Microsoft Azure Custom Neural Voice TTS Engine untuk Duolingo Characters
    Karakter: Junior (Ana), Zari (Aria), Oscar (Guy), Lily (Jenny), Bea (Ava), Duo (AndrewMultilingual).
    Mendukung speed slow (-28%) untuk tombol ikon kura-kura pelan Duolingo dengan pitch karakter tetap utuh.
    Dilengkapi sistem caching disk super cepat bebas race condition berbasis MD5 hash.
    """
    raw_text = request.args.get("text", "").strip()
    if not raw_text:
        return jsonify({"status": "error", "message": "Parameter text diperlukan."}), 400

    # Sanitize and normalize text
    clean_text = re.sub(r"<[^>]+>", "", raw_text).strip().strip('"\'')
    if not clean_text:
        return jsonify({"status": "error", "message": "Teks tidak valid."}), 400

    if len(clean_text) > 500:
        clean_text = clean_text[:500]

    char_key = request.args.get("character", "duo").lower().strip()
    char_info = DUO_CHARACTER_VOICES.get(char_key, DUO_CHARACTER_VOICES["duo"])
    voice = char_info["voice"]

    is_slow = request.args.get("slow", "0") in ("1", "true", "True")
    rate = "-28%" if is_slow else char_info["rate"]
    pitch = char_info["pitch"]

    norm_hash_text = re.sub(r"\s+", " ", clean_text.lower())
    hash_key = hashlib.md5(f"{voice}_{rate}_{pitch}_{norm_hash_text}".encode("utf-8")).hexdigest()
    cache_path = DUO_TTS_CACHE_DIR / f"{hash_key}.mp3"

    if not cache_path.exists() or cache_path.stat().st_size == 0:
        tmp_path = DUO_TTS_CACHE_DIR / f"{hash_key}_{os.getpid()}_{threading.get_ident()}_{int(time.time()*1000)}.tmp"
        try:
            async def _synthesize():
                communicate = edge_tts.Communicate(clean_text, voice, rate=rate, pitch=pitch)
                await asyncio.wait_for(communicate.save(str(tmp_path)), timeout=12.0)

            asyncio.run(_synthesize())
            if tmp_path.exists() and tmp_path.stat().st_size > 0:
                os.replace(str(tmp_path), str(cache_path))
            else:
                raise RuntimeError("Empty audio output generated")
        except Exception as e:
            if tmp_path.exists():
                try:
                    tmp_path.unlink()
                except Exception:
                    pass
            logger.error(f"[DuoTTS] Azure synthesis error ({voice}): {e}")
            return jsonify({"status": "error", "message": f"TTS synthesis failed: {str(e)}"}), 500

    response = make_response(send_file(
        str(cache_path),
        mimetype="audio/mpeg",
        as_attachment=False,
        conditional=True
    ))
    response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    response.headers["Accept-Ranges"] = "bytes"
    return response


# ==============================================================================
# 6C. SHEDAP ENGLISH: SRS (HALF-LIFE REGRESSION), ADAPTIVE ENGINE & REAL-TIME LEADERBOARD
# ==============================================================================
DUO_DB_PATH = Path(__file__).resolve().parent / "cache" / "duo_srs.db"

def init_duo_srs_db():
    """Menginisialisasi tabel Spaced Repetition System (SRS) Half-Life Regression."""
    try:
        DUO_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(DUO_DB_PATH))
        cursor = conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_vocab_srs (
                user_id TEXT NOT NULL,
                vocab_id TEXT NOT NULL,
                half_life REAL DEFAULT 24.0,
                consecutive_correct INTEGER DEFAULT 0,
                total_correct INTEGER DEFAULT 0,
                total_wrong INTEGER DEFAULT 0,
                requeue_in INTEGER DEFAULT 0,
                last_reviewed REAL DEFAULT 0,
                next_review REAL DEFAULT 0,
                PRIMARY KEY (user_id, vocab_id)
            );
        """)
        conn.commit()
        conn.close()
        logger.info("[DuoSRS] Database SQLite Spaced Repetition System siap.")
    except Exception as e:
        logger.error(f"[DuoSRS] Gagal inisialisasi database SRS: {e}")

init_duo_srs_db()


def record_srs_review(user_id: str, vocab_id: str, is_correct: bool) -> dict:
    """
    Algoritma Spaced Repetition Duolingo HLR (Half-Life Regression):
    - Jika pengguna salah menjawab 'Apple', kata 'Apple' harus muncul lagi 2 soal kemudian (requeue_in = 2).
    - Jika benar 3 kali berturut-turut, kata tersebut tidak dimunculkan lagi hingga 3 hari ke depan (next_review = now + 3 days).
    """
    vocab_key = vocab_id.strip().lower()
    now = time.time()
    conn = sqlite3.connect(str(DUO_DB_PATH))
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT half_life, consecutive_correct, total_correct, total_wrong, requeue_in FROM user_vocab_srs WHERE user_id = ? AND vocab_id = ?",
            (user_id, vocab_key)
        )
        row = cursor.fetchone()
        if row:
            hl, consec, t_corr, t_wrong, req_in = row
        else:
            hl, consec, t_corr, t_wrong, req_in = 24.0, 0, 0, 0, 0

        if is_correct:
            consec += 1
            t_corr += 1
            req_in = 0
            if consec >= 3:
                # Bebas dari pengulangan selama 3 hari
                next_rev = now + (3 * 86400)
                hl = max(72.0, hl * 2.5)
            else:
                hl = max(4.0, hl * 1.8)
                next_rev = now + (hl * 3600)
        else:
            # Salah jawab: muncul kembali tepat 2 soal berikutnya
            consec = 0
            t_wrong += 1
            hl = max(1.0, hl * 0.5)
            req_in = 2
            next_rev = now

        cursor.execute("""
            INSERT INTO user_vocab_srs (user_id, vocab_id, half_life, consecutive_correct, total_correct, total_wrong, requeue_in, last_reviewed, next_review)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, vocab_id) DO UPDATE SET
                half_life = excluded.half_life,
                consecutive_correct = excluded.consecutive_correct,
                total_correct = excluded.total_correct,
                total_wrong = excluded.total_wrong,
                requeue_in = excluded.requeue_in,
                last_reviewed = excluded.last_reviewed,
                next_review = excluded.next_review
        """, (user_id, vocab_key, hl, consec, t_corr, t_wrong, req_in, now, next_rev))
        conn.commit()

        return {
            "vocab_id": vocab_key,
            "half_life_hours": round(hl, 2),
            "consecutive_correct": consec,
            "total_correct": t_corr,
            "total_wrong": t_wrong,
            "requeue_in": req_in,
            "next_review": next_rev,
            "is_cooling_down_3days": consec >= 3 and next_rev > now
        }
    finally:
        conn.close()


@app.route("/api/duo/srs/record", methods=["POST"])
def duo_srs_record_endpoint():
    """Mencatat evaluasi soal pengguna ke database HLR Spaced Repetition."""
    data = request.get_json(silent=True) or {}
    user_id = str(data.get("user_id", "default_user")).strip()
    vocab_id = str(data.get("vocab_id", "")).strip()
    is_correct = bool(data.get("is_correct", False))

    if not vocab_id:
        return jsonify({"status": "error", "message": "vocab_id diperlukan"}), 400

    result = record_srs_review(user_id, vocab_id, is_correct)
    return jsonify({"status": "ok", "record": result})


@app.route("/api/duo/srs/curate_lesson", methods=["POST"])
def duo_srs_curate_lesson_endpoint():
    """
    Mengkurasi dan mengurutkan soal secara cerdas dengan HLR:
    - Memprioritaskan kata yang mengalami peluruhan memori atau baru saja salah (requeue_in > 0).
    - Mengeliminasi kata yang sudah benar 3x berturut-turut jika masa 3 hari belum lewat.
    """
    data = request.get_json(silent=True) or {}
    user_id = str(data.get("user_id", "default_user")).strip()
    words = data.get("words", [])
    now = time.time()

    if not isinstance(words, list) or not words:
        return jsonify({"status": "ok", "words": []})

    conn = sqlite3.connect(str(DUO_DB_PATH))
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT vocab_id, half_life, consecutive_correct, requeue_in, next_review FROM user_vocab_srs WHERE user_id = ?", (user_id,))
        records = {row[0]: {"hl": row[1], "consec": row[2], "req_in": row[3], "next_rev": row[4]} for row in cursor.fetchall()}
    finally:
        conn.close()

    due_words = []
    ready_words = []
    cooling_words = []

    for w in words:
        w_en = (w.get("en") or "").strip().lower()
        rec = records.get(w_en)
        if rec:
            w_copy = dict(w)
            w_copy["_srs"] = rec
            if rec["req_in"] > 0:
                due_words.insert(0, w_copy) # Highest priority: immediate mistake re-queue
            elif rec["next_rev"] <= now:
                due_words.append(w_copy) # Memory decayed: needs review
            elif rec["consec"] >= 3 and rec["next_rev"] > now:
                cooling_words.append(w_copy) # Mastered 3x: cooldown 3 days
            else:
                ready_words.append(w_copy)
        else:
            ready_words.append(w)

    # Susun antrean soal: Prioritaskan due_words, lalu kata baru / ready
    # Hanya sertakan cooling_words jika materi kurang
    curated = due_words + ready_words
    if len(curated) < 5 and cooling_words:
        curated.extend(cooling_words[:5 - len(curated)])

    return jsonify({
        "status": "ok",
        "total": len(curated),
        "due_count": len(due_words),
        "cooling_count": len(cooling_words),
        "words": curated
    })


# ------------------------------------------------------------------------------
# ADAPTIVE DIFFICULTY ENGINE ENDPOINT
# ------------------------------------------------------------------------------
@app.route("/api/duo/adaptive/format", methods=["POST"])
def duo_adaptive_format_endpoint():
    """
    Adaptive Difficulty Engine:
    - Jika combo > 5: Naikkan kesulitan ke mode mengetik manual murni (tanpa word bank/blok kata).
    - Jika nyawa <= 1 atau baru salah: Turunkan kesulitan ke mode Pilihan Ganda bergambar untuk menjaga moral.
    """
    data = request.get_json(silent=True) or {}
    combo = int(data.get("combo", 0))
    hearts = int(data.get("hearts", 5))
    just_wrong = bool(data.get("just_wrong", False))

    if combo > 5:
        mode = "typing_recall"
        difficulty = "hard"
        badge = "🔥 MODE TANTANGAN KETIK MANUAL (COMBO > 5)"
        require_keyboard = True
        hide_word_bank = True
        is_visual = False
    elif hearts <= 1 or just_wrong:
        mode = "visual_choice"
        difficulty = "easy"
        badge = "🛡️ MODE BANTUAN MORAL: PILIHAN BERGAMBAR"
        require_keyboard = False
        hide_word_bank = False
        is_visual = True
    else:
        mode = "standard"
        difficulty = "normal"
        badge = "Latihan Standar"
        require_keyboard = False
        hide_word_bank = False
        is_visual = False

    return jsonify({
        "status": "ok",
        "mode": mode,
        "difficulty": difficulty,
        "badge": badge,
        "require_keyboard": require_keyboard,
        "hide_word_bank": hide_word_bank,
        "is_visual": is_visual
    })


# ------------------------------------------------------------------------------
# REAL-TIME LEADERBOARD LIVE SYNC (SERVER-SENT EVENTS & XP BROADCAST)
# ------------------------------------------------------------------------------
LEADERBOARD_PLAYERS = [
    {"name": "Budi Santoso", "xp": 480, "avatar": "🦊", "isUser": False},
    {"name": "Siti Rahma", "xp": 450, "avatar": "🐼", "isUser": False},
    {"name": "Kamu (Juara)", "xp": 390, "avatar": "🦉", "isUser": True},
    {"name": "Rian Pratama", "xp": 365, "avatar": "🐯", "isUser": False},
    {"name": "Dewi Lestari", "xp": 330, "avatar": "🐰", "isUser": False},
    {"name": "Andi Wijaya", "xp": 305, "avatar": "🦁", "isUser": False},
    {"name": "Maya Putri", "xp": 280, "avatar": "🐨", "isUser": False},
    {"name": "Fajar Nugraha", "xp": 260, "avatar": "🐶", "isUser": False},
    {"name": "Rina Nose", "xp": 235, "avatar": "🐱", "isUser": False},
    {"name": "Gilang Ramadhan", "xp": 210, "avatar": "🐵", "isUser": False},
    {"name": "Dimas Anggara", "xp": 185, "avatar": "🐸", "isUser": False},
    {"name": "Tiara Andini", "xp": 170, "avatar": "🦄", "isUser": False},
    {"name": "Reza Rahadian", "xp": 155, "avatar": "🐺", "isUser": False},
    {"name": "Alya Rohali", "xp": 140, "avatar": "🦊", "isUser": False},
    {"name": "Bambang Pamungkas", "xp": 125, "avatar": "🦅", "isUser": False},
    {"name": "Cinta Laura", "xp": 110, "avatar": "🦋", "isUser": False},
    {"name": "Darius Sinathrya", "xp": 95, "avatar": "🐻", "isUser": False},
    {"name": "Eka Gustiwana", "xp": 80, "avatar": "🦉", "isUser": False},
    {"name": "Febby Rastanty", "xp": 70, "avatar": "🦚", "isUser": False},
    {"name": "Gading Marten", "xp": 60, "avatar": "🦁", "isUser": False},
]

_leaderboard_subscribers: List[queue.Queue] = []
_leaderboard_lock = threading.Lock()

def _broadcast_leaderboard_event(event_type: str, payload: dict):
    """Mengirim event real-time ke semua klien Telegram WebApp yang sedang aktif."""
    data_str = f"event: {event_type}\ndata: {json.dumps(payload)}\n\n"
    with _leaderboard_lock:
        dead_subscribers = []
        for q in _leaderboard_subscribers:
            try:
                q.put_nowait(data_str)
            except Exception:
                dead_subscribers.append(q)
        for dead in dead_subscribers:
            if dead in _leaderboard_subscribers:
                _leaderboard_subscribers.remove(dead)

def _duo_leaderboard_simulator():
    """
    Simulator rival liga real-time Duolingo:
    Secara berkala mensimulasikan pemain rival menyelesaikan soal dan meraih XP secara live,
    mendorong insting kompetitif pengguna saat menatap layar leaderboard.
    """
    time.sleep(3)
    rival_names = [p["name"] for p in LEADERBOARD_PLAYERS if not p.get("isUser")]
    while True:
        try:
            time.sleep(random.uniform(7.0, 14.0))
            if not _leaderboard_subscribers:
                continue

            with _leaderboard_lock:
                chosen_name = random.choice(rival_names)
                added_xp = random.choice([10, 15, 20, 25, 30])
                for p in LEADERBOARD_PLAYERS:
                    if p["name"] == chosen_name:
                        p["xp"] += added_xp
                        updated_player = dict(p)
                        updated_player["added_xp"] = added_xp
                        break
                else:
                    continue

                LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
                current_snapshot = [dict(p) for p in LEADERBOARD_PLAYERS]

            _broadcast_leaderboard_event("rival_update", {
                "rival": updated_player,
                "players": current_snapshot
            })
        except Exception as e:
            logger.debug(f"[LeaderboardSimulator] Loop error: {e}")
            time.sleep(5)

threading.Thread(target=_duo_leaderboard_simulator, daemon=True).start()


@app.route("/api/duo/leaderboard/stream", methods=["GET"])
def duo_leaderboard_stream():
    """Server-Sent Events (SSE) streaming untuk pembaruan papan peringkat liga real-time."""
    user_xp = request.args.get("xp", None)
    if user_xp is not None:
        try:
            uxp = int(user_xp)
            with _leaderboard_lock:
                for p in LEADERBOARD_PLAYERS:
                    if p.get("isUser"):
                        p["xp"] = uxp
                LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
        except Exception:
            pass

    client_queue = queue.Queue(maxsize=50)
    with _leaderboard_lock:
        _leaderboard_subscribers.append(client_queue)
        initial_players = [dict(p) for p in LEADERBOARD_PLAYERS]

    # Kirim initial snapshot langsung saat client baru terkoneksi
    init_event = f"event: initial_state\ndata: {json.dumps({'players': initial_players})}\n\n"
    client_queue.put_nowait(init_event)

    def event_generator():
        try:
            while True:
                try:
                    data = client_queue.get(timeout=25.0)
                    yield data
                except queue.Empty:
                    # Keep-alive heartbeat comment untuk mencegah timeout proxy
                    yield ": ping\n\n"
        except GeneratorExit:
            with _leaderboard_lock:
                if client_queue in _leaderboard_subscribers:
                    _leaderboard_subscribers.remove(client_queue)

    response = Response(event_generator(), mimetype="text/event-stream")
    response.headers["Cache-Control"] = "no-cache, no-transform"
    response.headers["X-Accel-Buffering"] = "no"
    response.headers["Connection"] = "keep-alive"
    return response


@app.route("/api/duo/leaderboard/xp", methods=["POST"])
def duo_leaderboard_xp_endpoint():
    """Menerima penambahan XP pengguna saat menyelesaikan pelajaran dan menyiarkan ke rival."""
    data = request.get_json(silent=True) or {}
    try:
        xp_added = int(float(data.get("xp_added", 15)))
    except (TypeError, ValueError):
        xp_added = 15

    total_xp = data.get("total_xp", None)
    if total_xp is not None:
        try:
            total_xp = int(float(total_xp))
        except (TypeError, ValueError):
            total_xp = None

    with _leaderboard_lock:
        for p in LEADERBOARD_PLAYERS:
            if p.get("isUser"):
                if total_xp is not None:
                    p["xp"] = int(total_xp)
                else:
                    p["xp"] += xp_added
                user_player = dict(p)
                user_player["added_xp"] = xp_added
                break
        else:
            user_player = {"name": "Kamu (Juara)", "xp": xp_added, "avatar": "🦉", "isUser": True, "added_xp": xp_added}
            LEADERBOARD_PLAYERS.append(user_player)

        LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
        current_snapshot = [dict(p) for p in LEADERBOARD_PLAYERS]

    _broadcast_leaderboard_event("rival_update", {
        "rival": user_player,
        "players": current_snapshot
    })

    return jsonify({"status": "ok", "user": user_player, "players": current_snapshot})


# ==============================================================================
# 6.5. System Status & Diagnostics API for Interactive Terminal
# ==============================================================================
@app.route("/api/system/status", methods=["GET"])
def api_system_status():
    """Mengembalikan metrik kesehatan server dan modul-modul ShedapBot secara live."""
    import shutil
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
        ]
    })


@app.route("/api/system/clean-cache", methods=["POST"])
def api_system_clean_cache():
    """Membersihkan berkas-berkas sementara converter dan kompresor untuk membebaskan ruang disk."""
    freed_bytes = 0
    deleted_files = 0
    try:
        if CONVERTER_TEMP_DIR.exists():
            for f in CONVERTER_TEMP_DIR.glob("*"):
                if f.is_file():
                    try:
                        sz = f.stat().st_size
                        f.unlink()
                        freed_bytes += sz
                        deleted_files += 1
                    except Exception:
                        pass
        if COMPRESSOR_TEMP_DIR.exists():
            for f in COMPRESSOR_TEMP_DIR.glob("*"):
                if f.is_file():
                    try:
                        sz = f.stat().st_size
                        f.unlink()
                        freed_bytes += sz
                        deleted_files += 1
                    except Exception:
                        pass
        if TRANSCRIBE_TEMP_DIR.exists():
            for f in TRANSCRIBE_TEMP_DIR.glob("*"):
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
        "freed_mb": round(freed_bytes / (1024**2), 2)
    })



# ==============================================================================
# SHEDAP TRANSKRIP: Editorial Audio Studio & Whisper STT REST Endpoints
# ==============================================================================
@app.route("/api/transcribe/job/<job_id>", methods=["GET"])
def api_transcribe_job_status(job_id):
    """Mengecek status dan kemajuan proses transkripsi async (real-time polling tanpa risiko timeout)."""
    job = get_transcribe_job(job_id)
    if not job:
        return jsonify({"status": "error", "error": "Job transkripsi tidak ditemukan atau sudah kedaluwarsa."}), 404
    return jsonify(job)


@app.route("/api/transcribe/upload", methods=["POST"])
def api_transcribe_upload():
    """
    Menerima unggahan berkas audio atau video (MP3, WAV, M4A, MP4, MKV, dll),
    mengekstrak audio menggunakan FFmpeg jika perlu, dan mentranskripsi via faster-whisper.
    Mendukung mode async (polling) untuk berkas durasi panjang guna mencegah timeout proxy 524.
    """
    if "file" not in request.files:
        return jsonify({"status": "error", "error": "Berkas media (file) tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file.filename:
        return jsonify({"status": "error", "error": "Nama berkas kosong."}), 400

    cleanup_transcribe_temp()

    filename = uploaded_file.filename
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        supported_str = ", ".join(sorted(e.replace(".", "").upper() for e in SUPPORTED_EXTENSIONS))
        return jsonify({
            "status": "error",
            "error": f"Format berkas '{ext}' tidak didukung. Format didukung: {supported_str}."
        }), 400

    # Validasi ukuran berkas
    uploaded_file.seek(0, os.SEEK_END)
    file_length = uploaded_file.tell()
    uploaded_file.seek(0)

    if file_length == 0:
        return jsonify({"status": "error", "error": "Berkas yang diunggah kosong (0 bytes)."}), 400
    if file_length > 150 * 1024 * 1024:
        return jsonify({"status": "error", "error": "Ukuran berkas melebihi batas maksimal 150 MB."}), 400

    lang = request.form.get("language", "auto")
    include_tc_raw = request.form.get("timecode", "true").lower()
    include_timecode = include_tc_raw in ["true", "1", "yes"]
    mode = request.form.get("mode", "cepat").lower()
    enhance = request.form.get("enhance", "false").lower() in ["true", "1", "yes"]
    translate = request.form.get("translate", "false").lower() in ["true", "1", "yes"]
    diarize = request.form.get("diarize", "false").lower() in ["true", "1", "yes"]
    is_async = request.form.get("async", "").lower() in ["true", "1", "yes"]

    # Simpan berkas ke direktori temporary
    temp_input_path = TRANSCRIBE_TEMP_DIR / f"upload_{uuid.uuid4().hex[:10]}{ext}"
    try:
        uploaded_file.save(str(temp_input_path))
    except Exception as save_err:
        return jsonify({"status": "error", "error": f"Gagal menyimpan berkas di server: {save_err}"}), 500

    # Mode Asynchronous: Kembalikan job_id seketika, proses di background thread
    if is_async:
        job_id = create_transcribe_job("Menyimpan berkas media...", "Mempersiapkan ekstraksi audio...")
        t = threading.Thread(
            target=run_async_transcribe_upload_job,
            args=(job_id, temp_input_path, filename, lang, include_timecode, mode, enhance, translate, diarize),
            daemon=True,
        )
        t.start()
        return jsonify({
            "status": "processing",
            "job_id": job_id,
            "progress": 5,
            "stage": "Berkas diterima, memulai proses transkripsi...",
        })

    # Mode Synchronous fallback (untuk backward compatibility / scripts)
    extracted_audio_path: Optional[Path] = None
    try:
        # Ekstrak audio ke 16kHz mono MP3 via ffmpeg (dengan filter denoise jika enhance aktif)
        extracted_audio_path = extract_audio_with_ffmpeg(temp_input_path, enhance=enhance)

        # Jalankan transkripsi Whisper
        result = perform_transcription(
            audio_path=extracted_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
        )
        result["media_title"] = Path(filename).stem
        if extracted_audio_path and extracted_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{extracted_audio_path.name}"

        return jsonify(result)

    except ValueError as ve:
        return jsonify({"status": "error", "error": str(ve)}), 400
    except Exception as e:
        logger.error(f"Gagal saat proses /api/transcribe/upload: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500

    finally:
        # Bersihkan input mentah, simpan audio_path agar bisa di-stream pemutar WebApp (dibersihkan berkala)
        if temp_input_path.exists():
            temp_input_path.unlink(missing_ok=True)


@app.route("/api/transcribe/link", methods=["POST"])
def api_transcribe_link():
    """
    Mengunduh audio dari tautan universal (YouTube, TikTok, Instagram Reels, Facebook,
    X/Twitter, SoundCloud, atau direct media) via yt-dlp dan mentranskripsi via faster-whisper.
    Mendukung mode async (polling) untuk durasi panjang guna mencegah timeout proxy 524.
    """
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"status": "error", "error": "URL tautan media wajib diisi."}), 400

    match = re.search(r"https?://[^\s]+", url)
    if match:
        url = match.group(0).rstrip(").,]>\"'")
    elif not (url.startswith("http://") or url.startswith("https://")):
        url = f"https://{url}"

    lang = data.get("language", "auto")
    include_timecode = bool(data.get("timecode", True))
    mode = (data.get("mode") or "cepat").lower()
    enhance = bool(data.get("enhance", False))
    translate = bool(data.get("translate", False))
    diarize = bool(data.get("diarize", False))
    is_async = bool(data.get("async", False)) or request.form.get("async", "").lower() in ["true", "1", "yes"]

    # Mode Asynchronous: Kembalikan job_id seketika, proses di background thread
    if is_async:
        job_id = create_transcribe_job("Mengunduh media...", "Mengambil audio dari tautan...")
        t = threading.Thread(
            target=run_async_transcribe_link_job,
            args=(job_id, url, lang, include_timecode, mode, enhance, translate, diarize),
            daemon=True,
        )
        t.start()
        return jsonify({
            "status": "processing",
            "job_id": job_id,
            "progress": 5,
            "stage": "Tautan diterima, memulai unduhan audio...",
        })

    # Mode Synchronous fallback
    downloaded_audio_path: Optional[Path] = None
    try:
        downloaded_audio_path, metadata = download_audio_from_url(url, enhance=enhance)

        result = perform_transcription(
            audio_path=downloaded_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
        )
        if metadata:
            result["media_title"] = metadata.get("title", "")
            result["media_platform"] = metadata.get("platform", "")

        if downloaded_audio_path and downloaded_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{downloaded_audio_path.name}"

        return jsonify(result)

    except ValueError as ve:
        return jsonify({"status": "error", "error": str(ve)}), 400
    except Exception as e:
        logger.error(f"Gagal saat proses /api/transcribe/link: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500


@app.route("/api/transcribe/audio/<filename>", methods=["GET"])
def api_transcribe_audio(filename):
    """Menyajikan streaming audio hasil transkrip dengan byte-range (HTTP 206) untuk pemutar WebApp."""
    clean_name = os.path.basename(filename)
    target = TRANSCRIBE_TEMP_DIR / clean_name
    if target.exists() and target.is_file():
        return send_from_directory(
            str(TRANSCRIBE_TEMP_DIR),
            clean_name,
            conditional=True,
            mimetype="audio/mpeg"
        )
    return jsonify({"status": "error", "error": "Berkas audio tidak ditemukan."}), 404


@app.route("/api/transcribe/languages", methods=["GET"])
def api_transcribe_languages():
    """Mengembalikan daftar bahasa yang didukung oleh Shedap Transcribe."""
    return jsonify({
        "status": "ok",
        "languages": SUPPORTED_LANGUAGES,
    })


@app.route("/api/transcribe/status", methods=["GET"])
def api_transcribe_status():
    """Mengembalikan status kesiapan engine transkripsi dan konfigurasi ketiga mode."""
    return jsonify({
        "status": "ok",
        "engine": "faster-whisper",
        "device": "cpu",
        "compute_type": "int8",
        "modes": {
            k: {
                "model_name": v["model_name"],
                "model_label": v["model_label"],
                "label": v["label"],
                "badge": v["badge"],
                "description": v["description"],
            }
            for k, v in WHISPER_MODE_CONFIG.items()
        },
    })


@app.route("/api/transcribe/export", methods=["POST"])
def api_transcribe_export():
    """
    Menerima data hasil transkripsi dan menghasilkan berkas ekspor 7 format resmi:
    .txt, .docx, .pdf, .srt, .vtt, .json, .csv.
    Mendukung mode prepare (?prepare=1) untuk unduhan langsung ke penyimpanan lokal
    perangkat pengguna via Telegram WebApp native downloadFile atau browser.
    """
    payload = request.get_json(silent=True) or {}
    fmt = (payload.get("format") or "txt").strip().lower().replace(".", "")
    title = payload.get("media_title") or payload.get("title") or "transkrip"
    safe_title = re.sub(r"[^\w\-.]", "_", title).strip("_")[:40] or "transkrip"
    is_prepare = request.args.get("prepare") == "1"

    try:
        filename = f"{safe_title}_transkrip.{fmt}"

        if fmt == "docx":
            buf = generate_docx_export(payload)
            content_bytes = buf.getvalue()
            mimetype = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        elif fmt == "pdf":
            buf = generate_pdf_export(payload)
            content_bytes = buf.getvalue()
            mimetype = "application/pdf"
        elif fmt == "csv":
            csv_str = generate_csv_export(payload)
            content_bytes = csv_str.encode("utf-8-sig")
            mimetype = "text/csv; charset=utf-8"
        elif fmt == "srt":
            srt_str = generate_srt_export(payload)
            content_bytes = srt_str.encode("utf-8")
            mimetype = "application/x-subrip; charset=utf-8"
        elif fmt == "vtt":
            vtt_str = generate_vtt_export(payload)
            content_bytes = vtt_str.encode("utf-8")
            mimetype = "text/vtt; charset=utf-8"
        elif fmt == "json":
            json_str = generate_json_export(payload)
            content_bytes = json_str.encode("utf-8")
            mimetype = "application/json; charset=utf-8"
        else:  # txt
            txt_str = generate_txt_export(payload, include_header=bool(payload.get("header", False)))
            content_bytes = txt_str.encode("utf-8")
            mimetype = "text/plain; charset=utf-8"

        # Mode Prepare: Simpan berkas ke TRANSCRIBE_TEMP_DIR dan kembalikan URL unduhan absolut
        if is_prepare:
            cleanup_transcribe_temp()
            token = uuid.uuid4().hex[:10]
            saved_filename = f"export_{safe_title}_{token}.{fmt}"
            target_path = TRANSCRIBE_TEMP_DIR / saved_filename
            with open(target_path, "wb") as f_out:
                f_out.write(content_bytes)

            encoded_name = urllib.parse.quote(filename)
            download_url = f"/api/transcribe/download/{saved_filename}?name={encoded_name}"

            return jsonify({
                "status": "success",
                "format": fmt,
                "filename": filename,
                "download_url": download_url,
                "size_bytes": len(content_bytes),
            })

        # Mode Direct Stream / Download Fallback
        buf = io.BytesIO(content_bytes)
        return send_file(
            buf,
            as_attachment=True,
            download_name=filename,
            mimetype=mimetype
        )

    except Exception as e:
        logger.error(f"Gagal saat ekspor transkrip format '{fmt}': {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal menghasilkan format {fmt.upper()}: {str(e)}"}), 500


@app.route("/api/transcribe/download/<filename>", methods=["GET"])
def api_transcribe_download_file(filename):
    """
    Menyajikan berkas hasil ekspor transkripsi (.txt, .docx, .pdf, .srt, .vtt, .json, .csv)
    untuk diunduh langsung ke penyimpanan lokal perangkat pengguna (mendukung Telegram WebApp & browser).
    """
    clean_name = os.path.basename(filename)
    target = TRANSCRIBE_TEMP_DIR / clean_name
    if target.exists() and target.is_file():
        custom_name = request.args.get("name")
        download_name = custom_name.strip() if custom_name else clean_name
        return send_from_directory(
            str(TRANSCRIBE_TEMP_DIR),
            clean_name,
            as_attachment=True,
            download_name=download_name,
            conditional=True
        )
    return jsonify({"status": "error", "error": "Berkas transkrip tidak ditemukan atau sudah kedaluwarsa."}), 404


# ==============================================================================
# SHEDAPBACKGROUND (AI BACKGROUND REMOVER STUDIO) API ROUTES
# ==============================================================================
@app.route("/api/shedapbackground/status", methods=["GET"])
def api_shedapbackground_status():
    """Mengembalikan status engine AI dan model yang tersedia."""
    try:
        models = sdb_get_available_models_status()
        return jsonify({"status": "ok", "models": models})
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error get status: {e}")
        return jsonify({"status": "error", "error": str(e)}), 500


@app.route("/api/shedapbackground/remove", methods=["POST"])
def api_shedapbackground_remove():
    """
    Menerima unggahan gambar (JPG, PNG, WEBP, BMP), melakukan segmentasi objek via ONNX,
    dan mengembalikan URL hasil transparan PNG beresolusi penuh.
    """
    if "file" not in request.files:
        return jsonify({"status": "error", "error": "Berkas gambar (file) tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file.filename:
        return jsonify({"status": "error", "error": "Nama berkas kosong."}), 400

    model_id = request.form.get("model", "u2netp")

    try:
        # Bersihkan temp file lama secara asinkron di background thread
        threading.Thread(target=sdb_cleanup_temp_files, daemon=True).start()

        file_bytes = uploaded_file.read()
        img, detected_fmt = sdb_validate_image_file(file_bytes, uploaded_file.filename)

        # Jalankan AI background removal
        rgba_result, mask_img, duration = sdb_remove_background(img, model_id=model_id)

        # Simpan hasil sementara
        file_id, saved_path = sdb_save_temp_result(rgba_result, prefix="cutout")

        return jsonify({
            "status": "success",
            "file_id": file_id,
            "image_url": f"/api/shedapbackground/result/{file_id}.png",
            "width": rgba_result.width,
            "height": rgba_result.height,
            "duration_seconds": round(duration, 3),
            "model_used": model_id,
        })
    except ValueError as val_err:
        return jsonify({"status": "error", "error": str(val_err)}), 400
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error saat memproses background: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal memproses gambar: {str(e)}"}), 500


@app.route("/api/shedapbackground/result/<filename>", methods=["GET"])
def api_shedapbackground_get_result(filename):
    """
    Menyajikan berkas hasil gambar (PNG/JPG/WEBP) dengan proteksi Path Traversal,
    dukungan download langsung (as_attachment), dan header CORS.
    """
    file_path = sdb_get_temp_file_path(filename)
    if not file_path or not file_path.exists():
        return jsonify({"status": "error", "error": "Berkas hasil tidak ditemukan atau sudah kedaluwarsa."}), 404

    ext = file_path.suffix.lower()
    mime_map = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".bmp": "image/bmp",
    }
    mimetype = mime_map.get(ext, "image/png")
    as_attachment = request.args.get("download", "0") in ("1", "true", "yes")
    custom_name = request.args.get("name")
    download_name = custom_name.strip() if custom_name else file_path.name

    response = send_file(
        str(file_path),
        mimetype=mimetype,
        as_attachment=as_attachment,
        download_name=download_name,
    )
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response


@app.route("/api/shedapbackground/save-download", methods=["POST"])
def api_shedapbackground_save_download():
    """
    Menerima berkas gambar yang telah dikomposisikan oleh canvas klien (PNG, JPG, WEBP),
    menyimpannya ke direktori sementara server, dan menghasilkan URL unduhan langsung
    dengan Content-Disposition: attachment agar tersimpan langsung di penyimpanan lokal perangkat.
    """
    if "file" not in request.files and "image_data" not in request.form:
        return jsonify({"status": "error", "error": "Tidak ada data berkas yang dikirim."}), 400

    filename = request.form.get("filename", "foto_photoroom_nobg.png")
    clean_filename = Path(filename).name
    ext = Path(clean_filename).suffix.lower() or ".png"
    if ext not in [".png", ".jpg", ".jpeg", ".webp"]:
        ext = ".png"

    file_id = f"sdb_dl_{uuid.uuid4().hex[:12]}{ext}"
    SHEDAPBACKGROUND_TEMP_DIR.mkdir(parents=True, exist_ok=True)
    save_path = SHEDAPBACKGROUND_TEMP_DIR / file_id

    try:
        if "file" in request.files:
            uploaded = request.files["file"]
            uploaded.save(str(save_path))
        elif "image_data" in request.form:
            import base64
            data_url = request.form["image_data"]
            if "," in data_url:
                data_url = data_url.split(",", 1)[1]
            data_url += "=" * (-len(data_url) % 4)
            raw_bytes = base64.b64decode(data_url)
            with open(save_path, "wb") as f:
                f.write(raw_bytes)

        host_url = request.host_url.rstrip("/")
        encoded_name = urllib.parse.quote(clean_filename)
        download_url = f"/api/shedapbackground/result/{file_id}?download=1&name={encoded_name}"
        full_url = f"{host_url}{download_url}"

        return jsonify({
            "status": "success",
            "file_id": file_id,
            "filename": clean_filename,
            "download_url": download_url,
            "full_download_url": full_url,
        })
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error save-download: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal menyimpan berkas unduhan: {str(e)}"}), 500


@app.route("/api/shedapbackground/composite", methods=["POST"])
def api_shedapbackground_composite():
    """
    Menghasilkan gambar komposit (warna solid atau gambar latar) sisi server jika diminta.
    """
    file_id = request.form.get("file_id")
    if not file_id:
        return jsonify({"status": "error", "error": "file_id wajib disertakan."}), 400

    file_path = sdb_get_temp_file_path(file_id)
    if not file_path or not file_path.exists():
        return jsonify({"status": "error", "error": "Berkas asal tidak ditemukan."}), 404

    bg_type = request.form.get("bg_type", "transparent")
    bg_color = request.form.get("bg_color", "#FFFFFF")
    output_format = request.form.get("format", "PNG").upper()

    try:
        from PIL import Image
        fg_img = Image.open(str(file_path))

        bg_img = None
        if bg_type == "image" and "bg_image" in request.files:
            bg_bytes = request.files["bg_image"].read()
            bg_img, _ = sdb_validate_image_file(bg_bytes)

        comp_bytes, mime = sdb_create_composite_image(
            fg_img,
            bg_type=bg_type,
            bg_color_hex=bg_color,
            bg_image=bg_img,
            output_format=output_format,
        )

        ext = "jpg" if output_format in ["JPG", "JPEG"] else output_format.lower()
        comp_file_id = f"sdb_comp_{uuid.uuid4().hex[:12]}"
        SHEDAPBACKGROUND_TEMP_DIR.mkdir(parents=True, exist_ok=True)
        comp_path = SHEDAPBACKGROUND_TEMP_DIR / f"{comp_file_id}.{ext}"
        with open(comp_path, "wb") as f:
            f.write(comp_bytes)

        return jsonify({
            "status": "success",
            "file_id": comp_file_id,
            "image_url": f"/api/shedapbackground/result/{comp_file_id}.{ext}",
            "mime_type": mime,
        })
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error composite: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal membuat komposit: {str(e)}"}), 500



# ==============================================================================
# SHEDAP DOMPET: Finance Tracker & Split Bill REST Endpoints
# ==============================================================================
def _resolve_dompet_user_id(data: Optional[dict] = None) -> str:
    uid = (
        request.args.get("user_id")
        or (data.get("user_id") if isinstance(data, dict) else None)
        or request.headers.get("X-User-Id")
    )
    if uid is not None and str(uid).strip():
        return str(uid).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid is not None:
        return str(active_cid)
    return "default"


def _dompet_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/dompet/categories", methods=["GET"])
def api_dompet_categories():
    """Mengembalikan daftar kategori pengeluaran dan pemasukan ShedapDompet."""
    return _dompet_json({
        "status": "ok",
        "expense": DOMPET_EXPENSE_CATEGORIES,
        "income": DOMPET_INCOME_CATEGORIES,
    })


@app.route("/api/dompet/summary", methods=["GET"])
def api_dompet_summary():
    """Mengembalikan ringkasan keuangan bulanan, budget, dan breakdown kategori."""
    try:
        uid = _resolve_dompet_user_id()
        month = request.args.get("month")
        summary = dompet_get_monthly_summary(uid, month=month)
        return _dompet_json({"status": "ok", "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error summary: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/transactions", methods=["GET"])
def api_dompet_list_transactions():
    """Mengambil daftar transaksi ShedapDompet sesuai filter."""
    try:
        uid = _resolve_dompet_user_id()
        month = request.args.get("month")
        tx_type = request.args.get("type")
        category = request.args.get("category")
        q = request.args.get("q")
        txs = dompet_list_transactions(uid, month=month, tx_type=tx_type, category=category, q=q)
        return _dompet_json({"status": "ok", "transactions": txs})
    except Exception as e:
        logger.error(f"[DOMPET] Error list transactions: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/transactions", methods=["POST"])
def api_dompet_create_transaction():
    """Menambahkan transaksi baru ShedapDompet."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_dompet_user_id(data)
    tx_type = data.get("type", "expense")
    amount = data.get("amount")
    category = data.get("category")
    note = data.get("note", "")
    tx_date = data.get("tx_date")

    if tx_type not in ("expense", "income"):
        return _dompet_json({"status": "error", "error": "Tipe transaksi tidak valid."}, 400)
    try:
        amt_int = int(amount)
    except (TypeError, ValueError):
        return _dompet_json({"status": "error", "error": "Nominal transaksi harus berupa angka."}, 400)
    if amt_int <= 0:
        return _dompet_json({"status": "error", "error": "Nominal harus lebih besar dari 0."}, 400)

    try:
        tx = dompet_add_transaction(
            user_id=uid,
            tx_type=tx_type,
            amount=amt_int,
            category=category,
            note=note,
            tx_date=tx_date,
        )
        tx_month = (tx.get("tx_date") or "")[:7] or None
        summary = dompet_get_monthly_summary(uid, month=tx_month)
        return _dompet_json({"status": "ok", "transaction": tx, "summary": summary}, 201)
    except Exception as e:
        logger.error(f"[DOMPET] Error create transaction: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/transactions/<int:tx_id>", methods=["PUT"])
def api_dompet_update_transaction(tx_id):
    """Memperbarui transaksi ShedapDompet berdasarkan ID."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_dompet_user_id(data)

    amount_val = None
    if "amount" in data and data["amount"] is not None:
        try:
            amount_val = int(data["amount"])
            if amount_val <= 0:
                return _dompet_json({"status": "error", "error": "Nominal harus lebih besar dari 0."}, 400)
        except (TypeError, ValueError):
            return _dompet_json({"status": "error", "error": "Nominal tidak valid."}, 400)

    try:
        updated = dompet_update_transaction(
            user_id=uid,
            tx_id=tx_id,
            tx_type=data.get("type"),
            amount=amount_val,
            category=data.get("category"),
            note=data.get("note"),
            tx_date=data.get("tx_date"),
        )
        if not updated:
            return _dompet_json({"status": "error", "error": "Transaksi tidak ditemukan."}, 404)
        tx_month = (updated.get("tx_date") or "")[:7] or None
        summary = dompet_get_monthly_summary(uid, month=tx_month)
        return _dompet_json({"status": "ok", "transaction": updated, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error update transaction: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/transactions/<int:tx_id>", methods=["DELETE"])
def api_dompet_delete_transaction(tx_id):
    """Menghapus transaksi ShedapDompet berdasarkan ID."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_dompet_user_id(data)
    month = request.args.get("month") or data.get("month")
    try:
        ok = dompet_delete_transaction(uid, tx_id)
        if not ok:
            return _dompet_json({"status": "error", "error": "Transaksi tidak ditemukan."}, 404)
        summary = dompet_get_monthly_summary(uid, month=month)
        return _dompet_json({"status": "ok", "deleted_id": tx_id, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error delete transaction: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/budget", methods=["POST"])
def api_dompet_set_budget():
    """Menyimpan batas budget bulanan ShedapDompet."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_dompet_user_id(data)
    month = data.get("month")
    try:
        limit_val = int(data.get("monthly_limit", 0))
    except (TypeError, ValueError):
        return _dompet_json({"status": "error", "error": "Batas budget harus berupa angka."}, 400)
    if limit_val < 0:
        return _dompet_json({"status": "error", "error": "Batas budget tidak boleh negatif."}, 400)

    try:
        result = dompet_set_budget(uid, limit_val, month=month)
        summary = dompet_get_monthly_summary(uid, month=result.get("month") or month)
        return _dompet_json({"status": "ok", "budget": result, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error set budget: {e}", exc_info=True)
        return _dompet_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/dompet/export", methods=["GET"])
def api_dompet_export_csv():
    """Mengunduh laporan transaksi ShedapDompet dalam format CSV."""
    try:
        uid = _resolve_dompet_user_id()
        month = request.args.get("month")
        filename, csv_bytes = dompet_generate_csv_export(uid, month=month)
        return send_file(
            io.BytesIO(csv_bytes),
            as_attachment=True,
            download_name=filename,
            mimetype="text/csv; charset=utf-8",
        )
    except Exception as e:
        logger.error(f"[DOMPET] Error export CSV: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500


@app.route("/api/dompet/export-telegram", methods=["POST"])
def api_dompet_export_telegram():
    """Mengirimkan laporan CSV transaksi ShedapDompet langsung ke chat Telegram pengguna."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_dompet_user_id(data)
    month = data.get("month")

    chat_id = None
    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return jsonify({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }), 400

    try:
        from config import BOT_TOKEN
        filename, csv_bytes = dompet_generate_csv_export(uid, month=month)
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={
                "chat_id": chat_id,
                "caption": f"📊 <b>Laporan ShedapDompet</b> ({month or 'Semua'})\n<i>Diekspor otomatis dari Mini App</i>",
                "parse_mode": "HTML",
            },
            files={"document": (filename, csv_bytes, "text/csv")},
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return jsonify({"status": "ok", "filename": filename})
        return jsonify({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}), 500
    except Exception as e:
        logger.error(f"[DOMPET] Error export-telegram: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500


# ==============================================================================
# SHEDAP QR: QR Studio & Scanner REST Endpoints
# ==============================================================================
def _resolve_qr_user_id(data: Optional[dict] = None) -> str:
    uid = (
        request.args.get("user_id")
        or (data.get("user_id") if isinstance(data, dict) else None)
        or request.headers.get("X-User-Id")
    )
    if uid is not None and str(uid).strip():
        return str(uid).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid is not None:
        return str(active_cid)
    return "default"


def _qr_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/qr/matrix", methods=["POST"])
def api_qr_matrix():
    """Menghasilkan matrix boolean QR code (fallback jika CDN client belum termuat)."""
    data = request.get_json(silent=True) or {}
    payload = str(data.get("payload") or "").strip()
    ecc = str(data.get("ecc") or "M").strip().upper()
    if not payload:
        return _qr_json({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)
    if len(payload.encode("utf-8")) > 2953:
        return _qr_json({"status": "error", "error": "Konten QR melebihi batas maksimal 2953 byte."}, 400)

    try:
        res = qr_generate_matrix(payload, ecc=ecc)
        return _qr_json({"status": "ok", **res})
    except ValueError as ve:
        return _qr_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error matrix: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/render", methods=["POST"])
def api_qr_render():
    """Merender QR Code PNG resolusi tinggi beserta gaya modul dan bingkai."""
    data = request.get_json(silent=True) or {}
    payload = str(data.get("payload") or "").strip()
    if not payload:
        return _qr_json({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)

    fg_color = data.get("fg_color") or data.get("fgColor") or "#0F172A"
    bg_color = data.get("bg_color") or data.get("bgColor") or "#FFFFFF"
    dot_style = data.get("dot_style") or data.get("dotStyle") or "rounded"
    eye_style = data.get("eye_style") or data.get("eyeStyle") or "rounded"
    ecc = data.get("ecc") or "M"
    frame_style = data.get("frame_style") or data.get("frameStyle") or "none"
    frame_text = data.get("frame_text") or data.get("frameText") or "SCAN ME"
    size_px = data.get("size_px") or data.get("sizePx") or 960

    try:
        png_bytes = qr_render_png(
            payload=payload,
            fg_color=str(fg_color),
            bg_color=str(bg_color),
            dot_style=str(dot_style),
            eye_style=str(eye_style),
            ecc=str(ecc),
            frame_style=str(frame_style),
            frame_text=str(frame_text),
            size_px=int(size_px),
        )
        resp = make_response(
            send_file(
                io.BytesIO(png_bytes),
                as_attachment=False,
                download_name="shedapqr.png",
                mimetype="image/png",
            )
        )
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp
    except ValueError as ve:
        return _qr_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error render PNG: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/items", methods=["GET"])
def api_qr_list_items():
    """Mengambil riwayat QR yang dibuat atau dipindai pengguna."""
    try:
        uid = _resolve_qr_user_id()
        mode = request.args.get("mode")
        search = request.args.get("search")
        pinned_only = request.args.get("pinned") in ("1", "true", "yes")
        limit = int(request.args.get("limit") or 100)
        items = qr_list_items(uid, mode=mode, search=search, pinned_only=pinned_only, limit=limit)
        stats = qr_get_stats(uid)
        return _qr_json({"status": "ok", "items": items, "stats": stats})
    except Exception as e:
        logger.error(f"[QR] Error list items: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/items", methods=["POST"])
def api_qr_create_item():
    """Menyimpan item QR baru ke riwayat SQLite."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_qr_user_id(data)
    payload = str(data.get("payload") or "").strip()
    mode = str(data.get("mode") or "created").strip()
    qr_type = data.get("qr_type")
    title = data.get("title")
    style = data.get("style") if isinstance(data.get("style"), dict) else {}
    is_pinned = bool(data.get("is_pinned", False))

    if not payload:
        return _qr_json({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)

    try:
        item = qr_create_item(
            user_id=uid,
            payload=payload,
            mode=mode,
            qr_type=qr_type,
            title=title,
            style=style,
            is_pinned=is_pinned,
        )
        stats = qr_get_stats(uid)
        return _qr_json({"status": "ok", "item": item, "stats": stats}, 201)
    except ValueError as ve:
        return _qr_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error create item: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/items/<int:item_id>", methods=["PUT"])
def api_qr_update_item(item_id: int):
    """Memperbarui judul, pin, konten, atau gaya item QR."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_qr_user_id(data)
    try:
        updated = qr_update_item(
            user_id=uid,
            item_id=item_id,
            title=data.get("title"),
            is_pinned=data.get("is_pinned") if "is_pinned" in data else None,
            payload=data.get("payload"),
            qr_type=data.get("qr_type"),
            style=data.get("style") if isinstance(data.get("style"), dict) else None,
        )
        if not updated:
            return _qr_json({"status": "error", "error": "Item QR tidak ditemukan."}, 404)
        stats = qr_get_stats(uid)
        return _qr_json({"status": "ok", "item": updated, "stats": stats})
    except ValueError as ve:
        return _qr_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error update item: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/items/<int:item_id>", methods=["DELETE"])
def api_qr_delete_item(item_id: int):
    """Menghapus item QR dari riwayat pengguna."""
    uid = _resolve_qr_user_id()
    try:
        deleted = qr_delete_item(uid, item_id)
        if not deleted:
            return _qr_json({"status": "error", "error": "Item QR tidak ditemukan."}, 404)
        stats = qr_get_stats(uid)
        return _qr_json({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[QR] Error delete item: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/qr/send-telegram", methods=["POST"])
def api_qr_send_telegram():
    """Mengirim hasil QR Code (PNG identik dari Studio atau hasil render server) ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_qr_user_id(data)
    payload = str(data.get("payload") or "").strip()
    title = str(data.get("title") or "").strip()
    image_b64 = data.get("image_base64")
    as_document = bool(data.get("as_document", False))
    style = data.get("style") if isinstance(data.get("style"), dict) else {}

    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _qr_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    png_bytes = None
    if isinstance(image_b64, str) and image_b64.strip():
        raw_b64 = image_b64.strip()
        if "," in raw_b64 and raw_b64.startswith("data:"):
            raw_b64 = raw_b64.split(",", 1)[1]
        try:
            decoded = base64.b64decode(raw_b64, validate=True)
        except Exception:
            return _qr_json({"status": "error", "error": "Format gambar base64 tidak valid."}, 400)
        if len(decoded) > 5 * 1024 * 1024:
            return _qr_json({"status": "error", "error": "Ukuran gambar melebihi batas maksimal 5MB."}, 400)
        png_bytes = decoded
    elif payload:
        try:
            png_bytes = qr_render_png(
                payload=payload,
                fg_color=str(style.get("fgColor") or "#0F172A"),
                bg_color=str(style.get("bgColor") or "#FFFFFF"),
                dot_style=str(style.get("dotStyle") or "rounded"),
                eye_style=str(style.get("eyeStyle") or "rounded"),
                ecc=str(style.get("ecc") or "M"),
                frame_style=str(style.get("frameStyle") or "none"),
                frame_text=str(style.get("frameText") or "SCAN ME"),
                size_px=960,
            )
        except ValueError as ve:
            return _qr_json({"status": "error", "error": str(ve)}, 400)
    else:
        return _qr_json({"status": "error", "error": "Konten atau gambar QR harus disertakan."}, 400)

    try:
        from config import BOT_TOKEN
        parsed_meta = qr_parse_payload(payload) if payload else {"type_label": "QR Studio", "suggested_title": "ShedapQR"}
        safe_title = html_lib.escape(title or parsed_meta["suggested_title"])
        safe_type = html_lib.escape(parsed_meta["type_label"])
        snippet = payload[:180] + ("..." if len(payload) > 180 else "")
        safe_payload = html_lib.escape(snippet) if snippet else "-"

        caption = (
            f"🔳 <b>{safe_title}</b>\n"
            f"🏷️ <i>{safe_type}</i>\n"
            f"<code>{safe_payload}</code>\n\n"
            f"<i>Dibuat dengan ShedapQR Studio</i>"
        )

        safe_slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", (title or "shedapqr")).strip("_")[:40] or "shedapqr"
        filename = f"{safe_slug}.png"
        endpoint = "sendDocument" if as_document else "sendPhoto"
        field_name = "document" if as_document else "photo"
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/{endpoint}"

        resp = requests.post(
            url,
            data={
                "chat_id": chat_id,
                "caption": caption,
                "parse_mode": "HTML",
            },
            files={field_name: (filename, png_bytes, "image/png")},
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _qr_json({"status": "ok", "filename": filename})
        return _qr_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[QR] Error send-telegram: {e}", exc_info=True)
        return _qr_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# SHEDAP INVOICE: Invoice, Nota & Kwitansi REST Endpoints
# ==============================================================================
def _resolve_inv_user_id(data: Optional[dict] = None) -> str:
    uid = (
        request.args.get("user_id")
        or (data.get("user_id") if isinstance(data, dict) else None)
        or request.headers.get("X-User-Id")
    )
    if uid is not None and str(uid).strip():
        return str(uid).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid is not None:
        return str(active_cid)
    return "default"


def _inv_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/invoice/profile", methods=["GET"])
def api_invoice_get_profile():
    """Mengambil profil bisnis ShedapInvoice pengguna."""
    try:
        uid = _resolve_inv_user_id()
        profile = inv_get_profile(uid)
        return _inv_json({"status": "ok", "profile": profile})
    except Exception as e:
        logger.error(f"[INVOICE] Error get profile: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/profile", methods=["PUT"])
def api_invoice_save_profile():
    """Menyimpan profil bisnis, logo, dan tanda tangan default ShedapInvoice."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    try:
        profile = inv_save_profile(uid, data)
        return _inv_json({"status": "ok", "profile": profile})
    except Exception as e:
        logger.error(f"[INVOICE] Error save profile: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/next-number", methods=["GET"])
def api_invoice_next_number():
    """Menghasilkan nomor dokumen otomatis berikutnya sesuai tipe dokumen."""
    try:
        uid = _resolve_inv_user_id()
        doc_type = str(request.args.get("doc_type") or "invoice").strip().lower()
        doc_num = inv_next_doc_number(uid, doc_type=doc_type)
        return _inv_json({"status": "ok", "doc_number": doc_num})
    except Exception as e:
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/items", methods=["GET"])
def api_invoice_list_items():
    """Mengambil daftar invoice/nota/kwitansi, ringkasan kas, dan profil bisnis."""
    try:
        uid = _resolve_inv_user_id()
        status = request.args.get("status")
        doc_type = request.args.get("doc_type")
        search = request.args.get("search")
        limit = int(request.args.get("limit") or 120)
        items = inv_list_invoices(uid, status=status, doc_type=doc_type, search=search, limit=limit)
        summary = inv_get_summary(uid)
        profile = inv_get_profile(uid)
        return _inv_json({"status": "ok", "items": items, "summary": summary, "profile": profile})
    except Exception as e:
        logger.error(f"[INVOICE] Error list items: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/items", methods=["POST"])
def api_invoice_create_item():
    """Membuat dokumen invoice/nota/kwitansi baru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    try:
        item = inv_create_invoice(uid, data)
        summary = inv_get_summary(uid)
        return _inv_json({"status": "ok", "item": item, "summary": summary}, 201)
    except ValueError as ve:
        return _inv_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[INVOICE] Error create item: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/items/<int:item_id>", methods=["PUT"])
def api_invoice_update_item(item_id: int):
    """Memperbarui dokumen invoice/nota/kwitansi."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    try:
        updated = inv_update_invoice(uid, item_id, data)
        if not updated:
            return _inv_json({"status": "error", "error": "Dokumen tidak ditemukan."}, 404)
        summary = inv_get_summary(uid)
        return _inv_json({"status": "ok", "item": updated, "summary": summary})
    except ValueError as ve:
        return _inv_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[INVOICE] Error update item: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/items/<int:item_id>", methods=["DELETE"])
def api_invoice_delete_item(item_id: int):
    """Menghapus dokumen invoice/nota/kwitansi."""
    uid = _resolve_inv_user_id()
    try:
        deleted = inv_delete_invoice(uid, item_id)
        if not deleted:
            return _inv_json({"status": "error", "error": "Dokumen tidak ditemukan."}, 404)
        summary = inv_get_summary(uid)
        return _inv_json({"status": "ok", "deleted_id": item_id, "summary": summary})
    except Exception as e:
        logger.error(f"[INVOICE] Error delete item: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/invoice/items/<int:item_id>/pdf", methods=["GET"])
def api_invoice_download_pdf(item_id: int):
    """Mengunduh PDF A4 dokumen tersimpan."""
    uid = _resolve_inv_user_id()
    item = inv_get_invoice(uid, item_id)
    if not item:
        return _inv_json({"status": "error", "error": "Dokumen tidak ditemukan."}, 404)
    profile = inv_get_profile(uid)
    pdf_bytes = inv_render_pdf(item, profile)
    safe_no = re.sub(r"[^a-zA-Z0-9_-]+", "_", item.get("doc_number") or "invoice")
    resp = make_response(
        send_file(
            io.BytesIO(pdf_bytes),
            as_attachment=True,
            download_name=f"{safe_no}.pdf",
            mimetype="application/pdf",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


@app.route("/api/invoice/items/<int:item_id>/png", methods=["GET"])
def api_invoice_download_png(item_id: int):
    """Mengunduh PNG HD dokumen tersimpan."""
    uid = _resolve_inv_user_id()
    item = inv_get_invoice(uid, item_id)
    if not item:
        return _inv_json({"status": "error", "error": "Dokumen tidak ditemukan."}, 404)
    profile = inv_get_profile(uid)
    png_bytes = inv_render_png(item, profile)
    safe_no = re.sub(r"[^a-zA-Z0-9_-]+", "_", item.get("doc_number") or "invoice")
    resp = make_response(
        send_file(
            io.BytesIO(png_bytes),
            as_attachment=True,
            download_name=f"{safe_no}.png",
            mimetype="image/png",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


@app.route("/api/invoice/preview-pdf", methods=["POST"])
def api_invoice_preview_pdf():
    """Merender PDF A4 langsung dari draft form tanpa harus menyimpan ke DB."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    profile = inv_get_profile(uid)
    draft = inv_build_draft_payload(data, profile)
    if not draft["items"]:
        return _inv_json({"status": "error", "error": "Tambahkan minimal 1 item untuk mengunduh PDF."}, 400)
    pdf_bytes = inv_render_pdf(draft, profile)
    safe_no = re.sub(r"[^a-zA-Z0-9_-]+", "_", draft.get("doc_number") or "invoice")
    resp = make_response(
        send_file(
            io.BytesIO(pdf_bytes),
            as_attachment=True,
            download_name=f"{safe_no}.pdf",
            mimetype="application/pdf",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


@app.route("/api/invoice/preview-png", methods=["POST"])
def api_invoice_preview_png():
    """Merender PNG HD langsung dari draft form tanpa harus menyimpan ke DB."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    profile = inv_get_profile(uid)
    draft = inv_build_draft_payload(data, profile)
    if not draft["items"]:
        return _inv_json({"status": "error", "error": "Tambahkan minimal 1 item untuk mengunduh PNG."}, 400)
    png_bytes = inv_render_png(draft, profile)
    safe_no = re.sub(r"[^a-zA-Z0-9_-]+", "_", draft.get("doc_number") or "invoice")
    resp = make_response(
        send_file(
            io.BytesIO(png_bytes),
            as_attachment=True,
            download_name=f"{safe_no}.png",
            mimetype="image/png",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


@app.route("/api/invoice/send-telegram", methods=["POST"])
def api_invoice_send_telegram():
    """Mengirim dokumen Invoice/Kwitansi/Nota (PDF atau PNG) langsung ke chat Telegram pengguna."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_inv_user_id(data)
    fmt = str(data.get("format") or "pdf").strip().lower()
    if fmt not in ("pdf", "png"):
        fmt = "pdf"

    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _inv_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    profile = inv_get_profile(uid)
    item_id = data.get("item_id")
    if item_id is not None:
        doc = inv_get_invoice(uid, int(item_id))
        if not doc:
            return _inv_json({"status": "error", "error": "Dokumen tidak ditemukan."}, 404)
    else:
        draft_in = data.get("invoice") if isinstance(data.get("invoice"), dict) else data
        doc = inv_build_draft_payload(draft_in, profile)
        if not doc["items"]:
            return _inv_json({"status": "error", "error": "Minimal harus ada 1 baris item untuk dikirim."}, 400)

    try:
        from config import BOT_TOKEN
        safe_no = re.sub(r"[^a-zA-Z0-9_-]+", "_", doc.get("doc_number") or "invoice")
        doc_title = html_lib.escape(str(doc.get("doc_number") or "Dokumen"))
        client_safe = html_lib.escape(str(doc.get("client_name") or "-"))
        total_safe = html_lib.escape(inv_format_rupiah(int(doc.get("grand_total") or 0)))

        caption = (
            f"🧾 <b>{doc_title}</b>\n"
            f"👤 <b>Klien:</b> {client_safe}\n"
            f"💰 <b>Total:</b> <code>{total_safe}</code>\n\n"
            f"<i>Dibuat dengan ShedapInvoice</i>"
        )

        if fmt == "png":
            file_bytes = inv_render_png(doc, profile)
            filename = f"{safe_no}.png"
            url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendPhoto"
            files = {"photo": (filename, file_bytes, "image/png")}
        else:
            file_bytes = inv_render_pdf(doc, profile)
            filename = f"{safe_no}.pdf"
            url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
            files = {"document": (filename, file_bytes, "application/pdf")}

        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files=files,
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _inv_json({"status": "ok", "filename": filename, "format": fmt})
        return _inv_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[INVOICE] Error send-telegram: {e}", exc_info=True)
        return _inv_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# SHEDAP CV: ATS CV & Cover Letter REST Endpoints
# ==============================================================================
def _resolve_cv_user_id(data: Optional[dict] = None) -> str:
    uid = (
        request.args.get("user_id")
        or (data.get("user_id") if isinstance(data, dict) else None)
        or request.headers.get("X-User-Id")
    )
    if uid is not None and str(uid).strip():
        return str(uid).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid is not None:
        return str(active_cid)
    return "default"


def _cv_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/cv/items", methods=["GET"])
def api_cv_list_items():
    """Mengambil daftar CV ATS tersimpan dan statistik pengguna."""
    try:
        uid = _resolve_cv_user_id()
        search = request.args.get("search")
        limit = int(request.args.get("limit") or 80)
        items = cv_list_cvs(uid, search=search, limit=limit)
        stats = cv_get_stats(uid)
        return _cv_json({"status": "ok", "items": items, "stats": stats})
    except Exception as e:
        logger.error(f"[CV] Error list items: {e}", exc_info=True)
        return _cv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/cv/items", methods=["POST"])
def api_cv_create_item():
    """Menyimpan profil CV ATS baru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_cv_user_id(data)
    try:
        item = cv_create_cv(uid, data)
        stats = cv_get_stats(uid)
        return _cv_json({"status": "ok", "item": item, "stats": stats}, 201)
    except ValueError as ve:
        return _cv_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[CV] Error create item: {e}", exc_info=True)
        return _cv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/cv/items/<int:item_id>", methods=["PUT"])
def api_cv_update_item(item_id: int):
    """Memperbarui profil CV ATS tersimpan."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_cv_user_id(data)
    try:
        updated = cv_update_cv(uid, item_id, data)
        if not updated:
            return _cv_json({"status": "error", "error": "Data CV tidak ditemukan."}, 404)
        stats = cv_get_stats(uid)
        return _cv_json({"status": "ok", "item": updated, "stats": stats})
    except ValueError as ve:
        return _cv_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[CV] Error update item: {e}", exc_info=True)
        return _cv_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/cv/items/<int:item_id>", methods=["DELETE"])
def api_cv_delete_item(item_id: int):
    """Menghapus CV dari arsip pengguna."""
    uid = _resolve_cv_user_id()
    try:
        deleted = cv_delete_cv(uid, item_id)
        if not deleted:
            return _cv_json({"status": "error", "error": "Data CV tidak ditemukan."}, 404)
        stats = cv_get_stats(uid)
        return _cv_json({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[CV] Error delete item: {e}", exc_info=True)
        return _cv_json({"status": "error", "error": str(e)}, 500)


def _cv_send_doc_response(raw_bytes: bytes, filename: str, mimetype: str):
    resp = make_response(
        send_file(
            io.BytesIO(raw_bytes),
            as_attachment=True,
            download_name=filename,
            mimetype=mimetype,
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


@app.route("/api/cv/items/<int:item_id>/pdf", methods=["GET"])
def api_cv_download_pdf(item_id: int):
    """Mengunduh PDF ATS-Friendly dari CV tersimpan."""
    uid = _resolve_cv_user_id()
    item = cv_get_cv(uid, item_id)
    if not item:
        return _cv_json({"status": "error", "error": "Data CV tidak ditemukan."}, 404)
    pdf_bytes = cv_render_pdf(item)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", item.get("full_name") or "CV_ATS")[:40] or "CV_ATS"
    return _cv_send_doc_response(pdf_bytes, f"CV_{slug}.pdf", "application/pdf")


@app.route("/api/cv/items/<int:item_id>/docx", methods=["GET"])
def api_cv_download_docx(item_id: int):
    """Mengunduh Word DOCX ATS-Friendly dari CV tersimpan."""
    uid = _resolve_cv_user_id()
    item = cv_get_cv(uid, item_id)
    if not item:
        return _cv_json({"status": "error", "error": "Data CV tidak ditemukan."}, 404)
    docx_bytes = cv_render_docx(item)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", item.get("full_name") or "CV_ATS")[:40] or "CV_ATS"
    return _cv_send_doc_response(
        docx_bytes,
        f"CV_{slug}.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@app.route("/api/cv/preview-pdf", methods=["POST"])
def api_cv_preview_pdf():
    """Merender PDF CV ATS langsung dari draft editor."""
    data = request.get_json(silent=True) or {}
    if not str(data.get("full_name") or "").strip():
        return _cv_json({"status": "error", "error": "Isi nama lengkap Anda terlebih dahulu."}, 400)
    pdf_bytes = cv_render_pdf(data)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", data.get("full_name") or "CV_ATS")[:40] or "CV_ATS"
    return _cv_send_doc_response(pdf_bytes, f"CV_{slug}.pdf", "application/pdf")


@app.route("/api/cv/preview-docx", methods=["POST"])
def api_cv_preview_docx():
    """Merender Word DOCX CV ATS langsung dari draft editor."""
    data = request.get_json(silent=True) or {}
    if not str(data.get("full_name") or "").strip():
        return _cv_json({"status": "error", "error": "Isi nama lengkap Anda terlebih dahulu."}, 400)
    docx_bytes = cv_render_docx(data)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", data.get("full_name") or "CV_ATS")[:40] or "CV_ATS"
    return _cv_send_doc_response(
        docx_bytes,
        f"CV_{slug}.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@app.route("/api/cv/cover-letter/pdf", methods=["POST"])
def api_cv_letter_pdf():
    """Merender PDF Surat Lamaran Kerja A4."""
    data = request.get_json(silent=True) or {}
    if not str(data.get("body") or "").strip():
        return _cv_json({"status": "error", "error": "Isi surat lamaran belum boleh kosong."}, 400)
    pdf_bytes = cv_render_letter_pdf(data)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", data.get("company") or "Lamaran")[:40] or "Lamaran"
    return _cv_send_doc_response(pdf_bytes, f"Surat_Lamaran_{slug}.pdf", "application/pdf")


@app.route("/api/cv/cover-letter/docx", methods=["POST"])
def api_cv_letter_docx():
    """Merender Word DOCX Surat Lamaran Kerja."""
    data = request.get_json(silent=True) or {}
    if not str(data.get("body") or "").strip():
        return _cv_json({"status": "error", "error": "Isi surat lamaran belum boleh kosong."}, 400)
    docx_bytes = cv_render_letter_docx(data)
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", data.get("company") or "Lamaran")[:40] or "Lamaran"
    return _cv_send_doc_response(
        docx_bytes,
        f"Surat_Lamaran_{slug}.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@app.route("/api/cv/send-telegram", methods=["POST"])
def api_cv_send_telegram():
    """Mengirim dokumen CV ATS atau Surat Lamaran (PDF/DOCX) ke chat Telegram pengguna."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_cv_user_id(data)
    kind = str(data.get("kind") or "cv").strip().lower()
    fmt = str(data.get("format") or "pdf").strip().lower()
    if fmt not in ("pdf", "docx"):
        fmt = "pdf"

    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _cv_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN
        if kind == "cover_letter":
            letter_data = data.get("letter") if isinstance(data.get("letter"), dict) else data
            if not str(letter_data.get("body") or "").strip():
                return _cv_json({"status": "error", "error": "Isi surat lamaran masih kosong."}, 400)
            slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", letter_data.get("company") or "Lamaran")[:36] or "Lamaran"
            if fmt == "docx":
                file_bytes = cv_render_letter_docx(letter_data)
                filename = f"Surat_Lamaran_{slug}.docx"
                mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            else:
                file_bytes = cv_render_letter_pdf(letter_data)
                filename = f"Surat_Lamaran_{slug}.pdf"
                mime = "application/pdf"
            caption = (
                f"✉️ <b>Surat Lamaran Kerja</b> ({html_lib.escape(str(letter_data.get('company') or '-'))})\n"
                f"<i>Dibuat dengan ShedapCV</i>"
            )
        else:
            item_id = data.get("item_id")
            if item_id is not None:
                cv_doc = cv_get_cv(uid, int(item_id))
                if not cv_doc:
                    return _cv_json({"status": "error", "error": "Data CV tidak ditemukan."}, 404)
            else:
                cv_doc = data.get("cv") if isinstance(data.get("cv"), dict) else data
            if not str(cv_doc.get("full_name") or "").strip():
                return _cv_json({"status": "error", "error": "Isi nama lengkap pada CV Anda."}, 400)
            slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", cv_doc.get("full_name") or "CV_ATS")[:36] or "CV_ATS"
            if fmt == "docx":
                file_bytes = cv_render_docx(cv_doc)
                filename = f"CV_{slug}.docx"
                mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            else:
                file_bytes = cv_render_pdf(cv_doc)
                filename = f"CV_{slug}.pdf"
                mime = "application/pdf"
            caption = (
                f"📄 <b>CV ATS-Friendly — {html_lib.escape(str(cv_doc.get('full_name') or '-'))}</b>\n"
                f"💼 <i>{html_lib.escape(str(cv_doc.get('target_role') or 'Kandidat'))}</i>\n"
                f"<i>Dibuat dengan ShedapCV</i>"
            )

        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files={"document": (filename, file_bytes, mime)},
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _cv_json({"status": "ok", "filename": filename, "format": fmt})
        return _cv_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[CV] Error send-telegram: {e}", exc_info=True)
        return _cv_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 6D. SHEDAPPDF REST API (PDF Studio: Merge, Split, Reorder, Foto, Watermark, Kunci)
# ==============================================================================
def _resolve_pdf_user_id(data: dict = None) -> str:
    raw = request.form.get("user_id")
    if not raw and isinstance(data, dict):
        raw = data.get("user_id")
    if not raw:
        raw = request.args.get("user_id")
    if raw is not None and str(raw).strip() and str(raw).strip() != "default":
        return str(raw).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid:
        return str(active_cid)
    return "default"


def _pdf_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


def _pdf_send_file(raw_bytes: bytes, filename: str):
    resp = make_response(
        send_file(
            io.BytesIO(raw_bytes),
            as_attachment=True,
            download_name=pdf_sanitize_filename(filename),
            mimetype="application/pdf",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/pdf/history", methods=["GET"])
def api_pdf_history():
    """Mengambil riwayat berkas PDF terproses dan statistik pengguna."""
    try:
        uid = _resolve_pdf_user_id()
        search = request.args.get("search")
        limit = int(request.args.get("limit") or 50)
        items = pdf_list_history(uid, search=search, limit=limit)
        stats = pdf_get_stats(uid)
        return _pdf_json({"status": "ok", "items": items, "stats": stats})
    except Exception as e:
        logger.error(f"[PDF] Error history: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/history/<int:item_id>", methods=["DELETE"])
def api_pdf_delete_history(item_id: int):
    """Menghapus berkas PDF dari riwayat pengguna."""
    uid = _resolve_pdf_user_id()
    try:
        deleted = pdf_delete_item(uid, item_id)
        if not deleted:
            return _pdf_json({"status": "error", "error": "Berkas PDF tidak ditemukan di riwayat."}, 404)
        stats = pdf_get_stats(uid)
        return _pdf_json({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[PDF] Error delete history: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/history/<int:item_id>/download", methods=["GET"])
def api_pdf_download_history(item_id: int):
    """Mengunduh berkas PDF hasil olahan dari riwayat."""
    uid = _resolve_pdf_user_id()
    loaded = pdf_get_file_bytes(uid, item_id)
    if not loaded:
        return _pdf_json({"status": "error", "error": "Berkas PDF tidak ditemukan."}, 404)
    raw_bytes, item = loaded
    return _pdf_send_file(raw_bytes, item.get("filename") or "ShedapPDF_Result.pdf")


@app.route("/api/pdf/inspect", methods=["POST"])
def api_pdf_inspect():
    """Memeriksa jumlah halaman, orientasi, dan status password file PDF."""
    f = request.files.get("file")
    if not f:
        return _pdf_json({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    password = request.form.get("password") or ""
    try:
        info = pdf_inspect(f.read(), password=password)
        return _pdf_json({"status": "ok", "info": info})
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error inspect: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/merge", methods=["POST"])
def api_pdf_merge():
    """Menggabungkan banyak berkas PDF menjadi satu dokumen."""
    uid = _resolve_pdf_user_id()
    uploads = request.files.getlist("files")
    if not uploads:
        return _pdf_json({"status": "error", "error": "Pilih minimal 2 file PDF untuk digabungkan."}, 400)
    out_name = request.form.get("output_name") or "Gabungan_ShedapPDF.pdf"
    try:
        file_tuples = [(u.filename or f"doc_{i+1}.pdf", u.read()) for i, u in enumerate(uploads)]
        out_bytes, meta = pdf_op_merge(file_tuples)
        safe_name = pdf_sanitize_filename(out_name, default="Gabungan_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="merge",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error merge: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/split", methods=["POST"])
def api_pdf_split():
    """Mengekstrak rentang halaman tertentu dari file PDF."""
    uid = _resolve_pdf_user_id()
    f = request.files.get("file")
    if not f:
        return _pdf_json({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    page_spec = request.form.get("page_spec") or ""
    password = request.form.get("password") or ""
    out_name = request.form.get("output_name") or f"Pisah_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        out_bytes, meta = pdf_op_split(f.read(), page_spec=page_spec, password=password)
        safe_name = pdf_sanitize_filename(out_name, default="Pisah_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="split",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error split: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/reorder", methods=["POST"])
def api_pdf_reorder():
    """Mengatur ulang urutan, putaran 90 derajat, atau penghapusan halaman PDF."""
    uid = _resolve_pdf_user_id()
    f = request.files.get("file")
    if not f:
        return _pdf_json({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    raw_plan = request.form.get("plan") or "[]"
    password = request.form.get("password") or ""
    out_name = request.form.get("output_name") or f"Susun_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        plan = json.loads(raw_plan)
    except Exception:
        return _pdf_json({"status": "error", "error": "Format rencana halaman tidak valid."}, 400)
    try:
        out_bytes, meta = pdf_op_reorder(f.read(), plan=plan, password=password)
        safe_name = pdf_sanitize_filename(out_name, default="Susun_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="reorder",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error reorder: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/img2pdf", methods=["POST"])
def api_pdf_img2pdf():
    """Mengonversi banyak foto JPG/PNG menjadi dokumen PDF."""
    uid = _resolve_pdf_user_id()
    uploads = request.files.getlist("files")
    if not uploads:
        return _pdf_json({"status": "error", "error": "Pilih minimal 1 foto JPG/PNG terlebih dahulu."}, 400)
    page_size = request.form.get("page_size") or "a4"
    orientation = request.form.get("orientation") or "auto"
    try:
        margin_mm = int(request.form.get("margin_mm") if request.form.get("margin_mm") is not None else 10)
    except ValueError:
        margin_mm = 10
    out_name = request.form.get("output_name") or "Foto_ShedapPDF.pdf"
    try:
        img_tuples = [(u.filename or f"foto_{i+1}.jpg", u.read()) for i, u in enumerate(uploads)]
        out_bytes, meta = pdf_op_img2pdf(
            img_tuples,
            page_size=page_size,
            orientation=orientation,
            margin_mm=margin_mm,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Foto_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="img2pdf",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error img2pdf: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/watermark", methods=["POST"])
def api_pdf_watermark():
    """Menempelkan watermark teks ke setiap halaman dokumen PDF."""
    uid = _resolve_pdf_user_id()
    f = request.files.get("file")
    if not f:
        return _pdf_json({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    text = request.form.get("text") or ""
    position = request.form.get("position") or "diagonal"
    color = request.form.get("color") or "#C8232C"
    password = request.form.get("password") or ""
    try:
        opacity = float(request.form.get("opacity") or 0.22)
    except ValueError:
        opacity = 0.22
    try:
        font_size = int(request.form.get("font_size") or 40)
    except ValueError:
        font_size = 40
    out_name = request.form.get("output_name") or f"Watermark_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        out_bytes, meta = pdf_op_watermark(
            f.read(),
            text=text,
            opacity=opacity,
            color_hex=color,
            font_size=font_size,
            position=position,
            password=password,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Watermark_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="watermark",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error watermark: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/protect", methods=["POST"])
def api_pdf_protect():
    """Mengunci atau membuka password dokumen PDF."""
    uid = _resolve_pdf_user_id()
    f = request.files.get("file")
    if not f:
        return _pdf_json({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    mode = request.form.get("mode") or "lock"
    password = request.form.get("password") or ""
    current_password = request.form.get("current_password") or ""
    prefix = "Terkunci_" if mode == "lock" else "Terbuka_"
    out_name = request.form.get("output_name") or f"{prefix}{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        out_bytes, meta = pdf_op_protect(
            f.read(),
            mode=mode,
            password=password,
            current_password=current_password,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Proteksi_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="protect",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return _pdf_json({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return _pdf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error protect: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pdf/send-telegram", methods=["POST"])
def api_pdf_send_telegram():
    """Mengirim berkas PDF hasil olahan langsung ke chat Telegram pengguna."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_pdf_user_id(data)
    item_id = data.get("item_id")
    if not item_id:
        return _pdf_json({"status": "error", "error": "ID dokumen tidak ditemukan."}, 400)

    loaded = pdf_get_file_bytes(uid, int(item_id))
    if not loaded:
        return _pdf_json({"status": "error", "error": "Berkas PDF tidak ditemukan di arsip."}, 404)

    raw_bytes, item = loaded
    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _pdf_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN
        fname = pdf_sanitize_filename(item.get("filename") or "ShedapPDF_Result.pdf")
        caption = (
            f"📕 <b>{html_lib.escape(str(item.get('title') or fname))}</b>\n"
            f"🛠️ <b>Alat:</b> {html_lib.escape(str(item.get('tool_label') or 'PDF'))}\n"
            f"📑 <b>Halaman:</b> <code>{int(item.get('page_count') or 0)}</code> hal "
            f"({html_lib.escape(pdf_format_bytes(int(item.get('file_size') or len(raw_bytes))))})\n"
            f"<i>{html_lib.escape(str(item.get('summary') or 'Diproses dengan ShedapPDF'))}</i>"
        )
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files={"document": (fname, raw_bytes, "application/pdf")},
            timeout=40,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _pdf_json({"status": "ok", "filename": fname})
        return _pdf_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[PDF] Error send-telegram: {e}", exc_info=True)
        return _pdf_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 6E. SHEDAPKARTU REST API (Flashcard 3D SM-2, Kuis Pilihan Ganda & Streak)
# ==============================================================================
def _resolve_kartu_user_id(data: dict = None) -> str:
    raw = data.get("user_id") if isinstance(data, dict) else None
    if not raw:
        raw = request.args.get("user_id")
    if raw is not None and str(raw).strip() and str(raw).strip() != "default":
        return str(raw).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid:
        return str(active_cid)
    return "default"


def _kartu_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/kartu/overview", methods=["GET"])
def api_kartu_overview():
    """Mengambil semua dek, statistik belajar, serta daftar paket pemula."""
    try:
        uid = _resolve_kartu_user_id()
        decks = kartu_list_decks(uid)
        stats = kartu_get_stats(uid)
        packs = [
            {
                "id": p["id"],
                "title": p["title"],
                "category": p["category"],
                "color": p["color"],
                "description": p["description"],
                "card_count": len(p["cards"]),
            }
            for p in kartu_starter_packs
        ]
        return _kartu_json({"status": "ok", "decks": decks, "stats": stats, "starter_packs": packs})
    except Exception as e:
        logger.error(f"[Kartu] Error overview: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/decks", methods=["POST"])
def api_kartu_create_deck():
    """Membuat dek flashcard baru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        deck = kartu_create_deck(uid, data)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "deck": deck, "stats": stats}, 201)
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error create deck: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/decks/<int:deck_id>", methods=["PUT"])
def api_kartu_update_deck(deck_id: int):
    """Memperbarui metadata dek."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        deck = kartu_update_deck(uid, deck_id, data)
        if not deck:
            return _kartu_json({"status": "error", "error": "Dek tidak ditemukan."}, 404)
        return _kartu_json({"status": "ok", "deck": deck})
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error update deck: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/decks/<int:deck_id>", methods=["DELETE"])
def api_kartu_delete_deck(deck_id: int):
    """Menghapus dek beserta seluruh kartunya."""
    uid = _resolve_kartu_user_id()
    try:
        deleted = kartu_delete_deck(uid, deck_id)
        if not deleted:
            return _kartu_json({"status": "error", "error": "Dek tidak ditemukan."}, 404)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "deleted_id": deck_id, "stats": stats})
    except Exception as e:
        logger.error(f"[Kartu] Error delete deck: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/starter/<pack_id>", methods=["POST"])
def api_kartu_install_starter(pack_id: str):
    """Memasang paket pemula siap belajar ke koleksi dek pengguna."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        deck = kartu_install_starter(uid, pack_id)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "deck": deck, "stats": stats}, 201)
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error install starter: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/decks/<int:deck_id>/cards", methods=["GET"])
def api_kartu_list_cards(deck_id: int):
    """Mengambil daftar kartu pada dek tertentu."""
    uid = _resolve_kartu_user_id()
    deck = kartu_get_deck(uid, deck_id)
    if not deck:
        return _kartu_json({"status": "error", "error": "Dek tidak ditemukan."}, 404)
    search = request.args.get("search")
    limit = int(request.args.get("limit") or 200)
    cards = kartu_list_cards(uid, deck_id, search=search, limit=limit)
    return _kartu_json({"status": "ok", "deck": deck, "cards": cards})


@app.route("/api/kartu/decks/<int:deck_id>/cards", methods=["POST"])
def api_kartu_create_card(deck_id: int):
    """Menambah 1 kartu baru ke dek."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        card = kartu_create_card(uid, deck_id, data)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "card": card, "stats": stats}, 201)
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error create card: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/decks/<int:deck_id>/cards/bulk", methods=["POST"])
def api_kartu_bulk_cards(deck_id: int):
    """Mengimpor banyak kartu sekaligus dari teks (Pertanyaan | Jawaban)."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    raw_text = data.get("text") or data.get("raw_text") or ""
    try:
        cards = kartu_bulk_create_cards(uid, deck_id, raw_text)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "imported_count": len(cards), "cards": cards, "stats": stats}, 201)
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error bulk cards: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/cards/<int:card_id>", methods=["PUT"])
def api_kartu_update_card(card_id: int):
    """Memperbarui isi kartu."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        card = kartu_update_card(uid, card_id, data)
        if not card:
            return _kartu_json({"status": "error", "error": "Kartu tidak ditemukan."}, 404)
        return _kartu_json({"status": "ok", "card": card})
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error update card: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/cards/<int:card_id>", methods=["DELETE"])
def api_kartu_delete_card(card_id: int):
    """Menghapus 1 kartu."""
    uid = _resolve_kartu_user_id()
    try:
        deleted = kartu_delete_card(uid, card_id)
        if not deleted:
            return _kartu_json({"status": "error", "error": "Kartu tidak ditemukan."}, 404)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "deleted_id": card_id, "stats": stats})
    except Exception as e:
        logger.error(f"[Kartu] Error delete card: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/study/due", methods=["GET"])
def api_kartu_study_due():
    """Mengambil kartu yang siap diulas (SM-2) atau mode latihan bebas."""
    try:
        uid = _resolve_kartu_user_id()
        deck_raw = request.args.get("deck_id")
        deck_id = int(deck_raw) if (deck_raw and str(deck_raw).isdigit()) else None
        limit = int(request.args.get("limit") or 30)
        practice = str(request.args.get("practice") or "").strip().lower() in ("1", "true", "yes")
        cards = kartu_get_due_cards(uid, deck_id=deck_id, limit=limit, include_practice=practice)
        return _kartu_json({"status": "ok", "cards": cards, "total_due": len(cards)})
    except Exception as e:
        logger.error(f"[Kartu] Error study due: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/study/review", methods=["POST"])
def api_kartu_study_review():
    """Mencatat hasil ulas 1 kartu berdasarkan kualitas SM-2 (1, 3, 4, 5)."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        card_id = int(data.get("card_id") or 0)
        quality = int(data.get("quality") or 0)
        card = kartu_review_card(uid, card_id, quality)
        stats = kartu_get_stats(uid)
        return _kartu_json({"status": "ok", "card": card, "stats": stats})
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error study review: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/quiz", methods=["GET"])
def api_kartu_quiz():
    """Membuat sesi kuis pilihan ganda 4 opsi dari kartu pengguna."""
    try:
        uid = _resolve_kartu_user_id()
        deck_raw = request.args.get("deck_id")
        deck_id = int(deck_raw) if (deck_raw and str(deck_raw).isdigit()) else None
        count = int(request.args.get("count") or 10)
        questions = kartu_generate_quiz(uid, deck_id=deck_id, count=count)
        return _kartu_json({"status": "ok", "questions": questions})
    except ValueError as ve:
        return _kartu_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Kartu] Error quiz: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/quiz/finish", methods=["POST"])
def api_kartu_quiz_finish():
    """Menyimpan log skor kuis harian dan mengembalikan statistik terbaru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    try:
        deck_raw = data.get("deck_id")
        deck_id = int(deck_raw) if (deck_raw and str(deck_raw).isdigit()) else None
        total = int(data.get("total") or 0)
        correct = int(data.get("correct") or 0)
        stats = kartu_log_quiz_session(uid, deck_id=deck_id, total=total, correct=correct)
        return _kartu_json({"status": "ok", "stats": stats})
    except Exception as e:
        logger.error(f"[Kartu] Error quiz finish: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/kartu/send-telegram", methods=["POST"])
def api_kartu_send_telegram():
    """Mengirim ringkasan dek (cheat-sheet hingga 15 kartu) atau progres belajar ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_kartu_user_id(data)
    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _kartu_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN
        deck_raw = data.get("deck_id")
        deck_id = int(deck_raw) if (deck_raw and str(deck_raw).isdigit()) else None

        if deck_id:
            deck = kartu_get_deck(uid, deck_id)
            if not deck:
                return _kartu_json({"status": "error", "error": "Dek tidak ditemukan."}, 404)
            cards = kartu_list_cards(uid, deck_id, limit=15)
            lines = [
                f"🗂️ <b>Cheat-Sheet Dek: {html_lib.escape(str(deck['title']))}</b>",
                f"🏷️ Kategori: <i>{html_lib.escape(str(deck['category']))}</i> • "
                f"<code>{int(deck['card_count'])}</code> kartu (Dikuasai: <code>{int(deck['mastered_count'])}</code>)",
                "",
            ]
            for idx, c in enumerate(cards, 1):
                f_txt = html_lib.escape(str(c["front"])[:120])
                b_txt = html_lib.escape(str(c["back"])[:160])
                lines.append(f"<b>{idx}. {f_txt}</b>\n   ↳ {b_txt}")
            if not cards:
                lines.append("<i>(Dek ini belum memiliki kartu.)</i>")
            lines.append("\n<i>Dikirim dari ShedapKartu</i>")
            text = "\n".join(lines)[:4000]
        else:
            stats = kartu_get_stats(uid)
            text = (
                f"📊 <b>Progres Belajar ShedapKartu</b>\n\n"
                f"📚 Total Dek: <code>{int(stats['total_decks'])}</code>\n"
                f"🗂️ Total Kartu: <code>{int(stats['total_cards'])}</code>\n"
                f"✅ Dikuasai: <code>{int(stats['mastered_cards'])}</code>\n"
                f"⏳ Siap Diulas: <code>{int(stats['due_today'])}</code>\n"
                f"🔥 Streak Belajar: <code>{int(stats['streak_days'])} hari</code>\n\n"
                f"<i>Dikirim dari ShedapKartu</i>"
            )

        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
        resp = requests.post(
            url,
            json={"chat_id": chat_id, "text": text, "parse_mode": "HTML"},
            timeout=25,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _kartu_json({"status": "ok"})
        return _kartu_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[Kartu] Error send-telegram: {e}", exc_info=True)
        return _kartu_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 6F. SHEDAPPASFOTO REST API (Pas Foto 300 DPI, AI Background & Lembar 4R/A4)
# ==============================================================================
def _resolve_pf_user_id(data: dict = None) -> str:
    raw = request.form.get("user_id")
    if not raw and isinstance(data, dict):
        raw = data.get("user_id")
    if not raw:
        raw = request.args.get("user_id")
    if raw is not None and str(raw).strip() and str(raw).strip() != "default":
        return str(raw).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid:
        return str(active_cid)
    return "default"


def _pf_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


def _pf_send_file(raw_bytes: bytes, filename: str, mimetype: str, as_attachment: bool = False):
    resp = make_response(
        send_file(
            io.BytesIO(raw_bytes),
            as_attachment=as_attachment,
            download_name=filename,
            mimetype=mimetype,
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/pasfoto/items", methods=["GET"])
def api_pasfoto_list_items():
    """Mengambil riwayat pas foto, statistik, serta preset ukuran, latar & kertas."""
    try:
        uid = _resolve_pf_user_id()
        limit = int(request.args.get("limit") or 40)
        items = pf_list_items(uid, limit=limit)
        stats = pf_get_stats(uid)
        return _pf_json({
            "status": "ok",
            "items": items,
            "stats": stats,
            "sizes": list(PASFOTO_SIZES.values()),
            "backgrounds": list(BG_PRESETS.values()),
            "sheets": list(SHEET_PRESETS.values()),
        })
    except Exception as e:
        logger.error(f"[PasFoto] Error list items: {e}", exc_info=True)
        return _pf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pasfoto/generate", methods=["POST"])
def api_pasfoto_generate():
    """Memproses foto sumber menjadi pas foto 300 DPI satuan + lembar cetak 4R/A4."""
    uid = _resolve_pf_user_id()
    f = request.files.get("file")
    if not f:
        return _pf_json({"status": "error", "error": "Unggah foto terlebih dahulu."}, 400)

    try:
        size_key = request.form.get("size_key") or "3x4"
        bg_key = request.form.get("bg_key") or "red"
        custom_bg_hex = request.form.get("custom_bg_hex") or ""
        zoom = float(request.form.get("zoom") or 1.0)
        offset_x = float(request.form.get("offset_x") or 0.0)
        offset_y = float(request.form.get("offset_y") or 0.0)
        brightness = float(request.form.get("brightness") or 1.0)
        contrast = float(request.form.get("contrast") or 1.0)
        sheet_key = request.form.get("sheet_key") or "4r"
        copies = int(request.form.get("copies") or 0)
        cut_raw = str(request.form.get("add_cut_lines") or "1").strip().lower()
        add_cut_lines = cut_raw in ("1", "true", "yes", "on")
        title = request.form.get("title") or ""

        res = pf_process(
            f.read(),
            size_key=size_key,
            bg_key=bg_key,
            custom_bg_hex=custom_bg_hex,
            zoom=zoom,
            offset_x=offset_x,
            offset_y=offset_y,
            brightness=brightness,
            contrast=contrast,
            sheet_key=sheet_key,
            copies=copies,
            add_cut_lines=add_cut_lines,
        )
        item = pf_save_item(uid, title=title, result=res)
        stats = pf_get_stats(uid)
        return _pf_json({"status": "ok", "item": item, "stats": stats}, 201)
    except ValueError as ve:
        return _pf_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PasFoto] Error generate: {e}", exc_info=True)
        return _pf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pasfoto/items/<int:item_id>/file/<variant>", methods=["GET"])
def api_pasfoto_get_file(item_id: int, variant: str):
    """Menyajikan gambar pas foto satuan, lembar cetak 4R/A4, atau PDF siap cetak."""
    uid = _resolve_pf_user_id()
    loaded = pf_get_file_bytes(uid, item_id, variant=variant)
    if not loaded:
        return _pf_json({"status": "error", "error": "Berkas pas foto tidak ditemukan."}, 404)
    raw_bytes, filename, mime, _item = loaded
    dl = str(request.args.get("download") or "").strip() in ("1", "true")
    return _pf_send_file(raw_bytes, filename, mime, as_attachment=dl)


@app.route("/api/pasfoto/items/<int:item_id>", methods=["DELETE"])
def api_pasfoto_delete_item(item_id: int):
    """Menghapus proyek pas foto beserta file gambar di disk."""
    uid = _resolve_pf_user_id()
    try:
        deleted = pf_delete_item(uid, item_id)
        if not deleted:
            return _pf_json({"status": "error", "error": "Data pas foto tidak ditemukan."}, 404)
        stats = pf_get_stats(uid)
        return _pf_json({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[PasFoto] Error delete: {e}", exc_info=True)
        return _pf_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/pasfoto/send-telegram", methods=["POST"])
def api_pasfoto_send_telegram():
    """Mengirim pas foto (satuan, lembar 4R/A4, atau PDF cetak) sebagai dokumen tanpa kompresi."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_pf_user_id(data)
    item_id = data.get("item_id")
    variant = str(data.get("variant") or "sheet").strip().lower()
    if variant not in ("single", "sheet", "pdf"):
        variant = "sheet"
    if not item_id:
        return _pf_json({"status": "error", "error": "ID item pas foto wajib dikirim."}, 400)

    loaded = pf_get_file_bytes(uid, int(item_id), variant=variant)
    if not loaded:
        return _pf_json({"status": "error", "error": "Berkas pas foto tidak ditemukan."}, 404)

    raw_bytes, filename, mime, item = loaded
    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return _pf_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN
        var_label = "Lembar Cetak PDF" if variant == "pdf" else ("Lembar Cetak" if variant == "sheet" else "Pas Foto Satuan")
        caption = (
            f"🪪 <b>{html_lib.escape(str(item.get('title') or 'Pas Foto'))}</b>\n"
            f"📐 <b>Ukuran:</b> <code>{html_lib.escape(str(item.get('size_label') or '-'))}</code> "
            f"({int(item.get('width_px') or 0)}x{int(item.get('height_px') or 0)} px, 300 DPI)\n"
            f"📄 <b>Format:</b> {html_lib.escape(var_label)} ({html_lib.escape(pf_format_bytes(len(raw_bytes)))})\n"
            f"<i>Dikirim tanpa kompresi oleh ShedapPasFoto</i>"
        )
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files={"document": (filename, raw_bytes, mime)},
            timeout=40,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return _pf_json({"status": "ok", "filename": filename})
        return _pf_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[PasFoto] Error send-telegram: {e}", exc_info=True)
        return _pf_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 6G. SHEDAPHABIT REST API (Ritual Harian, Heatmap 28 Hari & Pengingat Telegram)
# ==============================================================================
def _resolve_habit_user_id(data: dict = None) -> str:
    raw = data.get("user_id") if isinstance(data, dict) else None
    if not raw:
        raw = request.args.get("user_id")
    if raw is not None and str(raw).strip() and str(raw).strip() != "default":
        return str(raw).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid:
        return str(active_cid)
    return "default"


def _habit_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/habit/overview", methods=["GET"])
def api_habit_overview():
    """Mengambil kebiasaan, progres 7 hari, heatmap 28 hari, pengingat, dan preset."""
    try:
        uid = _resolve_habit_user_id()
        target_date = request.args.get("date")
        ov = habit_get_overview(uid, target_date=target_date)
        return _habit_json({"status": "ok", "presets": HABIT_PRESETS, **ov})
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error overview: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/habits", methods=["POST"])
def api_habit_create():
    """Menambahkan kebiasaan harian baru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    try:
        habit = habit_create_habit(uid, data)
        ov = habit_get_overview(uid, target_date=data.get("target_date"))
        return _habit_json({"status": "ok", "habit": habit, "overview": ov}, 201)
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error create habit: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/habits/<int:habit_id>", methods=["PUT"])
def api_habit_update(habit_id: int):
    """Memperbarui kebiasaan harian."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    try:
        habit = habit_update_habit(uid, habit_id, data)
        if not habit:
            return _habit_json({"status": "error", "error": "Kebiasaan tidak ditemukan."}, 404)
        ov = habit_get_overview(uid, target_date=data.get("target_date"))
        return _habit_json({"status": "ok", "habit": habit, "overview": ov})
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error update habit: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/habits/<int:habit_id>", methods=["DELETE"])
def api_habit_delete(habit_id: int):
    """Menghapus kebiasaan harian beserta seluruh log-nya."""
    uid = _resolve_habit_user_id()
    try:
        deleted = habit_delete_habit(uid, habit_id)
        if not deleted:
            return _habit_json({"status": "error", "error": "Kebiasaan tidak ditemukan."}, 404)
        ov = habit_get_overview(uid, target_date=request.args.get("date"))
        return _habit_json({"status": "ok", "deleted_id": habit_id, "overview": ov})
    except Exception as e:
        logger.error(f"[Habit] Error delete habit: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/habits/<int:habit_id>/toggle", methods=["POST"])
def api_habit_toggle(habit_id: int):
    """Mengubah status centang kebiasaan pada tanggal target."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    try:
        log_date = data.get("date")
        res = habit_toggle_log(uid, habit_id, log_date=log_date)
        ov = habit_get_overview(uid, target_date=log_date)
        return _habit_json({"status": "ok", **res, "overview": ov})
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error toggle habit: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/reminders", methods=["POST"])
def api_habit_create_reminder():
    """Membuat jadwal pengingat chat Telegram baru."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    try:
        rem = habit_create_reminder(uid, data)
        ov = habit_get_overview(uid)
        return _habit_json({"status": "ok", "reminder": rem, "overview": ov}, 201)
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error create reminder: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/reminders/<int:reminder_id>", methods=["PUT"])
def api_habit_update_reminder(reminder_id: int):
    """Memperbarui atau menjeda pengingat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    try:
        rem = habit_update_reminder(uid, reminder_id, data)
        if not rem:
            return _habit_json({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)
        ov = habit_get_overview(uid)
        return _habit_json({"status": "ok", "reminder": rem, "overview": ov})
    except ValueError as ve:
        return _habit_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error update reminder: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/reminders/<int:reminder_id>", methods=["DELETE"])
def api_habit_delete_reminder(reminder_id: int):
    """Menghapus jadwal pengingat."""
    uid = _resolve_habit_user_id()
    try:
        deleted = habit_delete_reminder(uid, reminder_id)
        if not deleted:
            return _habit_json({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)
        ov = habit_get_overview(uid)
        return _habit_json({"status": "ok", "deleted_id": reminder_id, "overview": ov})
    except Exception as e:
        logger.error(f"[Habit] Error delete reminder: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/habit/reminders/<int:reminder_id>/test-telegram", methods=["POST"])
def api_habit_test_reminder(reminder_id: int):
    """Mengirim notifikasi tes langsung ke chat Telegram untuk memastikan koneksi."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    rem = habit_get_reminder(uid, reminder_id)
    if not rem:
        return _habit_json({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)

    chat_id = int(uid) if uid.lstrip("-").isdigit() else dompet_get_active_chat_id()
    if not chat_id:
        return _habit_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    msg = habit_format_reminder_message(rem["title"], rem.get("note") or "", rem["remind_time"], rem["repeat_mode"])
    ok, err = habit_send_telegram_text(int(chat_id), f"🔔 <i>(Tes Pengingat)</i>\n{msg}")
    if ok:
        return _habit_json({"status": "ok"})
    return _habit_json({"status": "error", "error": err}, 500)


@app.route("/api/habit/send-summary", methods=["POST"])
def api_habit_send_summary():
    """Mengirim rekap kebiasaan harian & streak terbaik ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_habit_user_id(data)
    chat_id = int(uid) if uid.lstrip("-").isdigit() else dompet_get_active_chat_id()
    if not chat_id:
        return _habit_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        ov = habit_get_overview(uid, target_date=data.get("date"))
        st = ov["stats"]
        lines = [
            f"🌿 <b>Rekap Ritual Harian ({html_lib.escape(ov['target_date'])})</b>",
            f"✅ Selesai: <code>{int(st['completed_count'])}/{int(st['total_habits'])}</code> (<code>{int(st['pct'])}%</code>)",
            f"🔥 Streak Terbaik: <code>{int(st['best_streak'])} hari</code>",
            "",
        ]
        for h in ov["habits"][:15]:
            mark = "✅" if h.get("done_on_date") else "⬜"
            lines.append(f"{mark} {html_lib.escape(str(h['title']))} <i>({int(h.get('streak') or 0)}h)</i>")
        lines.append("\n<i>Dikirim dari ShedapHabit</i>")
        ok, err = habit_send_telegram_text(int(chat_id), "\n".join(lines)[:4000])
        if ok:
            return _habit_json({"status": "ok"})
        return _habit_json({"status": "error", "error": err}, 500)
    except Exception as e:
        logger.error(f"[Habit] Error send summary: {e}", exc_info=True)
        return _habit_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 6H. SHEDAPBRANKAS REST API (Second Brain: Link, Catatan & Dokumen Cepat)
# ==============================================================================
def _resolve_brankas_user_id(data: dict = None) -> str:
    raw = request.form.get("user_id")
    if not raw and isinstance(data, dict):
        raw = data.get("user_id")
    if not raw:
        raw = request.args.get("user_id")
    if raw is not None and str(raw).strip() and str(raw).strip() != "default":
        return str(raw).strip()
    active_cid = dompet_get_active_chat_id()
    if active_cid:
        return str(active_cid)
    return "default"


def _brankas_json(payload: dict, status_code: int = 200):
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/brankas/items", methods=["GET"])
def api_brankas_list_items():
    """Mengambil daftar item Brankas, statistik, dan frekuensi tag."""
    try:
        uid = _resolve_brankas_user_id()
        kind = request.args.get("kind") or "all"
        tag = request.args.get("tag") or ""
        q = request.args.get("q") or ""
        limit = int(request.args.get("limit") or 100)
        items = brankas_list_items(uid, kind=kind, tag=tag, q=q, limit=limit)
        stats, tags = brankas_stats_and_tags(uid)
        return _brankas_json({"status": "ok", "items": items, "stats": stats, "tags": tags})
    except Exception as e:
        logger.error(f"[Brankas] Error list items: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/brankas/items", methods=["POST"])
def api_brankas_create_item():
    """Menyimpan catatan/link (JSON) atau dokumen/file cepat (multipart/form-data)."""
    try:
        if request.content_type and "multipart/form-data" in request.content_type:
            uid = _resolve_brankas_user_id()
            f = request.files.get("file")
            if not f:
                return _brankas_json({"status": "error", "error": "Pilih berkas terlebih dahulu."}, 400)
            pin_raw = str(request.form.get("pinned") or "").strip().lower()
            item = brankas_create_file_item(
                uid,
                filename=f.filename or "dokumen_brankas",
                raw_bytes=f.read(),
                mime_type=f.mimetype or "application/octet-stream",
                title=request.form.get("title") or "",
                content=request.form.get("content") or "",
                tags=request.form.get("tags") or "",
                pinned=pin_raw in ("1", "true", "yes", "on"),
            )
        else:
            data = request.get_json(silent=True) or {}
            uid = _resolve_brankas_user_id(data)
            item = brankas_create_note_or_link(uid, data)

        stats, tags = brankas_stats_and_tags(uid)
        return _brankas_json({"status": "ok", "item": item, "stats": stats, "tags": tags}, 201)
    except ValueError as ve:
        return _brankas_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Brankas] Error create item: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/brankas/items/<int:item_id>", methods=["PUT"])
def api_brankas_update_item(item_id: int):
    """Memperbarui catatan, tautan, tag, atau pin item Brankas."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_brankas_user_id(data)
    try:
        item = brankas_update_item(uid, item_id, data)
        if not item:
            return _brankas_json({"status": "error", "error": "Item Brankas tidak ditemukan."}, 404)
        stats, tags = brankas_stats_and_tags(uid)
        return _brankas_json({"status": "ok", "item": item, "stats": stats, "tags": tags})
    except ValueError as ve:
        return _brankas_json({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Brankas] Error update item: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/brankas/items/<int:item_id>/pin", methods=["POST"])
def api_brankas_toggle_pin(item_id: int):
    """Menyematkan atau melepas sematan item Brankas."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_brankas_user_id(data)
    try:
        item = brankas_toggle_pin(uid, item_id)
        if not item:
            return _brankas_json({"status": "error", "error": "Item Brankas tidak ditemukan."}, 404)
        stats, _tags = brankas_stats_and_tags(uid)
        return _brankas_json({"status": "ok", "item": item, "stats": stats})
    except Exception as e:
        logger.error(f"[Brankas] Error toggle pin: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/brankas/items/<int:item_id>", methods=["DELETE"])
def api_brankas_delete_item(item_id: int):
    """Menghapus item Brankas beserta berkas fisiknya."""
    uid = _resolve_brankas_user_id()
    try:
        deleted = brankas_delete_item(uid, item_id)
        if not deleted:
            return _brankas_json({"status": "error", "error": "Item Brankas tidak ditemukan."}, 404)
        stats, tags = brankas_stats_and_tags(uid)
        return _brankas_json({"status": "ok", "deleted_id": item_id, "stats": stats, "tags": tags})
    except Exception as e:
        logger.error(f"[Brankas] Error delete item: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


@app.route("/api/brankas/items/<int:item_id>/download", methods=["GET"])
def api_brankas_download_file(item_id: int):
    """Mengunduh dokumen atau berkas tersimpan dari ShedapBrankas."""
    uid = _resolve_brankas_user_id()
    loaded = brankas_get_file_bytes(uid, item_id)
    if not loaded:
        return _brankas_json({"status": "error", "error": "Berkas tidak ditemukan di Brankas."}, 404)
    raw_bytes, item = loaded
    resp = make_response(
        send_file(
            io.BytesIO(raw_bytes),
            as_attachment=True,
            download_name=item.get("filename") or "dokumen_brankas",
            mimetype=item.get("mime_type") or "application/octet-stream",
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


@app.route("/api/brankas/send-telegram", methods=["POST"])
def api_brankas_send_telegram():
    """Mengirim catatan, tautan, atau berkas dari Brankas langsung ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = _resolve_brankas_user_id(data)
    item_id = data.get("item_id")
    if not item_id:
        return _brankas_json({"status": "error", "error": "ID item Brankas wajib diisi."}, 400)

    item = brankas_get_item(uid, int(item_id))
    if not item:
        return _brankas_json({"status": "error", "error": "Item Brankas tidak ditemukan."}, 404)

    chat_id = int(uid) if uid.lstrip("-").isdigit() else dompet_get_active_chat_id()
    if not chat_id:
        return _brankas_json({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN
        kind = item["kind"]
        if kind == "file":
            loaded = brankas_get_file_bytes(uid, int(item_id))
            if not loaded:
                return _brankas_json({"status": "error", "error": "Berkas fisik tidak ditemukan."}, 404)
            raw_bytes, _ = loaded
            caption = (
                f"🔐 <b>{html_lib.escape(str(item['title']))}</b>\n"
                f"📎 {html_lib.escape(str(item['filename']))} "
                f"(<code>{html_lib.escape(brankas_format_bytes(len(raw_bytes)))}</code>)\n"
                f"{html_lib.escape(str(item.get('content') or ''))[:400]}"
            ).strip()
            resp = requests.post(
                f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument",
                data={"chat_id": chat_id, "caption": caption[:1000], "parse_mode": "HTML"},
                files={"document": (item["filename"] or "file", raw_bytes, item.get("mime_type") or "application/octet-stream")},
                timeout=40,
            )
        else:
            icon = "🔗" if kind == "link" else "📝"
            lines = [f"{icon} <b>{html_lib.escape(str(item['title']))}</b>"]
            if kind == "link" and item.get("url"):
                lines.append(f"🌐 <code>{html_lib.escape(str(item['url']))}</code>")
            if item.get("content"):
                lines.append(f"\n{html_lib.escape(str(item['content']))[:3000]}")
            if item.get("tags_list"):
                lines.append("\n🏷️ " + " ".join(f"#{html_lib.escape(t)}" for t in item["tags_list"]))
            lines.append("\n<i>Dikirim dari ShedapBrankas</i>")
            resp = requests.post(
                f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
                json={"chat_id": chat_id, "text": "\n".join(lines)[:4096], "parse_mode": "HTML"},
                timeout=25,
            )

        res_json = resp.json()
        if res_json.get("ok"):
            return _brankas_json({"status": "ok"})
        return _brankas_json({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[Brankas] Error send-telegram: {e}", exc_info=True)
        return _brankas_json({"status": "error", "error": str(e)}, 500)


# ==============================================================================
# 7. WebApp UI Frontend Serving (Single-Port Experience)
# ==============================================================================
@app.route("/", methods=["GET"])
def serve_index():
    """Menyajikan halaman utama Web App (index.html)."""
    try:
        from webapp.build import build_webapp_if_needed
        build_webapp_if_needed(silent=True)
    except Exception:
        pass
    return send_from_directory(str(WEBAPP_DIR), "index.html")


@app.route("/<path:path>", methods=["GET"])
def serve_static(path):
    """Menyajikan aset statis tambahan dari folder webapp jika ada."""
    target = WEBAPP_DIR / path
    if target.exists() and target.is_file():
        return send_from_directory(str(WEBAPP_DIR), path)
    try:
        from webapp.build import build_webapp_if_needed
        build_webapp_if_needed(silent=True)
    except Exception:
        pass
    return send_from_directory(str(WEBAPP_DIR), "index.html")


# ==============================================================================
# AUTO PRE-WARMER: Background Pre-cache for Popular Top Hits Playlists
# ==============================================================================
def _start_background_precache():
    """
    Mengunduh lagu-lagu Top Hits Indonesia ke disk lokal downloads/
    secara bertahap di latar belakang saat server berjalan.
    Hasilnya: Saat user membuka Top Hits di HP, lagu-lagu teratas sudah 100% lokal MP3
    sehingga lagu langsung menyala seketika (3 milidetik) persis Spotify!
    """
    time.sleep(4)
    logger.info("[PreCacher] Memulai auto-caching lagu teratas Top Hits Indonesia...")
    try:
        top_songs = search_song_sync("Top Hits Indonesia 2026", limit=20)
        for song in top_songs:
            vid = song.get("id")
            if vid and not get_cached_file(vid):
                download_manager.enqueue(vid, song.get("title"), song.get("artist"))
    except Exception as e:
        logger.debug(f"[PreCacher] Auto-caching error: {e}")

threading.Thread(target=_start_background_precache, daemon=True).start()


# ==============================================================================
# ENTRY POINT
# ==============================================================================
if __name__ == "__main__":
    try:
        from webapp.build import build_webapp_if_needed
        build_webapp_if_needed(silent=False)
    except Exception as e:
        logger.warning(f"Gagal melakukan initial webapp build: {e}")

    try:
        habit_start_worker()
    except Exception as e:
        logger.warning(f"Gagal memulai ShedapHabit worker: {e}")

    port = int(os.getenv("PORT", 5000))
    host = os.getenv("HOST", "0.0.0.0")
    print("=" * 60)
    print(f"🎵 Shedap Hybrid Web Music & Converter API di http://{host}:{port}")
    print(f"📁 Folder Audio Offline: {DOWNLOAD_DIR}")
    print(f"📁 Folder Converter Temp: {CONVERTER_TEMP_DIR}")
    print(f"🌐 Web App UI: http://localhost:{port}/")
    print("=" * 60)
    app.run(host=host, port=port, debug=False, threaded=True)
