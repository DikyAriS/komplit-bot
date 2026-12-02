import os
import re
import json
import time
import uuid
import shutil
import logging
import threading
import subprocess
import urllib.parse
from pathlib import Path
from typing import Tuple, Optional, Dict, Any, List
import yt_dlp

from config import DOWNLOAD_DIR

logger = logging.getLogger(__name__)

# Direktori khusus penyimpanan berkas SHEDAPDOWNLOADER
DOWNLOADER_DIR = DOWNLOAD_DIR / "downloader"
DOWNLOADER_DIR.mkdir(parents=True, exist_ok=True)
MODULE_DIR = Path(__file__).resolve().parent
COOKIES_FILE = MODULE_DIR / "cookies.txt"
_COOKIE_SYNC_LOCK = threading.Lock()

# Registry penyimpanan status task pengunduhan latar belakang
_TASK_LOCK = threading.Lock()
TASK_REGISTRY: Dict[str, Dict[str, Any]] = {}

# Standard resolusi video yang didukung
STANDARD_RESOLUTIONS = [
    {"height": 2160, "code": "2160p", "label": "4K Ultra HD (2160p)", "badge": "4K UHD"},
    {"height": 1440, "code": "1440p", "label": "2K Quad HD (1440p)", "badge": "2K QHD"},
    {"height": 1080, "code": "1080p", "label": "Full HD (1080p)", "badge": "FHD"},
    {"height": 720, "code": "720p", "label": "High Definition (720p)", "badge": "HD"},
    {"height": 480, "code": "480p", "label": "Standar (480p)", "badge": "SD"},
    {"height": 360, "code": "360p", "label": "Hemat Kuota (360p)", "badge": "HEMAT"},
    {"height": 240, "code": "240p", "label": "Ukuran Ringan (240p)", "badge": "RINGAN"},
    {"height": 144, "code": "144p", "label": "Ultra Hemat (144p)", "badge": "MINI"},
]

STANDARD_AUDIO_QUALITIES = [
    {"bitrate": "320", "code": "320k", "label": "MP3 Studio HQ (320 kbps)", "badge": "STUDIO HQ"},
    {"bitrate": "256", "code": "256k", "label": "MP3 Sangat Tinggi (256 kbps)", "badge": "VERY HIGH"},
    {"bitrate": "192", "code": "192k", "label": "MP3 Standar (192 kbps)", "badge": "STANDAR"},
    {"bitrate": "128", "code": "128k", "label": "MP3 Hemat Ruang (128 kbps)", "badge": "HEMAT"},
]


def cleanup_downloader_temp(max_age_seconds: int = 86400):
    """Membersihkan berkas unduhan yang lebih lama dari max_age_seconds (default 24 jam) serta part lama."""
    now = time.time()
    try:
        if not DOWNLOADER_DIR.exists():
            DOWNLOADER_DIR.mkdir(parents=True, exist_ok=True)
            return
        for f in DOWNLOADER_DIR.iterdir():
            if f.is_file():
                try:
                    # File part atau temp yang macet lebih dari 30 menit langsung dibersihkan
                    is_temp = f.name.endswith(".part") or f.name.endswith(".ytdl") or f.name.endswith(".temp") or ".temp." in f.name
                    age_threshold = 1800 if is_temp else max_age_seconds
                    if now - f.stat().st_mtime > age_threshold:
                        f.unlink()
                except Exception:
                    pass
    except Exception as e:
        logger.warning(f"Gagal melakukan cleanup_downloader_temp: {e}")


def format_bytes(size: Optional[int]) -> str:
    """Format ukuran bita ke format B, KB, MB, GB yang rapi."""
    if size is None or size < 0:
        return "Otomatis"
    if size == 0:
        return "0 B"
    size = int(size)
    if size < 1024:
        return f"{size} B"
    elif size < 1024 * 1024:
        return f"{round(size / 1024, 1)} KB"
    elif size < 1024 * 1024 * 1024:
        return f"{round(size / (1024 * 1024), 2)} MB"
    else:
        return f"{round(size / (1024 * 1024 * 1024), 2)} GB"


def format_duration(seconds: Optional[int]) -> str:
    """Format durasi detik ke MM:SS atau HH:MM:SS."""
    if not seconds or seconds < 0:
        return "00:00"
    seconds = int(seconds)
    m, s = divmod(seconds, 60)
    h, m = divmod(m, 60)
    if h > 0:
        return f"{h:02d}:{m:02d}:{s:02d}"
    return f"{m:02d}:{s:02d}"


def format_speed(speed_bytes: Optional[float]) -> str:
    """Format kecepatan download bytes/sec."""
    if not speed_bytes or speed_bytes <= 0:
        return "0 KB/s"
    if speed_bytes < 1024 * 1024:
        return f"{round(speed_bytes / 1024, 1)} KB/s"
    return f"{round(speed_bytes / (1024 * 1024), 2)} MB/s"


def format_eta(eta_seconds: Optional[int]) -> str:
    """Format perkiraan waktu selesai."""
    if not eta_seconds or eta_seconds < 0:
        return ""
    if eta_seconds < 60:
        return f"{eta_seconds}d"
    m, s = divmod(eta_seconds, 60)
    return f"{m}m {s}d"


