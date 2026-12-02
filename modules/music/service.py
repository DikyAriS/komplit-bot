import os
import re
import json
import asyncio
import logging
from pathlib import Path
from typing import Optional, Dict, List, Tuple
import requests
from mutagen.mp3 import MP3
from mutagen.id3 import ID3, APIC, TIT2, TPE1, TALB
from PIL import Image
from yt_dlp import YoutubeDL
from ytmusicapi import YTMusic

from config import DOWNLOAD_DIR, METADATA_FILE, MAX_SEARCH_RESULTS

logger = logging.getLogger(__name__)

# Cache metadata di memori
_METADATA_CACHE: Dict[str, dict] = {}


def _load_metadata():
    """Memuat metadata dari disk ke memori secara in-place agar referensi dictionary tetap sinkron."""
    if METADATA_FILE.exists():
        try:
            with open(METADATA_FILE, "r", encoding="utf-8") as f:
                loaded = json.load(f)
                if isinstance(loaded, dict):
                    _METADATA_CACHE.clear()
                    _METADATA_CACHE.update(loaded)
        except Exception as e:
            logger.warning(f"Gagal membaca file metadata: {e}")
            _METADATA_CACHE.clear()


def _save_metadata():
    """Menyimpan metadata dari memori ke disk."""
    try:
        with open(METADATA_FILE, "w", encoding="utf-8") as f:
            json.dump(_METADATA_CACHE, f, ensure_ascii=False, indent=2)
    except Exception as e:
        logger.warning(f"Gagal menyimpan file metadata: {e}")


# Muat metadata saat modul di-import
_load_metadata()


# ==============================================================================
# HELPER PARSER & SANITIZER (SEPERTI PADA mp3unduh4.py)
# ==============================================================================

def sanitize_filename(name: str, max_length: int = 80) -> str:
    """Membersihkan nama file dari karakter ilegal sistem file."""
    if not name:
        return "Unknown"
    safe_name = re.sub(r'[\\/*?:"<>|]', "", name)
    safe_name = re.sub(r'\s+', " ", safe_name).strip(" .")
    return (safe_name[:max_length].strip(" .")) or "Unknown"


def time_to_seconds(time_str: Optional[str | int | float]) -> Optional[int]:
    """Mengubah format 'mm:ss' atau 'hh:mm:ss' menjadi total detik."""
    if time_str is None:
        return None
    if isinstance(time_str, (int, float)):
        return int(time_str)
    try:
        parts = str(time_str).strip().split(":")
        if len(parts) == 2:
            return int(parts[0]) * 60 + int(parts[1])
        elif len(parts) == 3:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
    except Exception:
        pass
    return None


def format_duration(seconds: Optional[int | float]) -> str:
    """Mengubah detik menjadi format mm:ss atau hh:mm:ss."""
    if not seconds or seconds <= 0:
        return "00:00"
    seconds = int(seconds)
    hours = seconds // 3600
    minutes = (seconds % 3600) // 60
    secs = seconds % 60
    if hours > 0:
        return f"{hours:02d}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


