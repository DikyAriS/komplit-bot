"""
Music Blueprint: Search, Streaming, Lyrics, Offline Cache, Recommendations.
"""
import queue
import re
import threading
import time
from pathlib import Path
from typing import Dict, Optional, Tuple

import requests
from flask import Blueprint, Response, jsonify, request, send_from_directory

from config import DOWNLOAD_DIR, MAX_SEARCH_RESULTS
from modules.music.service import (
    _METADATA_CACHE,
    _load_metadata,
    _save_metadata,
    build_structured_lyrics,
    download_audio_sync,
    fetch_lyrics_from_lrclib,
    format_duration,
    get_cached_file,
    get_lrc_file,
    get_txt_file,
    search_song_sync,
    time_to_seconds,
)
from routes.common import get_logger

bp = Blueprint("music", __name__)
logger = get_logger()

_STREAM_URL_CACHE: Dict[str, dict] = {}
_SEARCH_CACHE: Dict[str, dict] = {}


class BackgroundDownloadManager:
    """
    Manajer antrean unduhan audio background yang hemat sumber daya.
    - Menghindari tabrakan proses yt-dlp ganda untuk video yang sama.
    - Membatasi konkurensi (1 unduhan sekaligus) agar CPU & bandwidth streaming tidak tertekan.
    - Worker thread dimulai secara lazy saat tugas pertama masuk.
    """

    def __init__(self):
        self.queue = queue.Queue()
        self.active_set = set()
        self.lock = threading.Lock()
        self.worker: Optional[threading.Thread] = None

    def _ensure_worker_locked(self):
        if self.worker is None or not self.worker.is_alive():
            self.worker = threading.Thread(target=self._run, daemon=True)
            self.worker.start()

    def enqueue(self, video_id: str, title_hint: Optional[str] = None, artist_hint: Optional[str] = None):
        if not video_id:
            return
        with self.lock:
            self._ensure_worker_locked()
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
    Ekstraksi direct audio stream URL mentah menggunakan client android/web
    dan cache memori _STREAM_URL_CACHE (valid 5 jam).
    """
    now = time.time()
    cached = _STREAM_URL_CACHE.get(video_id)
    if cached and cached.get("expires", 0) > now:
        return cached["url"], cached["headers"]

    from yt_dlp import YoutubeDL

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
                "expires": now + 18000,
                "info": info,
            }
            return stream_url, http_headers
    except Exception as e:
        logger.warning(f"Fast stream extraction failed ({video_id}): {e}")
        return None


@bp.route("/api/search", methods=["GET"])
def api_search():
    """Mencari lagu di YouTube Music dengan memory caching 30 menit."""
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

    for item in results:
        vid = item.get("id")
        cached = get_cached_file(vid) if vid else None
        item["is_downloaded"] = bool(cached)
        item["local_url"] = f"/file/{cached.name}" if cached else None
        item["thumbnail"] = f"https://img.youtube.com/vi/{vid}/hqdefault.jpg"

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
        "results": results,
    })


@bp.route("/api/stream", methods=["GET"])
def api_stream():
    """Mengekstrak Direct Audio Stream URL mentah dari YouTube atau file lokal."""
    video_id = request.args.get("id", "").strip()
    if not video_id:
        return jsonify({"status": "error", "message": "Parameter 'id' (YouTube Video ID) wajib diisi."}), 400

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
            "format": cached.suffix.replace(".", ""),
        })

    logger.info(f"Mengekstrak fast direct stream URL untuk video_id: {video_id}")
    extracted = extract_stream_url_fast(video_id)
    if not extracted:
        return jsonify({"status": "error", "message": "Gagal mengekstrak direct stream URL dari video ini."}), 404

    stream_url, _http_headers = extracted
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
            "url": f"https://music.youtube.com/watch?v={video_id}",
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


@bp.route("/api/stream-audio/<video_id>", methods=["GET", "HEAD"])
def api_stream_audio_proxy(video_id):
    """Reverse Audio Stream Proxy dengan dukungan Byte-Range & background auto-cache."""
    cached = get_cached_file(video_id)
    if cached:
        return send_from_directory(str(DOWNLOAD_DIR), cached.name, conditional=True)

    if request.args.get("preload") == "1":
        def _bg_warm(vid):
            extract_stream_url_fast(vid)
            download_manager.enqueue(vid)

        threading.Thread(target=_bg_warm, args=(video_id,), daemon=True).start()
        return jsonify({"status": "preloaded", "id": video_id})

    download_manager.enqueue(video_id)

    extracted = extract_stream_url_fast(video_id)
    if not extracted:
        return jsonify({"status": "error", "message": "Direct stream tidak ditemukan."}), 404

    stream_url, http_headers = extracted
    upstream_headers = dict(http_headers)
    if "Range" in request.headers:
        upstream_headers["Range"] = request.headers["Range"]

    try:
        upstream = requests.get(stream_url, headers=upstream_headers, stream=True, timeout=(8, None))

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
            "Cache-Control": "public, max-age=14400",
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

        return Response(stream_generator(), status=upstream.status_code, headers=res_headers)
    except Exception as e:
        logger.error(f"Proxy stream error ({video_id}): {e}")
        return jsonify({"status": "error", "message": f"Proxy streaming gagal: {str(e)}"}), 500


@bp.route("/api/preload", methods=["GET"])
def api_preload():
    """Endpoint pemanasan awal stream audio untuk lagu berikutnya."""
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


@bp.route("/api/lyrics", methods=["GET"])
def api_lyrics():
    """Mengambil lirik lagu berstruktur (.txt) dan lirik sinkron (.lrc)."""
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

    if " - " in title and (
        not artist
        or artist.lower() in ["unknown", "unknown artist", "various artists", "youtube audio"]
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
                ts = [int(m[0]) * 60 + float(m[1]) for m in re.findall(r"\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]", cached_content)]
                if ts:
                    last_ts = ts[-1]
                    first_ts = ts[0]
                    if target_dur:
                        cov = last_ts / target_dur
                        if 0.65 <= cov <= 1.08 and first_ts < (target_dur * 0.5):
                            raw_lrc = cached_content
                            is_cached_lrc_valid = True
                    else:
                        raw_lrc = cached_content
                        is_cached_lrc_valid = True
            except Exception:
                pass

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


@bp.route("/api/download", methods=["POST"])
def api_download():
    """Mengunduh audio MP3 320kbps ke folder lokal downloads/ dan sinkronisasi ke Telegram."""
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


@bp.route("/api/offline-songs", methods=["GET"])
def api_offline_songs():
    """Mengembalikan daftar lagu lokal sebagai Playlist Offline."""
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
        "songs": songs,
    })


@bp.route("/api/offline-songs/<video_id>", methods=["DELETE"])
def api_delete_offline_song(video_id):
    """Menghapus berkas lagu lokal dari disk server & pesan Telegram."""
    video_id = video_id.strip()
    try:
        from modules.common.telegram_sync import delete_song_fully

        res = delete_song_fully(video_id)
        _load_metadata()
        return jsonify(res)
    except Exception as e:
        logger.error(f"Gagal menghapus lagu offline {video_id}: {e}", exc_info=True)
        return jsonify({"status": "error", "message": str(e)}), 500


@bp.route("/api/recommendations", methods=["GET"])
def api_recommendations():
    """Mengambil rekomendasi lagu (Spotify Autoplay / Radio Engine)."""
    video_id = request.args.get("id", "").strip()
    artist = request.args.get("artist", "").strip()
    title = request.args.get("title", "").strip()

    recommendations = []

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
                    "results": recommendations[:10],
                })
        except Exception as e:
            logger.warning(f"Error fetching watch playlist for {video_id}: {e}")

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
            "results": filtered[:8],
        })
    except Exception as e:
        logger.error(f"Error fallback recommendations: {e}")
        return jsonify({"status": "error", "message": str(e), "songs": []}), 500


def _background_precache_worker():
    """Mengunduh lagu-lagu Top Hits Indonesia ke disk lokal downloads/ di latar belakang."""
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


def start_background_precache():
    """Start the Top Hits background pre-cacher daemon thread."""
    threading.Thread(target=_background_precache_worker, daemon=True).start()