def extract_url_from_text(text: str) -> Optional[str]:
    """Mengambil URL pertama yang valid dari teks (misal dari pesan paste lengkap)."""
    if not text:
        return None
    text = text.strip()
    # 1. Cari URL standar dengan http:// atau https://
    match = re.search(r"https?://[^\s]+", text)
    if match:
        return match.group(0).rstrip(").,]>\"'")

    # 2. Cari domain populer yang sering dipaste tanpa protokol
    pattern = r"(?:[a-zA-Z0-9-]+\.)+(?:com|org|net|me|be|co|tv|app|io|it|gl|ly|net)(?:/[^\s]*)?"
    match_domain = re.search(pattern, text)
    if match_domain:
        raw_url = match_domain.group(0).rstrip(").,]>\"'")
        return f"https://{raw_url}"

    return None


def detect_platform(url: str) -> Dict[str, Any]:
    """Mendeteksi platform media sosial dari URL link secara akurat berbasis nama domain."""
    extracted = extract_url_from_text(url)
    u = (extracted or url or "").strip().lower()
    try:
        parsed = urllib.parse.urlparse(u if "://" in u else f"https://{u}")
        netloc = parsed.netloc.lower().split(":")[0]
        path = parsed.path.lower()
    except Exception:
        netloc = u
        path = ""

    if netloc.endswith("youtube.com") or netloc.endswith("youtu.be"):
        is_shorts = "shorts" in path or "shorts" in u
        return {
            "id": "youtube",
            "name": "YouTube Shorts" if is_shorts else "YouTube",
            "color": "#FF0000",
            "bg_gradient": "from-red-600 to-rose-700",
            "badge": "YOUTUBE",
            "icon": "youtube",
            "is_short": is_shorts,
        }
    elif netloc.endswith("instagram.com") or netloc.endswith("instagr.am"):
        is_reel = "/reel/" in path or "/reels/" in path or "/share/reel/" in path or "/share/r/" in path
        return {
            "id": "instagram",
            "name": "Instagram Reels" if is_reel else "Instagram",
            "color": "#E1306C",
            "bg_gradient": "from-pink-600 via-rose-500 to-amber-500",
            "badge": "INSTAGRAM",
            "icon": "instagram",
            "is_short": is_reel,
        }
    elif netloc.endswith("tiktok.com") or netloc.endswith("douyin.com"):
        return {
            "id": "tiktok",
            "name": "TikTok Video",
            "color": "#00F2FE",
            "bg_gradient": "from-neutral-900 via-cyan-900 to-pink-900",
            "badge": "TIKTOK",
            "icon": "tiktok",
            "is_short": True,
        }
    elif netloc.endswith("facebook.com") or netloc.endswith("fb.watch") or netloc.endswith("fb.com") or netloc == "fb.me":
        is_reel = "reel" in path or "reel" in u
        return {
            "id": "facebook",
            "name": "Facebook Reels" if is_reel else "Facebook Video",
            "color": "#1877F2",
            "bg_gradient": "from-blue-600 to-indigo-700",
            "badge": "FACEBOOK",
            "icon": "facebook",
            "is_short": is_reel,
        }
    elif netloc.endswith("twitter.com") or netloc == "x.com" or netloc.endswith(".x.com") or netloc == "t.co":
        return {
            "id": "twitter",
            "name": "X / Twitter",
            "color": "#1DA1F2",
            "bg_gradient": "from-neutral-800 to-neutral-950",
            "badge": "X / TWITTER",
            "icon": "twitter",
            "is_short": False,
        }
    elif netloc.endswith("threads.net") or netloc == "threads.com" or netloc.endswith(".threads.com"):
        return {
            "id": "threads",
            "name": "Threads",
            "color": "#000000",
            "bg_gradient": "from-neutral-900 to-neutral-950",
            "badge": "THREADS",
            "icon": "threads",
            "is_short": False,
        }
    elif netloc.endswith("pinterest.com") or netloc.endswith("pin.it"):
        return {
            "id": "pinterest",
            "name": "Pinterest",
            "color": "#E60023",
            "bg_gradient": "from-red-600 to-rose-800",
            "badge": "PINTEREST",
            "icon": "pinterest",
            "is_short": False,
        }
    elif netloc.endswith("reddit.com") or netloc.endswith("redd.it"):
        return {
            "id": "reddit",
            "name": "Reddit",
            "color": "#FF4500",
            "bg_gradient": "from-orange-600 to-red-600",
            "badge": "REDDIT",
            "icon": "reddit",
            "is_short": False,
        }
    elif netloc.endswith("soundcloud.com"):
        return {
            "id": "soundcloud",
            "name": "SoundCloud",
            "color": "#FF5500",
            "bg_gradient": "from-orange-500 to-amber-600",
            "badge": "SOUNDCLOUD",
            "icon": "music",
            "is_short": False,
        }
    elif netloc.endswith("bilibili.com") or netloc.endswith("b23.tv"):
        return {
            "id": "bilibili",
            "name": "Bilibili",
            "color": "#00AEEC",
            "bg_gradient": "from-cyan-500 to-blue-600",
            "badge": "BILIBILI",
            "icon": "video",
            "is_short": False,
        }
    elif netloc.endswith("vimeo.com"):
        return {
            "id": "vimeo",
            "name": "Vimeo",
            "color": "#1AB7EA",
            "bg_gradient": "from-sky-500 to-blue-700",
            "badge": "VIMEO",
            "icon": "video",
            "is_short": False,
        }
    elif netloc.endswith("dailymotion.com") or netloc.endswith("dai.ly"):
        return {
            "id": "dailymotion",
            "name": "Dailymotion",
            "color": "#0066DC",
            "bg_gradient": "from-blue-700 to-sky-600",
            "badge": "DAILYMOTION",
            "icon": "video",
            "is_short": False,
        }
    elif netloc.endswith("twitch.tv"):
        return {
            "id": "twitch",
            "name": "Twitch Clip",
            "color": "#9146FF",
            "bg_gradient": "from-purple-600 to-violet-800",
            "badge": "TWITCH",
            "icon": "video",
            "is_short": False,
        }
    elif netloc.endswith("snackvideo.com") or netloc.endswith("sck.io"):
        return {
            "id": "snackvideo",
            "name": "SnackVideo",
            "color": "#FFDE00",
            "bg_gradient": "from-amber-500 to-yellow-600",
            "badge": "SNACKVIDEO",
            "icon": "tiktok",
            "is_short": True,
        }
    else:
        return {
            "id": "generic",
            "name": "Media Sosial / Web",
            "color": "#6366F1",
            "bg_gradient": "from-indigo-600 to-purple-700",
            "badge": "UNIVERSAL",
            "icon": "globe",
            "is_short": False,
        }