def shift_lrc_content(content: str, offset_sec: float) -> str:
    """Menggeser semua timestamp [mm:ss.xx] di dalam lirik sesuai selisih durasi."""
    try:
        def adjust_match(match):
            mins = int(match.group(1))
            secs = float(match.group(2))
            total_sec = (mins * 60) + secs + offset_sec
            if total_sec < 0:
                total_sec = 0.0
            new_mins = int(total_sec // 60)
            new_secs = total_sec % 60
            return f"[{new_mins:02}:{new_secs:05.2f}]"

        return re.sub(r'\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]', adjust_match, content)
    except Exception:
        return content


# ==============================================================================
# 1. API LIRIK LRCLIB DENGAN AUTO-SYNC DURASI (mp3unduh4.py)
# ==============================================================================

def fetch_lyrics_from_lrclib(
    artist: str,
    title: str,
    duration_str: Optional[str | int | float] = None
) -> Tuple[Optional[str], Optional[str], Optional[float], bool]:
    """
    Mengambil lirik resmi dari LRCLIB API dengan algoritma pencocokan cerdas:
    1. Normalisasi artis primer dan pembersihan noise pada judul lagu.
    2. Pencocokan langsung endpoint /api/get dengan kombinasi artis & judul terkurasi.
    3. Multi-query search /api/search dengan candidate scoring berbasis durasi, 
       ketersediaan syncedLyrics, dan kemiripan judul & artis.
    4. Mengembalikan tuple: (synced_lyrics, plain_lyrics, lrc_duration, is_synced).
    """
    if not artist or not title:
        return None, None, None, False

    headers = {
        "User-Agent": "mp3unduh/2.0 (https://github.com/yt-music-downloader)"
    }

    # 1. Bersihkan judul dan pisahkan artis primer
    clean_title = re.sub(
        r"(?i)\s*(\(official[^\)]*\)|\[official[^\]]*\]|\(music video\)|\(lyric video\)|\(visualizer\)|\(audio\)|\(remastered[^\)]*\)|\[remastered[^\]]*\]|\|\s*.*$)",
        "",
        title
    ).strip()
    clean_title = re.sub(r"\s+", " ", clean_title).strip()

    primary_artist = re.split(r"(?i)[,&/x]|(?:\s+feat\.?|\s+ft\.?)", artist)[0].strip()
    if not primary_artist:
        primary_artist = artist.strip()

    if " - " in clean_title:
        parts = clean_title.split(" - ", 1)
        if primary_artist.lower() in parts[0].lower() or artist.lower() in parts[0].lower():
            clean_title = parts[1].strip()
    if not clean_title:
        clean_title = title.strip()

    duration_sec = time_to_seconds(duration_str)
    target_dur = round(float(duration_sec)) if duration_sec else None

    # Varian judul bersih dari feat/ft
    feat_clean_title = re.sub(r"(?i)\s*[\(\[](?:feat\.?|ft\.?|with)\s+[^\)\]]+[\)\]]", "", clean_title).strip()

    # 2. Coba endpoint langsung /api/get dengan berbagai variasi terkurasi
    get_attempts = []
    if target_dur:
        get_attempts.append({"artist_name": primary_artist, "track_name": clean_title, "duration": target_dur})
        if feat_clean_title and feat_clean_title != clean_title:
            get_attempts.append({"artist_name": primary_artist, "track_name": feat_clean_title, "duration": target_dur})
        if primary_artist.lower() != artist.lower():
            get_attempts.append({"artist_name": artist, "track_name": clean_title, "duration": target_dur})
    else:
        # Hanya coba tanpa durasi jika target_dur memang tidak diketahui
        get_attempts.append({"artist_name": primary_artist, "track_name": clean_title})
        if feat_clean_title and feat_clean_title != clean_title:
            get_attempts.append({"artist_name": primary_artist, "track_name": feat_clean_title})
        if primary_artist.lower() != artist.lower():
            get_attempts.append({"artist_name": artist, "track_name": clean_title})
        if clean_title != title:
            get_attempts.append({"artist_name": primary_artist, "track_name": title})

    saved_plain = None
    for params in get_attempts:
        try:
            resp = requests.get(
                "https://lrclib.net/api/get",
                params=params,
                headers=headers,
                timeout=6
            )
            if resp.status_code == 200:
                data = resp.json()
                synced = data.get("syncedLyrics")
                plain = data.get("plainLyrics")
                dur = data.get("duration")
                if synced:
                    # Validasi apakah lirik /api/get tidak terpotong (truncated snippet)
                    ts = [int(m[0])*60 + float(m[1]) for m in re.findall(r'\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]', synced)]
                    if ts and target_dur and (ts[-1] / target_dur) < 0.65:
                        logger.info(f"LRCLIB /api/get lirik terpotong ({ts[-1]:.1f}s dari {target_dur}s). Mencari versi lengkap di search...")
                    else:
                        logger.info(f"LRCLIB /api/get SYNCED: '{data.get('trackName')}' by '{data.get('artistName')}' (dur: {dur}s)")
                        return synced, plain, dur, True
                elif plain and not saved_plain:
                    saved_plain = (None, plain, dur, False)
                    if not target_dur:
                        return None, plain, dur, False
        except Exception as e:
            logger.debug(f"LRCLIB /api/get attempt error: {e}")

    # 3. Fallback: Endpoint pencarian /api/search dengan candidate scoring cerdas
    search_queries = [
        f"{primary_artist} {clean_title}",
        f"{artist} {clean_title}",
        f"{clean_title} {primary_artist}",
        clean_title
    ]
    seen_ids = set()
    all_candidates = []

    for q in search_queries:
        if not q.strip():
            continue
        try:
            resp_search = requests.get(
                "https://lrclib.net/api/search",
                params={"q": q.strip()},
                headers=headers,
                timeout=6
            )
            if resp_search.status_code == 200:
                results = resp_search.json()
                if isinstance(results, list):
                    for r in results:
                        cid = r.get("id")
                        if cid and cid not in seen_ids:
                            seen_ids.add(cid)
                            all_candidates.append(r)
        except Exception as e:
            logger.debug(f"LRCLIB search error ({q}): {e}")

    if all_candidates:
        def score_candidate(c: dict) -> int:
            score = 0
            synced = c.get("syncedLyrics") or ""
            has_sync = bool(synced)
            if has_sync:
                score += 1200

            c_track = (c.get("trackName") or "").lower().strip()
            c_artist = (c.get("artistName") or "").lower().strip()
            q_title = clean_title.lower()
            q_artist = primary_artist.lower()

            # Skor kemiripan judul & artis
            if c_track == q_title:
                score += 400
            elif q_title in c_track:
                score += 200

            if q_artist in c_artist or c_artist in q_artist:
                score += 250

            # Skor presisi durasi lagu vs audio nyata
            c_dur = c.get("duration")
            if target_dur and c_dur:
                diff = abs(float(c_dur) - target_dur)
                if diff <= 1.5:
                    score += 900
                elif diff <= 4.0:
                    score += 550
                elif diff <= 8.0:
                    score += 300
                elif diff <= 15.0:
                    score += 100
                else:
                    score -= min(1000, int(diff * 30))

            # Penalti versi tidak resmi/remix/cover/snippet
            for bad_tag in ["karaoke", "instrumental", "cover", "live", "remix", "slowed", "speed up", "acoustic", "radio edit", "clean version"]:
                if bad_tag in c_track and bad_tag not in q_title:
                    score -= 500

            # Evaluasi kelengkapan timestamp lirik (Anti-Snippet & Full-Coverage)
            if synced:
                ts = [int(m[0])*60 + float(m[1]) for m in re.findall(r'\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]', synced)]
                if ts:
                    last_ts = ts[-1]
                    line_count = len(ts)
                    if target_dur:
                        cov = last_ts / target_dur
                        if cov < 0.65:
                            # Penalti keras potongan lirik pendek (snippet)
                            score -= 2500
                        elif 0.75 <= cov <= 1.05:
                            # Bonus cakupan penuh lagu otentik
                            score += 700
                        elif cov > 1.15:
                            # Lirik berlanjut jauh melebihi durasi audio
                            score -= 800
                    # Bonus jumlah baris (lirik detail dan lengkap)
                    score += min(line_count, 60) * 8

            return score

        all_candidates.sort(key=score_candidate, reverse=True)
        best = all_candidates[0]
        synced = best.get("syncedLyrics")
        plain = best.get("plainLyrics")
        dur = best.get("duration")

        if synced:
            logger.info(f"LRCLIB Search BEST SYNCED: '{best.get('trackName')}' by '{best.get('artistName')}' (dur: {dur}s, score: {score_candidate(best)})")
            return synced, plain, dur, True
        elif plain:
            logger.info(f"LRCLIB Search BEST PLAIN: '{best.get('trackName')}' by '{best.get('artistName')}' (dur: {dur}s)")
            return None, plain, dur, False

    if saved_plain:
        return saved_plain

    return None, None, None, False


def build_structured_lyrics(
    title: str,
    artist: str,
    plain_lyrics: Optional[str] = None,
    synced_lyrics: Optional[str] = None
) -> str:
    """
    Menyusun lirik lagu ke dalam format terstruktur dan rapi persis seperti
    file koleksi ~/Music/Playlist/lyrics/*.txt:

    [Judul Lagu]
    [Nama Artis]
    ========================================

    [Bait 1]

    [Bait 2]
    """
    clean_title = re.sub(r"\(.*?\)|\[.*?\]|\|.*$", "", title).strip()
    if " - " in clean_title:
        parts = clean_title.split(" - ", 1)
        if artist and artist.lower() in parts[0].lower():
            clean_title = parts[1].strip()
    if not clean_title:
        clean_title = title.strip()
    clean_artist = artist.strip() if artist else "Unknown Artist"

    body = ""
    if plain_lyrics and plain_lyrics.strip():
        # Normalisasi baris kosong ganda agar rapi (tepat 1 baris kosong pemisah bait)
        raw_lines = [l.rstrip() for l in plain_lyrics.strip().splitlines()]
        cleaned_lines = []
        prev_blank = False
        for l in raw_lines:
            if not l.strip():
                if not prev_blank:
                    cleaned_lines.append("")
                    prev_blank = True
            else:
                cleaned_lines.append(l)
                prev_blank = False
        body = "\n".join(cleaned_lines).strip()

    elif synced_lyrics and synced_lyrics.strip():
        # Ekstrak lirik dari timestamp LRCLIB jika plainLyrics tidak tersedia
        lines = []
        prev_time = None
        for raw_line in synced_lyrics.splitlines():
            m = re.match(r"\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\](.*)", raw_line)
            if m:
                mins = int(m.group(1))
                secs = float(m.group(2))
                curr_time = (mins * 60) + secs
                text = m.group(3).strip()
                if not text:
                    # Baris penanda jeda bait resmi
                    if lines and lines[-1] != "":
                        lines.append("")
                else:
                    # Jeda waktu signifikan (>= 4.5 detik menandakan bait baru)
                    if prev_time is not None and (curr_time - prev_time) >= 4.5:
                        if lines and lines[-1] != "":
                            lines.append("")
                    lines.append(text)
                prev_time = curr_time
            else:
                if raw_line.strip():
                    lines.append(raw_line.strip())
        body = "\n".join(lines).strip()

    if not body:
        return ""

    header = f"{clean_title}\n{clean_artist}\n========================================\n\n"
    return header + body


# ==============================================================================
# 2. PENCARIAN MUSIK STUDIO (YTMusic DENGAN FALLBACK YT-DLP)
# ==============================================================================

def search_song_sync(query: str, limit: int = MAX_SEARCH_RESULTS) -> List[dict]:
    """
    Pencarian studio lagu menggunakan database resmi YouTube Music (ytmusicapi).
    Mendukung input URL YouTube atau video ID langsung secara instan,
    serta otomatis fallback ke yt-dlp jika terjadi kendala jaringan.
    Preservasi metadata unduhan lokal yang sudah ada tanpa overwrite destruktif.
    """
    parsed = []

    # 0. Jika query berupa URL YouTube langsung atau Video ID 11 karakter
    if query:
        q_clean = query.strip()
        direct_vid = None
        m = re.search(r"(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})", q_clean)
        if m:
            direct_vid = m.group(1)
        elif len(q_clean) == 11 and re.match(r"^[a-zA-Z0-9_-]{11}$", q_clean):
            direct_vid = q_clean

        if direct_vid:
            try:
                ydl_opts = {
                    "format": "bestaudio/best",
                    "noplaylist": True,
                    "quiet": True,
                    "skip_download": True,
                    "extractor_args": {
                        "youtube": {
                            "player_client": ["android", "web"]
                        }
                    },
                }
                with YoutubeDL(ydl_opts) as ydl:
                    info = ydl.extract_info(f"https://www.youtube.com/watch?v={direct_vid}", download=False)
                    if info:
                        dur = info.get("duration")
                        uploader = info.get("uploader") or info.get("channel") or "Artis"
                        raw_t = info.get("title") or "Lagu Pilihan"
                        art_name = info.get("artist") or uploader
                        if " - " in raw_t and (art_name == uploader or not info.get("artist")):
                            parts = raw_t.split(" - ", 1)
                            art_name = parts[0].strip()
                            raw_t = parts[1].strip()

                        song_info = {
                            "id": direct_vid,
                            "title": raw_t,
                            "artist": art_name,
                            "album": "YouTube Audio",
                            "duration": dur,
                            "duration_str": format_duration(dur),
                            "url": f"https://music.youtube.com/watch?v={direct_vid}",
                        }
                        parsed.append(song_info)
                        if direct_vid in _METADATA_CACHE:
                            _METADATA_CACHE[direct_vid].update(song_info)
                        else:
                            _METADATA_CACHE[direct_vid] = song_info
                        _save_metadata()
                        return parsed
            except Exception as e:
                logger.debug(f"Direct video_id extraction error ({direct_vid}): {e}")

    # 1. Coba YTMusic API resmi (katalog lagu studio murni)
    try:
        yt = YTMusic()
        raw_results = yt.search(query, filter="songs", limit=limit * 2)
        for item in raw_results:
            vid = item.get("videoId")
            if not vid:
                continue

            artists_list = item.get("artists", [])
            if isinstance(artists_list, list):
                artists_str = ", ".join([a.get("name", "") for a in artists_list if isinstance(a, dict) and a.get("name")])
            else:
                artists_str = str(artists_list) if artists_list else "Unknown Artist"

            album = item.get("album")
            if isinstance(album, dict):
                album_name = album.get("name", "Single")
            elif isinstance(album, str) and album:
                album_name = album
            else:
                album_name = "Single"

            dur_str = item.get("duration", "00:00")
            dur_sec = time_to_seconds(dur_str)

            song_info = {
                "id": vid,
                "title": item.get("title", "Unknown Title"),
                "artist": artists_str or "Unknown Artist",
                "album": album_name or "Single",
                "duration": dur_sec,
                "duration_str": dur_str,
                "url": f"https://music.youtube.com/watch?v={vid}",
            }
            parsed.append(song_info)
            if vid in _METADATA_CACHE:
                _METADATA_CACHE[vid].update(song_info)
            else:
                _METADATA_CACHE[vid] = song_info

            if len(parsed) >= limit:
                break

        if parsed:
            _save_metadata()
            return parsed

    except Exception as e:
        logger.warning(f"Pencarian YTMusic bermasalah ('{query}'): {e}. Menggunakan fallback yt-dlp.")

    # 2. Fallback pencarian yt-dlp jika YTMusic kosong atau error
    ydl_opts = {
        "format": "bestaudio/best",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "extract_flat": "in_playlist",
    }
    try:
        with YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(f"ytsearch{limit}:{query}", download=False)
            entries = info.get("entries", [])
            for entry in entries:
                if not entry:
                    continue
                vid_id = entry.get("id")
                if not vid_id:
                    continue
                dur = entry.get("duration")
                song_info = {
                    "id": vid_id,
                    "title": entry.get("title", "Judul Tidak Diketahui"),
                    "artist": entry.get("uploader") or entry.get("channel") or "Artis",
                    "album": "YouTube Audio",
                    "duration": dur,
                    "duration_str": format_duration(dur),
                    "url": f"https://music.youtube.com/watch?v={vid_id}",
                }
                parsed.append(song_info)
                if vid_id in _METADATA_CACHE:
                    _METADATA_CACHE[vid_id].update(song_info)
                else:
                    _METADATA_CACHE[vid_id] = song_info
        _save_metadata()
    except Exception as e:
        logger.error(f"Error yt-dlp search ('{query}'): {e}")

    return parsed


async def search_song(query: str, limit: int = MAX_SEARCH_RESULTS) -> List[dict]:
    """Pencarian lagu secara non-blocking asynchronous."""
    return await asyncio.to_thread(search_song_sync, query, limit)


# ==============================================================================
# 3. PENGUNDUH AUDIO MP3 320KBPS & PEMBUAT FILE .LRC (mp3unduh4.py)
# ==============================================================================

def get_cached_file(video_id: str) -> Optional[Path]:
    """Mengecek apakah file audio MP3/M4A sudah tersimpan di cache lokal."""
    for ext in ["mp3", "m4a", "opus", "ogg"]:
        candidate = DOWNLOAD_DIR / f"{video_id}.{ext}"
        if candidate.exists() and candidate.stat().st_size > 5000:
            return candidate
    return None


def get_lrc_file(video_id: str) -> Optional[Path]:
    """Mengecek apakah file lirik .lrc tersedia di cache."""
    lrc_path = DOWNLOAD_DIR / f"{video_id}.lrc"
    if lrc_path.exists() and lrc_path.stat().st_size > 10:
        return lrc_path
    return None


def get_txt_file(video_id: str) -> Optional[Path]:
    """Mengecek apakah file lirik teks terstruktur (.txt) tersedia di cache."""
    txt_path = DOWNLOAD_DIR / f"{video_id}.txt"
    if txt_path.exists() and txt_path.stat().st_size > 10:
        return txt_path
    return None


def download_thumbnail(video_id: str) -> Optional[Path]:
    """Mengunduh gambar cover artwork YouTube untuk audio thumbnail."""
    thumb_path = DOWNLOAD_DIR / f"{video_id}.jpg"
    if thumb_path.exists() and thumb_path.stat().st_size > 1000:
        return thumb_path

    url = f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"
    try:
        resp = requests.get(url, timeout=5)
        if resp.status_code == 200 and len(resp.content) > 1000:
            with open(thumb_path, "wb") as f:
                f.write(resp.content)
            return thumb_path
    except Exception as e:
        logger.warning(f"Gagal mengunduh cover thumbnail {video_id}: {e}")
    return None


def get_cached_thumbnail(video_id: str) -> Optional[Path]:
    """Mengambil path file cover thumbnail jika sudah tersimpan."""
    thumb_path = DOWNLOAD_DIR / f"{video_id}.jpg"
    if thumb_path.exists() and thumb_path.stat().st_size > 1000:
        return thumb_path
    return None


def prepare_telegram_thumbnail(video_id: str) -> Optional[Path]:
    """
    Menyiapkan gambar thumbnail yang optimal dan aman untuk dikirimkan melalui Telegram API
    (Ukuran presisi 320x320 pixel, JPEG berkualitas, rasio bujur sangkar / album art).
    """
    tg_thumb_path = DOWNLOAD_DIR / f"thumb_tg_{video_id}.jpg"
    if tg_thumb_path.exists() and tg_thumb_path.stat().st_size > 500:
        return tg_thumb_path

    raw_thumb = get_cached_thumbnail(video_id) or download_thumbnail(video_id)
    if not raw_thumb or not raw_thumb.exists():
        return None

    try:
        with Image.open(raw_thumb) as img:
            img = img.convert("RGB")
            # Crop bagian tengah menjadi bujur sangkar (center crop)
            width, height = img.size
            min_dim = min(width, height)
            left = (width - min_dim) // 2
            top = (height - min_dim) // 2
            right = left + min_dim
            bottom = top + min_dim
            cropped = img.crop((left, top, right, bottom))
            resized = cropped.resize((320, 320), Image.Resampling.LANCZOS)
            resized.save(tg_thumb_path, "JPEG", quality=88, optimize=True)
            return tg_thumb_path
    except Exception as e:
        logger.warning(f"Gagal memproses thumbnail telegram untuk {video_id}: {e}")
        return raw_thumb


def embed_mp3_metadata_and_cover(
    mp3_path: Path,
    title: str,
    artist: str,
    album: str = "Single",
    thumb_path: Optional[Path] = None
):
    """
    Menyematkan metadata ID3 resmi (Judul, Artis, Album) dan Album Art Cover
    langsung ke tag file MP3 menggunakan Mutagen.
    """
    try:
        audio = MP3(str(mp3_path), ID3=ID3)
        try:
            audio.add_tags()
        except Exception:
            pass

        # Tambahkan ID3v2 text frames resmi
        if title:
            audio.tags.add(TIT2(encoding=3, text=title))
        if artist:
            audio.tags.add(TPE1(encoding=3, text=artist))
        if album:
            audio.tags.add(TALB(encoding=3, text=album))

        # Tambahkan cover artwork
        if thumb_path and thumb_path.exists():
            with open(thumb_path, "rb") as alb_art:
                audio.tags.add(
                    APIC(
                        encoding=3,
                        mime="image/jpeg",
                        type=3,  # Cover front
                        desc="Cover",
                        data=alb_art.read()
                    )
                )
        audio.save(v2_version=3)
    except Exception as e:
        logger.warning(f"Gagal menyematkan ID3 metadata & cover ke {mp3_path}: {e}")


def embed_mp3_cover(mp3_path: Path, thumb_path: Optional[Path]):
    """Menyematkan album art cover langsung ke ID3 tag MP3 (kompatibilitas backward)."""
    embed_mp3_metadata_and_cover(mp3_path, "", "", thumb_path=thumb_path)


def download_audio_sync(
    video_id: str,
    title_hint: Optional[str] = None,
    artist_hint: Optional[str] = None
) -> Tuple[Optional[str], dict]:
    """
    Mengunduh audio berkualitas tinggi MP3 320kbps dengan FFmpeg Metadata,
    serta otomatis membuat dan menyelaraskan file lirik .lrc (Auto-Sync)
    dan file lirik terstruktur .txt (persis format ~/Music/Playlist/lyrics/*.txt).
    """
    cached_file = get_cached_file(video_id)
    metadata = _METADATA_CACHE.get(video_id, {})

    title = metadata.get("title") or title_hint or "Lagu Pilihan"
    artist = metadata.get("artist") or artist_hint or "Artis"
    album = metadata.get("album", "Single")

    # Jika file sudah diunduh sebelumnya, langsung gunakan cache
    if cached_file:
        logger.info(f"Menggunakan audio cache untuk {video_id}: {cached_file}")
        # Coba ambil durasi akurat dari mutagen jika belum tercatat di metadata
        if not metadata.get("duration") and cached_file.suffix.lower() == ".mp3":
            try:
                audio_mut = MP3(str(cached_file))
                if audio_mut.info and audio_mut.info.length:
                    metadata["duration"] = int(audio_mut.info.length)
                    metadata["duration_str"] = format_duration(int(audio_mut.info.length))
            except Exception:
                pass

        # Cek apakah file .lrc dan .txt sudah ada, jika belum coba buat
        lrc_file = get_lrc_file(video_id)
        txt_file = get_txt_file(video_id)
        thumb_file = get_cached_thumbnail(video_id) or download_thumbnail(video_id)
        if (not lrc_file or not txt_file) and not metadata.get("lyrics_checked"):
            synced_lyr, plain_lyr, lrc_dur, is_synced = fetch_lyrics_from_lrclib(
                artist, title, metadata.get("duration")
            )
            metadata["lyrics_checked"] = True
            # Simpan file .lrc jika belum ada (gunakan lirik murni resmi dari LRCLIB tanpa distorsi durasi)
            if not lrc_file and (synced_lyr or plain_lyr):
                lrc_path = DOWNLOAD_DIR / f"{video_id}.lrc"
                lrc_content = synced_lyr or plain_lyr
                with open(lrc_path, "w", encoding="utf-8") as f:
                    f.write(lrc_content)
                metadata["has_lrc"] = True
                metadata["is_synced"] = is_synced
                metadata["raw_lyrics"] = lrc_content

            # Simpan file .txt terstruktur jika belum ada
            if not txt_file and (plain_lyr or synced_lyr):
                structured = build_structured_lyrics(title, artist, plain_lyr, synced_lyr)
                if structured:
                    txt_path = DOWNLOAD_DIR / f"{video_id}.txt"
                    with open(txt_path, "w", encoding="utf-8") as f:
                        f.write(structured)
                    metadata["has_txt"] = True
                    metadata["structured_lyrics"] = structured

            _METADATA_CACHE[video_id] = metadata
            _save_metadata()

        metadata["has_thumb"] = bool(thumb_file)
        return str(cached_file), metadata

    # Persiapkan nama template unduhan MP3 (Gunakan URL YouTube universal agar kebal region/music filter)
    url = f"https://www.youtube.com/watch?v={video_id}"
    out_tmpl = str(DOWNLOAD_DIR / f"{video_id}.%(ext)s")

    # Konfigurasi persis seperti pada mp3unduh4.py (MP3 320kbps + FFmpegMetadata)
    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": out_tmpl,
        "extractor_args": {
            "youtube": {
                "player_client": ["android", "web"]
            }
        },
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "320",
            },
            {
                "key": "FFmpegMetadata",
            },
        ],
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }

    yt_duration = None
    try:
        with YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            if info:
                yt_duration = info.get("duration")
                if title_hint:
                    metadata["title"] = title_hint
                elif not metadata.get("title"):
                    metadata["title"] = info.get("title") or title

                if artist_hint:
                    metadata["artist"] = artist_hint
                elif not metadata.get("artist"):
                    uploader = info.get("uploader") or info.get("channel") or artist
                    art_name = info.get("artist") or uploader
                    if " - " in metadata.get("title", "") and (art_name == uploader or not info.get("artist")):
                        parts = metadata["title"].split(" - ", 1)
                        art_name = parts[0].strip()
                        metadata["title"] = parts[1].strip()
                    metadata["artist"] = art_name.replace(" - Topic", "").replace("VEVO", "").strip()

                metadata["duration"] = yt_duration
                metadata["duration_str"] = format_duration(yt_duration)
                metadata["album"] = metadata.get("album") or album
                metadata["url"] = url
                metadata["user_downloaded"] = True

        # Temukan file MP3 hasil unduhan
        found_file = get_cached_file(video_id)
        if found_file:
            # Ambil lirik LRCLIB resmi (synced dan plain)
            synced_lyr, plain_lyr, lrc_duration, is_synced = fetch_lyrics_from_lrclib(
                metadata.get("artist", artist),
                metadata.get("title", title),
                yt_duration
            )

            # 1. Simpan file lirik .lrc resmi tanpa pergeseran artifisial durasi
            if synced_lyr or plain_lyr:
                lrc_filename = DOWNLOAD_DIR / f"{video_id}.lrc"
                lrc_content = synced_lyr or plain_lyr

                with open(lrc_filename, "w", encoding="utf-8") as f:
                    f.write(lrc_content)

                metadata["has_lrc"] = True
                metadata["is_synced"] = is_synced
                metadata["raw_lyrics"] = lrc_content
            else:
                metadata["has_lrc"] = False

            # 2. Simpan file lirik teks .txt berstruktur rapi per bait persis Playlist/lyrics/*.txt
            structured = build_structured_lyrics(
                metadata.get("title", title),
                metadata.get("artist", artist),
                plain_lyr,
                synced_lyr
            )
            if structured:
                txt_filename = DOWNLOAD_DIR / f"{video_id}.txt"
                with open(txt_filename, "w", encoding="utf-8") as f:
                    f.write(structured)
                metadata["has_txt"] = True
                metadata["structured_lyrics"] = structured
            else:
                metadata["has_txt"] = False

            # 3. Unduh cover artwork YouTube dan sematkan metadata ID3 & cover ke tag MP3
            thumb_file = download_thumbnail(video_id)
            embed_mp3_metadata_and_cover(
                found_file,
                title=metadata.get("title", title),
                artist=metadata.get("artist", artist),
                album=metadata.get("album", album),
                thumb_path=thumb_file
            )
            metadata["has_thumb"] = bool(thumb_file)
            metadata["lyrics_checked"] = True
            prepare_telegram_thumbnail(video_id)

            _METADATA_CACHE[video_id] = metadata
            _save_metadata()
            return str(found_file), metadata

    except Exception as e:
        logger.error(f"Error saat mengunduh MP3 320kbps ({video_id}): {e}", exc_info=True)

    return None, metadata


