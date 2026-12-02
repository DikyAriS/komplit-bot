import os
import json
import logging
from pathlib import Path
from typing import Optional, Dict

import requests
from config import BOT_TOKEN, DOWNLOAD_DIR, METADATA_FILE, WEBAPP_URL

logger = logging.getLogger(__name__)

ACTIVE_CHAT_FILE = DOWNLOAD_DIR / "active_chat.json"


def record_active_chat(chat_id: int, user_info: Optional[dict] = None) -> None:
    """Mencatat chat_id pengguna aktif Telegram agar WebApp dapat melempar berkas unduhan ke chat."""
    try:
        data = {
            "chat_id": chat_id,
            "user_info": user_info or {},
        }
        with open(ACTIVE_CHAT_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        logger.debug(f"Active chat Telegram tercatat: {chat_id}")
    except Exception as e:
        logger.warning(f"Gagal mencatat active chat Telegram: {e}")


def get_active_chat_id() -> Optional[int]:
    """Mengambil chat_id Telegram aktif pengguna."""
    # 1. Cek environment jika disetel
    env_chat = os.getenv("TELEGRAM_CHAT_ID") or os.getenv("ADMIN_CHAT_ID")
    if env_chat:
        try:
            return int(env_chat)
        except ValueError:
            pass

    # 2. Cek file active_chat.json
    if ACTIVE_CHAT_FILE.exists():
        try:
            with open(ACTIVE_CHAT_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data.get("chat_id")
        except Exception as e:
            logger.warning(f"Gagal membaca active_chat.json: {e}")
    return None


def _load_meta() -> dict:
    if METADATA_FILE.exists():
        try:
            with open(METADATA_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}


def _save_meta(meta: dict) -> None:
    try:
        with open(METADATA_FILE, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
    except Exception as e:
        logger.warning(f"Gagal menyimpan metadata: {e}")


def send_downloaded_audio_to_telegram(video_id: str, chat_id: Optional[int] = None) -> Optional[int]:
    """
    Mengirimkan berkas audio MP3 320kbps dari folder downloads/ ke ruang chat Telegram.
    Mencatat message_id ke metadata.json untuk mekanisme Skenario A (Smart Sync 1:1).
    """
    if not chat_id:
        chat_id = get_active_chat_id()

    if not chat_id:
        logger.warning(f"Tidak ada chat_id aktif. Lewati pengiriman Telegram untuk video_id: {video_id}.")
        return None

    meta_all = _load_meta()
    song_meta = meta_all.get(video_id, {})

    # Cari berkas audio fisik
    audio_path = None
    for ext in [".mp3", ".m4a", ".opus", ".ogg", ".wav", ".flac"]:
        p = DOWNLOAD_DIR / f"{video_id}{ext}"
        if p.exists() and p.stat().st_size > 1000:
            audio_path = p
            break

    if not audio_path:
        logger.warning(f"Berkas audio fisik untuk {video_id} tidak ditemukan di {DOWNLOAD_DIR}.")
        return None

    # Cari thumbnail cover
    thumb_path = None
    for t_name in [f"thumb_tg_{video_id}.jpg", f"{video_id}.jpg"]:
        tp = DOWNLOAD_DIR / t_name
        if tp.exists():
            thumb_path = tp
            break

    title = song_meta.get("title") or audio_path.stem
    artist = song_meta.get("artist") or "Studio Music"
    album = song_meta.get("album") or "Shedap Music"
    duration = song_meta.get("duration") or 0
    duration_str = song_meta.get("duration_str") or "--:--"

    caption = (
        "🟢 <b>SPOTIFY • SHEDAP MUSIC</b>\n"
        "<i>Berkas Audio Offline Tersimpan</i>\n\n"
        f"🎵 <b>Judul :</b> <b>{title}</b>\n"
        f"👤 <b>Artis :</b> {artist}\n"
        f"💿 <b>Album :</b> {album}\n"
        f"⚡ <b>Format:</b> <code>320 KBPS CBR HQ</code> · <code>{duration_str}</code>\n"
        f"🟢 <b>Status:</b> <code>Tersimpan di Tab Diunduh &amp; Chatbot</code>\n\n"
        "━━━━━━━━━━━━━━━━━━━━\n"
        "💡 <i>Tersimpan offline di cache chat Telegram HP Anda!</i>"
    )

    reply_markup = {
        "inline_keyboard": [
            [
                {"text": "🟢 BUKA SPOTIFY WEB PLAYER", "web_app": {"url": f"{WEBAPP_URL}?app=music"}}
            ],
            [
                {"text": "📜 Lirik Lagu", "callback_data": f"lyric_vid:{video_id}"},
                {"text": "🗑️ Hapus Unduhan", "callback_data": f"del_dl:{video_id}"}
            ]
        ]
    }

    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendAudio"
    data = {
        "chat_id": chat_id,
        "title": title,
        "performer": artist,
        "duration": int(duration) if duration else 0,
        "caption": caption,
        "parse_mode": "HTML",
        "reply_markup": json.dumps(reply_markup)
    }

    try:
        files = {}
        with open(audio_path, "rb") as af:
            files["audio"] = (f"{artist} - {title}{audio_path.suffix}", af, "audio/mpeg")
            if thumb_path and thumb_path.exists():
                with open(thumb_path, "rb") as tf:
                    files["thumbnail"] = ("thumb.jpg", tf, "image/jpeg")
                    resp = requests.post(url, data=data, files=files, timeout=90)
            else:
                resp = requests.post(url, data=data, files=files, timeout=90)

        res_json = resp.json()
        if res_json.get("ok"):
            msg_id = res_json["result"]["message_id"]
            logger.info(f"Berhasil melempar lagu {video_id} ke chat {chat_id} (msg_id: {msg_id})")

            # Update metadata
            song_meta["user_downloaded"] = True
            song_meta["tg_chat_id"] = chat_id
            song_meta["tg_message_id"] = msg_id
            meta_all[video_id] = song_meta
            _save_meta(meta_all)
            return msg_id
        else:
            logger.warning(f"Telegram API sendAudio gagal: {res_json}")
    except Exception as e:
        logger.error(f"Error saat mengirim audio ke Telegram {video_id}: {e}", exc_info=True)

    return None


def delete_song_from_telegram(video_id: str) -> bool:
    """Menghapus pesan audio di chat Telegram pengguna (Skenario A)."""
    meta_all = _load_meta()
    song_meta = meta_all.get(video_id, {})
    chat_id = song_meta.get("tg_chat_id")
    msg_id = song_meta.get("tg_message_id")

    if not chat_id or not msg_id:
        return False

    url = f"https://api.telegram.org/bot{BOT_TOKEN}/deleteMessage"
    try:
        resp = requests.post(url, json={"chat_id": chat_id, "message_id": msg_id}, timeout=15)
        res_json = resp.json()
        logger.info(f"Hapus pesan Telegram msg_id {msg_id} chat {chat_id}: {res_json}")
        song_meta.pop("tg_message_id", None)
        meta_all[video_id] = song_meta
        _save_meta(meta_all)
        return res_json.get("ok", False)
    except Exception as e:
        logger.warning(f"Gagal menghapus pesan Telegram {msg_id}: {e}")
        return False


def delete_song_fully(video_id: str) -> dict:
    """
    Menghapus lagu secara menyeluruh:
    1. Hapus pesan audio di Telegram chat jika ada.
    2. Hapus berkas fisik di folder downloads/ (.mp3, .jpg, .lrc, .txt).
    3. Hapus entri dari metadata.json.
    """
    video_id = video_id.strip()

    # 1. Hapus pesan Telegram
    tg_deleted = delete_song_from_telegram(video_id)

    # 2. Hapus berkas fisik di downloads/
    deleted_files = []
    if DOWNLOAD_DIR.exists():
        for ext in [".mp3", ".m4a", ".opus", ".ogg", ".wav", ".flac", ".jpg", ".txt", ".lrc"]:
            p = DOWNLOAD_DIR / f"{video_id}{ext}"
            if p.exists():
                try:
                    p.unlink()
                    deleted_files.append(p.name)
                except Exception as e:
                    logger.warning(f"Gagal menghapus file {p}: {e}")

        # Hapus juga thumbnail khusus telegram jika ada
        t_tg = DOWNLOAD_DIR / f"thumb_tg_{video_id}.jpg"
        if t_tg.exists():
            try:
                t_tg.unlink()
                deleted_files.append(t_tg.name)
            except Exception:
                pass

    # 3. Bersihkan metadata
    meta_all = _load_meta()
    if video_id in meta_all:
        del meta_all[video_id]
        _save_meta(meta_all)

    logger.info(f"Lagu {video_id} dihapus total. Berkas: {deleted_files}, Telegram: {tg_deleted}")
    return {
        "status": "success",
        "id": video_id,
        "deleted_files": deleted_files,
        "telegram_deleted": tg_deleted
    }