def sync_browser_cookies() -> bool:
    """
    Sinkronisasi otomatis cookies media sosial dari peramban sistem (Firefox/Chrome)
    ke modules/downloader/cookies.txt untuk melewati pembatasan login dan rate-limit platform.
    """
    with _COOKIE_SYNC_LOCK:
        try:
            browsers = ["firefox", "chrome", "chromium", "brave", "edge"]
            social_domains = (
                "instagram.com", "facebook.com", "fbcdn.net", "threads.net",
                "twitter.com", "x.com", "tiktok.com", "douyin.com", "youtube.com"
            )
            for browser in browsers:
                try:
                    temp_cookie_path = MODULE_DIR / f"_temp_cookies_{browser}.txt"
                    ydl_sync_opts = {
                        "quiet": True,
                        "no_warnings": True,
                        "cookiesfrombrowser": (browser, None, None, None),
                        "cookiefile": str(temp_cookie_path),
                    }
                    with yt_dlp.YoutubeDL(ydl_sync_opts) as ydl:
                        ydl.cookiejar.save(str(temp_cookie_path), ignore_discard=True, ignore_expires=True)

                    if temp_cookie_path.exists() and temp_cookie_path.stat().st_size > 0:
                        raw_lines = temp_cookie_path.read_text(encoding="utf-8", errors="ignore").splitlines()
                        filtered = []
                        for l in raw_lines:
                            if l.startswith("# Netscape") or l.startswith("# HTTP") or l.startswith("# This file"):
                                filtered.append(l)
                            elif l.startswith("#") and not l.startswith("#HttpOnly_"):
                                continue
                            elif any(d in l for d in social_domains):
                                filtered.append(l)

                        if len(filtered) > 2:
                            COOKIES_FILE.write_text("\n".join(filtered) + "\n", encoding="utf-8")
                            try:
                                temp_cookie_path.unlink()
                            except Exception:
                                pass
                            logger.info(f"Berhasil sinkronisasi {len(filtered)} cookies media sosial dari '{browser}' ke {COOKIES_FILE.name}")
                            return True
                    if temp_cookie_path.exists():
                        temp_cookie_path.unlink()
                except Exception as e_br:
                    logger.debug(f"Percobaan ekstraksi cookies dari {browser} dilewati: {e_br}")
        except Exception as e:
            logger.warning(f"Gagal melakukan sync_browser_cookies: {e}")
        return False


def normalize_media_url(url: str) -> str:
    """Normalisasi format URL media sosial agar selalu kompatibel dengan extractor."""
    u = (url or "").strip()
    if not u:
        return ""
    if not u.startswith("http://") and not u.startswith("https://"):
        u = f"https://{u}"
    # Normalisasi tautan share Instagram dari aplikasi mobile
    if "instagram.com" in u or "instagr.am" in u:
        u = re.sub(r"instagram\.com/share/reel/", "instagram.com/reel/", u)
        u = re.sub(r"instagram\.com/share/r/", "instagram.com/reel/", u)
        u = re.sub(r"instagram\.com/share/p/", "instagram.com/p/", u)
        u = re.sub(r"instagram\.com/reels/", "instagram.com/reel/", u)
    return u


def get_base_ydl_opts(platform_id: Optional[str] = None) -> Dict[str, Any]:
    """Opsi default yt-dlp yang kompatibel di semua platform media sosial."""
    opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "playlist_items": "1",
        "geo_bypass": True,
        "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    }

    if COOKIES_FILE.exists() and COOKIES_FILE.stat().st_size > 50:
        opts["cookiefile"] = str(COOKIES_FILE)
    else:
        if sync_browser_cookies() and COOKIES_FILE.exists() and COOKIES_FILE.stat().st_size > 50:
            opts["cookiefile"] = str(COOKIES_FILE)

    return opts