async def download_audio(
    video_id: str,
    title_hint: Optional[str] = None,
    artist_hint: Optional[str] = None
) -> Tuple[Optional[str], dict]:
    """Unduh audio asynchronous tanpa memblokir event loop bot."""
    return await asyncio.to_thread(download_audio_sync, video_id, title_hint, artist_hint)


def get_song_info(video_id: str) -> dict:
    """Mengambil metadata lagu dari cache memori."""
    return _METADATA_CACHE.get(video_id, {})


def get_or_fetch_song_meta(video_id: str) -> dict:
    """Mengambil metadata lagu dari memori, file lirik lokal, atau YouTube tanpa unduh."""
    meta = dict(_METADATA_CACHE.get(video_id, {}))
    if meta.get("title") and meta.get("title") not in ["Lagu Pilihan", "Judul Tidak Diketahui"]:
        return meta

    # Cek file teks lirik terstruktur lokal jika ada
    txt_file = get_txt_file(video_id)
    if txt_file and txt_file.exists():
        try:
            with open(txt_file, "r", encoding="utf-8") as f:
                lines = [l.strip() for l in f.readlines() if l.strip()]
                if len(lines) >= 2 and ("===" in lines[1] or (len(lines) >= 3 and "===" in lines[2])):
                    meta["title"] = lines[0]
                    meta["artist"] = lines[1] if "===" not in lines[1] else "Artis"
                    _METADATA_CACHE[video_id] = meta
                    _save_metadata()
                    return meta
        except Exception:
            pass

    # Ambil langsung dari YouTube tanpa unduh
    try:
        ydl_opts = {
            "quiet": True,
            "skip_download": True,
            "extractor_args": {"youtube": {"player_client": ["android", "web"]}},
        }
        with YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=False)
            if info:
                raw_t = info.get("title") or "Lagu Pilihan"
                uploader = info.get("uploader") or info.get("channel") or "Artis"
                art_name = info.get("artist") or uploader
                if " - " in raw_t and (art_name == uploader or not info.get("artist")):
                    parts = raw_t.split(" - ", 1)
                    art_name = parts[0].strip()
                    raw_t = parts[1].strip()

                dur = info.get("duration")
                meta.update({
                    "id": video_id,
                    "title": raw_t,
                    "artist": art_name,
                    "duration": dur,
                    "duration_str": format_duration(dur),
                    "url": f"https://music.youtube.com/watch?v={video_id}",
                })
                _METADATA_CACHE[video_id] = meta
                _save_metadata()
    except Exception as e:
        logger.debug(f"get_or_fetch_song_meta failed ({video_id}): {e}")

    return meta