def extract_media_info_sync(url: str) -> Dict[str, Any]:
    """
    Menganalisis link media sosial dan mengekstrak metadata:
    judul, thumbnail, pembuat/channel, durasi, dan daftar format video (144p - 4K) serta MP3.
    """
    clean_url = normalize_media_url(extract_url_from_text(url) or url.strip())
    platform_info = detect_platform(clean_url)

    ydl_opts = get_base_ydl_opts(platform_info.get("id"))
    ydl_opts["skip_download"] = True

    info = None
    last_err = None

    for attempt in range(2):
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(clean_url, download=False)
            break
        except Exception as e:
            last_err = e
            err_lower = str(e).lower()
            if attempt == 0:
                if "login" in err_lower or "rate-limit" in err_lower or "unauthorized" in err_lower:
                    logger.info(f"Mendeteksi tantangan autentikasi ({platform_info['name']}), memperbarui cookies otomatis...")
                    if sync_browser_cookies() and COOKIES_FILE.exists():
                        ydl_opts["cookiefile"] = str(COOKIES_FILE)
                        continue
                # Coba fallback satu kali tanpa cookiefile jika cookies ditolak oleh platform
                if "cookiefile" in ydl_opts:
                    ydl_opts.pop("cookiefile", None)
                    continue
            break

    if not info:
        logger.error(f"Gagal ekstrak metadata yt-dlp untuk '{clean_url}': {last_err}")
        err_msg = str(last_err)
        err_lower = err_msg.lower()
        if "private video" in err_lower or ("login" in err_lower and "private" in err_lower):
            friendly = "Konten bersifat privat atau memerlukan autentikasi login khusus dari pemilik akun."
        elif "rate-limit" in err_lower or "login" in err_lower or "sign in" in err_lower or "blocked" in err_lower:
            friendly = f"Akses ke tautan {platform_info['name']} dibatasi oleh platform (rate-limit / autentikasi). Silakan coba beberapa saat lagi."
        elif "unavailable" in err_lower or "not found" in err_lower or "removed" in err_lower:
            friendly = "Konten tidak ditemukan atau video telah dihapus oleh pemiliknya."
        elif "copyright" in err_lower:
            friendly = "Konten tidak dapat diunduh karena kebijakan hak cipta."
        elif "unsupported url" in err_lower:
            friendly = "Format tautan tidak didukung. Harap periksa kembali tautan yang dimasukkan."
        else:
            friendly = f"Gagal membaca informasi tautan: {err_msg[:120]}"
        raise ValueError(friendly)

    # Tangani playlist jika URL berupa daftar konten (ambil item pertama secara instan)
    if info.get("_type") == "playlist" or "entries" in info:
        first_entry = next((e for e in info.get("entries", []) if e), None)
        if first_entry:
            info = first_entry
        else:
            raise ValueError("Tautan playlist kosong atau tidak memiliki video yang dapat diunduh.")

    raw_title = info.get("title") or info.get("description") or "Video Media Sosial"
    clean_title = " ".join(raw_title.split())
    if len(clean_title) > 90:
        title = clean_title[:87] + "..."
    else:
        title = clean_title

    video_id = info.get("id") or uuid.uuid4().hex[:8]
    uploader = info.get("uploader") or info.get("channel") or info.get("creator") or platform_info["name"]
    duration = info.get("duration") or 0
    thumbnail = info.get("thumbnail") or ""
    webpage_url = info.get("webpage_url") or clean_url

    formats = info.get("formats") or []

    # Deteksi ukuran stream audio terbaik untuk kalkulasi akurat pada video terpisah (adaptive streams)
    best_audio_size = max(
        [
            f.get("filesize") or f.get("filesize_approx") or 0
            for f in formats
            if f.get("acodec") and f.get("acodec") != "none" and (not f.get("vcodec") or f.get("vcodec") == "none")
        ]
        or [0]
    )

    # Deteksi tinggi/resolusi video asli yang tersedia di format list
    available_heights = set()
    height_to_format = {}
    for f in formats:
        h = f.get("height")
        w = f.get("width")
        vcodec = f.get("vcodec")
        if h and vcodec and vcodec != "none":
            int_h = int(h)
            int_w = int(w) if w else int_h
            # Untuk video portrait (Shorts/Reels/TikTok), acuan resolusi standar adalah sisi pendeknya (min(w, h))
            effective_h = min(int_w, int_h)
            available_heights.add(effective_h)
            cur_size = f.get("filesize") or f.get("filesize_approx") or 0
            prev_f = height_to_format.get(effective_h)
            prev_size = (prev_f.get("filesize") or prev_f.get("filesize_approx") or 0) if prev_f else 0
            if effective_h not in height_to_format or cur_size > prev_size:
                height_to_format[effective_h] = f

    # Fallback resolusi jika format list tidak memuat info terpisah (seperti TikTok / IG Reels)
    if not available_heights:
        direct_h = info.get("height")
        direct_w = info.get("width")
        if direct_h:
            eff = min(int(direct_w or direct_h), int(direct_h))
            available_heights.add(eff)
            max_height = eff
        else:
            max_height = 720
    else:
        max_height = max(available_heights)

    # Susun pilihan resolusi Video (MP4)
    video_options = []

    # 1. Pilihan "Kualitas Terbaik" (Best Native)
    best_size = None
    if available_heights:
        best_f = height_to_format.get(max_height)
        if best_f:
            best_size = best_f.get("filesize") or best_f.get("filesize_approx") or 0
            if best_f.get("acodec") == "none" and best_audio_size > 0:
                best_size += best_audio_size
    if not best_size and duration > 0:
        est_bitrate = {
            2160: 15_000_000, 1440: 8_000_000, 1080: 3_500_000,
            720: 1_800_000, 480: 800_000, 360: 450_000, 240: 250_000, 144: 150_000
        }.get(max_height, 1_800_000)
        best_size = int((duration * est_bitrate) / 8)

    video_options.append({
        "code": "best",
        "height": max_height,
        "label": f"Kualitas Asli Terbaik ({max_height}p)",
        "badge": "TERBAIK",
        "filesize": format_bytes(best_size),
        "is_recommended": True,
    })

    # 2. Tambahkan pilihan resolusi standard (2160p s/d 144p yang lebih rendah dari max_height agar tidak duplikat)
    for res in STANDARD_RESOLUTIONS:
        h = res["height"]
        if h < max_height:
            matched_f = height_to_format.get(h)
            est_size = None
            if matched_f:
                est_size = matched_f.get("filesize") or matched_f.get("filesize_approx")
                if est_size and matched_f.get("acodec") == "none" and best_audio_size > 0:
                    est_size += best_audio_size
            elif duration > 0:
                est_bitrate = {
                    2160: 15_000_000, 1440: 8_000_000, 1080: 3_500_000,
                    720: 1_800_000, 480: 800_000, 360: 450_000, 240: 250_000, 144: 150_000
                }.get(h, 1_000_000)
                est_size = int((duration * est_bitrate) / 8)

            video_options.append({
                "code": res["code"],
                "height": h,
                "label": res["label"],
                "badge": res["badge"],
                "filesize": format_bytes(est_size),
                "is_recommended": False,
            })

    # Susun pilihan Audio (MP3)
    audio_options = []
    for aud in STANDARD_AUDIO_QUALITIES:
        aud_bitrate_kbps = int(aud["bitrate"])
        aud_est_size = int(duration * aud_bitrate_kbps * 1000 / 8) if duration > 0 else None
        audio_options.append({
            "code": aud["code"],
            "bitrate": aud["bitrate"],
            "label": aud["label"],
            "badge": aud["badge"],
            "filesize": format_bytes(aud_est_size),
            "ext": "mp3",
            "is_recommended": (aud["code"] == "320k"),
        })

    return {
        "status": "success",
        "id": video_id,
        "title": title,
        "thumbnail": thumbnail,
        "uploader": uploader,
        "duration": duration,
        "duration_str": format_duration(duration),
        "url": clean_url,
        "webpage_url": webpage_url,
        "platform": platform_info,
        "video_formats": video_options,
        "audio_formats": audio_options,
    }