def set_song_info(video_id: str, info: dict):
    """Menyimpan atau memperbarui metadata lagu."""
    if video_id in _METADATA_CACHE:
        _METADATA_CACHE[video_id].update(info)
    else:
        _METADATA_CACHE[video_id] = info
    _save_metadata()


async def fetch_lyrics(title: str, artist: str = "") -> str:
    """
    Mengambil lirik lagu terstruktur dengan pemisahan bait rapi
    persis seperti format file koleksi ~/Music/Playlist/lyrics/*.txt.
    Enak dan nyaman dibaca saat bernyanyi / karaoke.
    """
    # 1. Cek apakah sudah ada di metadata cache
    for info in _METADATA_CACHE.values():
        if info.get("title", "").strip().lower() == title.strip().lower():
            if info.get("structured_lyrics"):
                return info["structured_lyrics"]
            raw = info.get("raw_lyrics")
            if raw:
                structured = build_structured_lyrics(title, artist or info.get("artist", ""), synced_lyrics=raw)
                if structured:
                    info["structured_lyrics"] = structured
                    _save_metadata()
                    return structured

    # 2. Panggil API resmi LRCLIB secara non-blocking
    synced, plain, _, _ = await asyncio.to_thread(fetch_lyrics_from_lrclib, artist, title)
    structured = build_structured_lyrics(title, artist, plain, synced)
    if structured:
        return structured

    return "Maaf, lirik lagu ini belum tersedia di database resmi."