def _ensure_universal_compatibility(input_path: Path, target_height: Optional[int] = None) -> Path:
    """
    Memastikan berkas video MP4 kompatibel 100% di semua perangkat termasuk:
    - iPhone (iOS Safari, Apple Photos, iOS Files app, QuickTime)
    - Android, Mac, Windows, Linux, Telegram WebApp & in-app players.

    Syarat mutlak kompatibilitas Apple iOS / iPhone:
    1. Video Codec: H.264 (AVC) profile High, level <= 4.2
    2. Pixel Format: 8-bit yuv420p (bukan 10-bit yuv420p10le atau non-standard)
    3. Dimensi genap (divisible by 2) mutlak agar tidak crash di libx264
    4. Audio Codec: AAC (LC) atau MP3 (bukan Opus/Vorbis)
    5. FastStart: moov atom dipindah ke awal berkas (-movflags +faststart)
    6. Downscaling cerdas untuk portrait (Reels/TikTok/Shorts) maupun landscape jika resolusi melebihi target
    """
    try:
        cmd_probe = [
            "ffprobe", "-v", "error",
            "-show_entries", "stream=codec_type,codec_name,pix_fmt,width,height",
            "-of", "json",
            str(input_path)
        ]
        probe_out = subprocess.check_output(cmd_probe, stderr=subprocess.DEVNULL, text=True)
        data = json.loads(probe_out)
        streams = data.get("streams", [])
        v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
        a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

        if not v_stream:
            return input_path

        vcodec = v_stream.get("codec_name", "").lower()
        pix_fmt = v_stream.get("pix_fmt", "").lower()
        actual_w = int(v_stream.get("width") or 0)
        actual_h = int(v_stream.get("height") or 0)
        acodec = a_stream.get("codec_name", "").lower() if a_stream else ""

        # iPhone (dan iOS pada umumnya) TIDAK BISA memutar AV1 (av01) atau VP9 di MP4
        # Standar universal mutlak adalah H.264 (avc1) dengan yuv420p
        needs_vcodec = (vcodec != "h264") or (pix_fmt != "yuv420p")

        # Audio di iOS AVPlayer harus AAC atau MP3 (bukan Opus)
        needs_acodec = bool(a_stream and acodec not in ["aac", "mp3"])

        # Evaluasi downscaling
        needs_downscale = False
        vf_filter = None
        if target_height and actual_w > 0 and actual_h > 0:
            is_portrait = actual_h > actual_w
            actual_res = actual_w if is_portrait else actual_h
            if actual_res > target_height + 16:
                needs_downscale = True
                if is_portrait:
                    vf_filter = f"scale={target_height}:trunc(ow/a/2)*2"
                else:
                    vf_filter = f"scale=trunc(oh*a/2)*2:{target_height}"

        # Pastikan dimensi genap untuk libx264 jika transcode diperlukan tapi tanpa downscale
        if (needs_vcodec or needs_downscale) and not vf_filter:
            if actual_w % 2 != 0 or actual_h % 2 != 0:
                vf_filter = "scale=trunc(iw/2)*2:trunc(ih/2)*2"

        scaled_path = input_path.parent / f"{input_path.stem}_compat.mp4"

        cmd_ffmpeg = ["ffmpeg", "-y", "-i", str(input_path)]
        if vf_filter:
            cmd_ffmpeg.extend(["-vf", vf_filter])

        if needs_vcodec or needs_downscale:
            crf = 26 if (target_height and target_height <= 360) else 22
            cmd_ffmpeg.extend([
                "-c:v", "libx264",
                "-profile:v", "high",
                "-level:v", "4.1",
                "-pix_fmt", "yuv420p",
                "-preset", "faster",
                "-crf", str(crf),
            ])
        else:
            cmd_ffmpeg.extend(["-c:v", "copy"])

        if a_stream:
            if needs_acodec:
                cmd_ffmpeg.extend(["-c:a", "aac", "-b:a", "128k"])
            else:
                cmd_ffmpeg.extend(["-c:a", "copy"])

        cmd_ffmpeg.extend(["-movflags", "+faststart", str(scaled_path)])

        logger.info(f"Mengoptimalkan kompatibilitas universal (vcodec={vcodec}->h264, acodec={acodec}->aac, faststart=True): {input_path.name}")
        subprocess.run(cmd_ffmpeg, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        if scaled_path.exists() and scaled_path.stat().st_size > 0:
            try:
                input_path.unlink()
            except Exception:
                pass
            return scaled_path

    except Exception as e:
        logger.warning(f"Optimasi kompatibilitas universal video gagal/dilewati: {e}")

    return input_path


def download_media_sync(
    url: str,
    format_type: str = "mp4",
    quality: str = "720p",
    progress_hook = None,
    postprocessor_hook = None,
) -> Tuple[bool, Optional[str], Dict[str, Any]]:
    """
    Mengunduh media sosial secara sinkron ke folder DOWNLOADER_DIR.
    format_type: 'mp4' atau 'mp3'
    quality: '144p', '240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', 'best', '320k', dll.
    """
    clean_url = normalize_media_url(extract_url_from_text(url) or url.strip())
    platform_info = detect_platform(clean_url)

    # Bersihkan berkas lama yang usang
    cleanup_downloader_temp(max_age_seconds=86400)

    # Siapkan prefix nama berkas yang bersih dan unik
    safe_uid = uuid.uuid4().hex[:8]
    timestamp = int(time.time())
    file_stem = f"shedap_dl_{safe_uid}_{timestamp}"

    ydl_opts = get_base_ydl_opts(platform_info.get("id"))
    if progress_hook:
        ydl_opts["progress_hooks"] = [progress_hook]
    if postprocessor_hook:
        ydl_opts["postprocessor_hooks"] = [postprocessor_hook]

    target_height = None
    if format_type == "mp4":
        if "p" in quality:
            try:
                target_height = int(quality.replace("p", ""))
            except ValueError:
                target_height = 720

        out_template = str(DOWNLOADER_DIR / f"{file_stem}.%(ext)s")
        ydl_opts["outtmpl"] = out_template
        ydl_opts["merge_output_format"] = "mp4"

        # Format selector akurat:
        # Jika user memilih kualitas tertentu (misal 1080p, 1440p, 4K), ambil resolusi tersebut
        # Jika format AVC tersedia di resolusi tersebut, pakai AVC. Jika tidak, ambil resolusi tertinggi yang sesuai lalu ffmpeg transcode.
        if target_height:
            ydl_opts["format"] = (
                f"bestvideo[height={target_height}][vcodec^=avc]+bestaudio[acodec^=mp4a]/"
                f"bestvideo[height={target_height}][vcodec^=avc]+bestaudio/"
                f"bestvideo[height={target_height}]+bestaudio/"
                f"bestvideo[width={target_height}]+bestaudio/"
                f"bestvideo[height<={target_height}]+bestaudio/"
                f"bestvideo[width<={target_height}]+bestaudio/"
                f"best[height<={target_height}]/"
                f"best[width<={target_height}]/"
                f"bestvideo+bestaudio/best"
            )
        else:
            # Pilihan "Kualitas Asli Terbaik" (best)
            ydl_opts["format"] = "bestvideo+bestaudio/best"

    elif format_type == "mp3":
        bitrate = quality.replace("k", "") if "k" in quality else "320"
        if bitrate not in ["128", "192", "256", "320"]:
            bitrate = "320"

        out_template = str(DOWNLOADER_DIR / f"{file_stem}.%(ext)s")
        ydl_opts["outtmpl"] = out_template
        ydl_opts["format"] = "bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/best"
        ydl_opts["postprocessors"] = [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": bitrate,
            },
            {
                "key": "FFmpegMetadata",
                "add_metadata": True,
            },
        ]
    else:
        raise ValueError(f"Tipe format '{format_type}' tidak didukung. Gunakan 'mp4' atau 'mp3'.")

    info = None
    for attempt in range(2):
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(clean_url, download=True)
            break
        except Exception as e:
            err_lower = str(e).lower()
            if attempt == 0:
                if "login" in err_lower or "rate-limit" in err_lower or "unauthorized" in err_lower:
                    logger.info(f"Mendeteksi kendala autentikasi saat unduh ({platform_info['name']}), memperbarui cookies...")
                    if sync_browser_cookies() and COOKIES_FILE.exists():
                        ydl_opts["cookiefile"] = str(COOKIES_FILE)
                        continue
                if "cookiefile" in ydl_opts:
                    ydl_opts.pop("cookiefile", None)
                    continue
            logger.error(f"Error yt-dlp saat mengunduh '{clean_url}': {e}", exc_info=True)
            err_str = str(e)
            if "unable to obtain file audio codec with ffprobe" in err_lower or "does not contain any stream" in err_lower:
                user_msg = "Video ini tidak memiliki trek audio (video bisu/tanpa suara). Silakan pilih format Video (MP4) untuk mengunduh."
            elif "rate-limit" in err_lower or "login" in err_lower or "blocked" in err_lower:
                user_msg = f"Akses ke tautan {platform_info['name']} memerlukan autentikasi login atau dibatasi oleh platform."
            else:
                user_msg = f"Gagal mengunduh: {err_str[:120]}"
            return False, None, {"status": "error", "message": user_msg}

    # Cari berkas hasil unduhan di DOWNLOADER_DIR (abaikan file .part, .ytdl, dan file metadata/gambar)
    expected_ext = "mp3" if format_type == "mp3" else "mp4"
    matching_files = [
        f for f in DOWNLOADER_DIR.glob(f"{file_stem}*.{expected_ext}")
        if not f.name.endswith(".part") and not f.name.endswith(".ytdl") and not f.name.endswith(".temp")
    ]
    if not matching_files:
        # Fallback cari file media dengan stem tersebut selain part/thumbnail
        valid_media_exts = {".mp4", ".mkv", ".webm", ".mov", ".avi", ".flv", ".mp3", ".m4a", ".aac", ".ogg", ".opus", ".wav"}
        all_stem_files = [
            f for f in DOWNLOADER_DIR.glob(f"{file_stem}*")
            if not f.name.endswith(".part") and not f.name.endswith(".ytdl") and not f.name.endswith(".temp")
            and f.suffix.lower() in valid_media_exts
        ]
        if all_stem_files:
            matching_files = all_stem_files
        else:
            return False, None, {"status": "error", "message": "Berkas tidak ditemukan setelah proses pengunduhan selesai."}

    final_path = matching_files[0]

    # Pastikan video MP4 memenuhi standar kompatibilitas mutlak (H.264 High 4.1 + AAC + yuv420p + faststart)
    if format_type == "mp4":
        final_path = _ensure_universal_compatibility(final_path, target_height)
    elif format_type == "mp3" and final_path.suffix.lower() != ".mp3":
        # Pastikan output mp3 selalu berekstensi .mp3 yang valid via ffmpeg jika postprocessor terlewati
        try:
            converted_mp3 = final_path.parent / f"{final_path.stem}.mp3"
            cmd_mp3 = ["ffmpeg", "-y", "-i", str(final_path), "-vn", "-c:a", "libmp3lame", "-b:a", f"{bitrate}k", str(converted_mp3)]
            subprocess.run(cmd_mp3, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
            if converted_mp3.exists() and converted_mp3.stat().st_size > 0:
                try:
                    final_path.unlink()
                except Exception:
                    pass
                final_path = converted_mp3
        except Exception as e_mp3:
            logger.warning(f"Fallback transcode mp3 gagal: {e_mp3}")

    raw_title = info.get("title") or info.get("description") or "Media Sosial"
    clean_title = " ".join(raw_title.split())
    if len(clean_title) > 90:
        short_title = clean_title[:87] + "..."
    else:
        short_title = clean_title

    # Buat nama berkas yang aman dan bersahabat untuk disimpan di HP/Komputer pengguna
    safe_name = re.sub(r'[\\/*?:"<>|]', "", clean_title).strip()
    safe_name = re.sub(r'\s+', " ", safe_name)[:80].strip().rstrip(". ") or "media"
    
    out_ext = final_path.suffix.lower().lstrip(".") or format_type
    friendly_filename = f"{safe_name}.{out_ext}"

    duration = info.get("duration") or 0
    thumbnail = info.get("thumbnail") or ""
    uploader = info.get("uploader") or info.get("channel") or platform_info["name"]
    filesize = final_path.stat().st_size if final_path.exists() else 0

    download_query = urllib.parse.urlencode({"name": friendly_filename})
    download_url = f"/file/{final_path.name}?{download_query}"

    result_meta = {
        "status": "success",
        "filename": final_path.name,
        "friendly_filename": friendly_filename,
        "download_url": download_url,
        "filesize": format_bytes(filesize),
        "filesize_bytes": filesize,
        "title": short_title,
        "uploader": uploader,
        "duration": duration,
        "duration_str": format_duration(duration),
        "thumbnail": thumbnail,
        "format": format_type,
        "quality": quality,
        "platform": platform_info,
    }

    return True, str(final_path), result_meta


def _run_download_task_worker(task_id: str, url: str, format_type: str, quality: str):
    """Worker thread untuk proses unduhan di latar belakang dengan tracking persentase progres realtime."""
    with _TASK_LOCK:
        TASK_REGISTRY[task_id] = {
            "status": "downloading",
            "percent": 0.0,
            "speed": "0 KB/s",
            "eta": "",
            "message": "Menghubungkan ke server media sosial...",
            "result": None,
            "created_at": time.time(),
        }

    max_pct = [0.0]
    stream_count = [0]

    def progress_hook(d):
        status = d.get("status")
        if status == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            downloaded = d.get("downloaded_bytes") or 0

            if total > 0:
                current_stream_pct = (downloaded / total * 100)
                if format_type == "mp3":
                    # Single audio stream: 0 - 92%
                    overall_pct = current_stream_pct * 0.92
                else:
                    # Multi-stream (video stream 0-75%, audio stream 75-92%) atau single stream (0-92%)
                    if stream_count[0] == 0:
                        overall_pct = current_stream_pct * 0.75
                    else:
                        overall_pct = 75.0 + (current_stream_pct * 0.17)
                pct = round(max(max_pct[0], min(overall_pct, 92.0)), 1)
            else:
                # Estimasi berbasis bita terunduh jika Content-Length tidak disediakan
                mb_dl = downloaded / (1024 * 1024)
                simulated = 10.0 + (mb_dl * 4.0)
                pct = round(max(max_pct[0], min(simulated, 85.0)), 1)

            max_pct[0] = pct

            spd = format_speed(d.get("speed"))
            eta_str = format_eta(d.get("eta"))
            dl_str = format_bytes(downloaded)
            msg = f"Mengunduh... {dl_str} ({pct}%)" if total <= 0 else f"Mengunduh stream... {pct}%"
            with _TASK_LOCK:
                if task_id in TASK_REGISTRY:
                    TASK_REGISTRY[task_id]["status"] = "downloading"
                    TASK_REGISTRY[task_id]["percent"] = pct
                    TASK_REGISTRY[task_id]["speed"] = spd
                    TASK_REGISTRY[task_id]["eta"] = eta_str
                    TASK_REGISTRY[task_id]["message"] = msg
        elif status == "finished":
            stream_count[0] += 1
            pct = round(max(max_pct[0], 92.0 if stream_count[0] >= 2 or format_type == "mp3" else 75.0), 1)
            max_pct[0] = pct
            with _TASK_LOCK:
                if task_id in TASK_REGISTRY:
                    TASK_REGISTRY[task_id]["status"] = "processing"
                    TASK_REGISTRY[task_id]["percent"] = pct
                    TASK_REGISTRY[task_id]["message"] = "Memproses berkas unduhan..."

    def postprocessor_hook(d):
        status = d.get("status")
        if status in ["started", "processing"]:
            pct = round(max(max_pct[0], 95.0), 1)
            max_pct[0] = pct
            with _TASK_LOCK:
                if task_id in TASK_REGISTRY:
                    TASK_REGISTRY[task_id]["status"] = "processing"
                    TASK_REGISTRY[task_id]["percent"] = pct
                    TASK_REGISTRY[task_id]["message"] = "Menggabungkan format video/audio dengan FFmpeg..."

    try:
        success, out_path, meta = download_media_sync(
            url=url,
            format_type=format_type,
            quality=quality,
            progress_hook=progress_hook,
            postprocessor_hook=postprocessor_hook,
        )
        with _TASK_LOCK:
            if not success or not meta or meta.get("status") != "success":
                TASK_REGISTRY[task_id]["status"] = "error"
                TASK_REGISTRY[task_id]["message"] = meta.get("message", "Gagal mengunduh berkas media.")
            else:
                TASK_REGISTRY[task_id]["status"] = "completed"
                TASK_REGISTRY[task_id]["percent"] = 100.0
                TASK_REGISTRY[task_id]["speed"] = ""
                TASK_REGISTRY[task_id]["eta"] = ""
                TASK_REGISTRY[task_id]["message"] = "Pengunduhan berhasil! Berkas siap diunduh."
                TASK_REGISTRY[task_id]["result"] = meta
    except Exception as e:
        logger.error(f"Exception di background worker task '{task_id}': {e}", exc_info=True)
        with _TASK_LOCK:
            TASK_REGISTRY[task_id]["status"] = "error"
            TASK_REGISTRY[task_id]["message"] = f"Kesalahan sistem saat pengunduhan: {str(e)[:120]}"


def start_download_task(url: str, format_type: str = "mp4", quality: str = "720p") -> str:
    """Mendaftarkan task unduhan baru di latar belakang dan mengembalikan task_id unik."""
    task_id = f"dl_{uuid.uuid4().hex[:12]}"
    with _TASK_LOCK:
        now = time.time()
        to_delete = [tid for tid, data in TASK_REGISTRY.items() if now - data.get("created_at", now) > 3600]
        for tid in to_delete:
            del TASK_REGISTRY[tid]

        TASK_REGISTRY[task_id] = {
            "status": "queued",
            "percent": 0.0,
            "speed": "0 KB/s",
            "eta": "",
            "message": "Menyiapkan antrean pengunduhan...",
            "result": None,
            "created_at": time.time(),
        }

    t = threading.Thread(
        target=_run_download_task_worker,
        args=(task_id, url, format_type, quality),
        daemon=True,
    )
    t.start()
    return task_id


def get_task_status(task_id: str) -> Optional[Dict[str, Any]]:
    """Mendapatkan status task unduhan berdasarkan task_id."""
    with _TASK_LOCK:
        data = TASK_REGISTRY.get(task_id)
        if data:
            return dict(data)
    return None