def update_song_tg_message(vid_id: str, chat_id: int, message_id: int) -> None:
    """Mencatat ID pesan Telegram dan menandai lagu sebagai unduhan resmi pengguna (Skenario A)."""
    _load_metadata()
    meta = _METADATA_CACHE.get(vid_id, {})
    meta["user_downloaded"] = True
    meta["tg_chat_id"] = chat_id
    meta["tg_message_id"] = message_id
    _METADATA_CACHE[vid_id] = meta
    _save_metadata()


def get_all_cached_songs(only_user_downloaded: bool = True) -> List[dict]:
    """
    Mengembalikan daftar lagu unduhan yang tersimpan di disk lokal.
    Tersinkronisasi 1:1 dengan tab 'Diunduh' pada ShedapMusic WebApp.
    """
    _load_metadata()
    cached_list = []
    if not DOWNLOAD_DIR.exists():
        return cached_list

    valid_extensions = {".mp3", ".m4a", ".opus", ".ogg", ".wav", ".flac"}
    audio_files = [
        f for f in DOWNLOAD_DIR.iterdir()
        if f.is_file() and f.suffix.lower() in valid_extensions and f.stat().st_size > 1000
    ]
    # Urutkan berdasarkan waktu modifikasi terbaru lebih dulu (sama seperti WebApp)
    audio_files.sort(key=lambda f: f.stat().st_mtime, reverse=True)

    # Cek apakah ada lagu yang sudah bertanda user_downloaded
    has_user_flagged = any(_METADATA_CACHE.get(f.stem, {}).get("user_downloaded") for f in audio_files)

    for file_path in audio_files:
        vid_id = file_path.stem
        meta = _METADATA_CACHE.get(vid_id, {})

        # Jika filter aktif dan sudah ada yang berbendera user_downloaded, hanya tampilkan yang user_downloaded
        if only_user_downloaded and has_user_flagged and not meta.get("user_downloaded"):
            continue

        title = meta.get("title") or file_path.stem
        artist = meta.get("artist") or "Studio Music"
        album = meta.get("album") or "Single"
        duration_str = meta.get("duration_str") or "--:--"
        if duration_str == "--:--" and file_path.suffix.lower() == ".mp3":
            try:
                audio_mut = MP3(str(file_path))
                if audio_mut.info and audio_mut.info.length:
                    duration_str = format_duration(int(audio_mut.info.length))
            except Exception:
                pass
        size_mb = file_path.stat().st_size / (1024 * 1024)
        has_lrc = (DOWNLOAD_DIR / f"{vid_id}.lrc").exists()
        has_txt = (DOWNLOAD_DIR / f"{vid_id}.txt").exists()

        cached_list.append({
            "id": vid_id,
            "title": title,
            "artist": artist,
            "album": album,
            "duration_str": duration_str,
            "size_mb": f"{size_mb:.1f} MB",
            "has_lrc": has_lrc,
            "has_txt": has_txt,
            "path": str(file_path),
            "tg_message_id": meta.get("tg_message_id"),
        })
    return cached_list


def clear_cache() -> int:
    """Menghapus semua file audio dan membersihkan pesan Telegram terkait."""
    global _METADATA_CACHE
    _load_metadata()
    count = 0

    # Hapus pesan audio di Telegram pengguna jika ada
    try:
        from modules.common.telegram_sync import delete_song_from_telegram
        for vid_id in list(_METADATA_CACHE.keys()):
            delete_song_from_telegram(vid_id)
    except Exception as e:
        logger.warning(f"Gagal membersihkan pesan telegram saat clear_cache: {e}")

    if not DOWNLOAD_DIR.exists():
        return count

    for f in DOWNLOAD_DIR.iterdir():
        if f.is_file() and f.name != "metadata.json":
            try:
                f.unlink()
                count += 1
            except Exception:
                pass

    _METADATA_CACHE.clear()
    _save_metadata()
    return count
