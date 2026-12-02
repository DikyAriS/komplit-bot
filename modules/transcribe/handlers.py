"""
Telegram Bot Handlers untuk Modul Transkrip (Shedap Transcribe)
Menangani perintah /transcribe, penerimaan voice note, audio, video, dan link media.
"""

import os
import io
import re
import uuid
import time
import asyncio
import logging
from pathlib import Path
from typing import Optional
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import (
    app_header,
    card_box,
    section_title,
    divider,
    cta_prompt,
    clean_html,
)
from .constants import (
    TRANSCRIBE_TEMP_DIR,
    SUPPORTED_AUDIO_EXTENSIONS,
    SUPPORTED_VIDEO_EXTENSIONS,
    SUPPORTED_LANGUAGES,
    LANGUAGE_MAP,
)
from .service import (
    extract_audio_with_ffmpeg,
    download_audio_from_url,
    perform_transcription,
    cleanup_transcribe_temp,
)

logger = logging.getLogger("TranscribeHandlers")


async def transcribe_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan panduan perintah /transcribe dan memproses voice note, audio, video, atau tautan."""
    msg = update.message or update.effective_message
    if not msg:
        return

    # Kumpulkan argumen dari context.args atau dari caption
    args_list = list(context.args) if context.args else []
    if not args_list and msg.caption:
        caption_parts = msg.caption.strip().split()
        if caption_parts and caption_parts[0].startswith("/"):
            args_list = caption_parts[1:]

    # Parse parameter bahasa opsional, mode transkripsi, dan URL dari argumen
    target_lang = None
    target_mode = "seimbang"
    url_target = None
    known_langs = {lang["code"] for lang in SUPPORTED_LANGUAGES}
    known_modes = {"cepat", "seimbang", "tepat"}

    for arg in args_list:
        clean_arg = arg.strip()
        if clean_arg.startswith("http://") or clean_arg.startswith("https://"):
            url_target = clean_arg
        elif any(clean_arg.lower().startswith(domain) for domain in ("youtu.be", "youtube.com", "tiktok.com", "instagram.com", "fb.watch", "twitter.com", "x.com", "soundcloud.com", "www.")):
            url_target = f"https://{clean_arg}"
        elif clean_arg.lower() in known_modes:
            target_mode = clean_arg.lower()
        elif clean_arg.lower().startswith("mode="):
            m_val = clean_arg.lower().replace("mode=", "").strip()
            if m_val in known_modes:
                target_mode = m_val
        elif clean_arg.lower() in known_langs:
            target_lang = clean_arg.lower()
        elif clean_arg.lower().startswith("lang="):
            target_lang = clean_arg.lower().replace("lang=", "").strip()

    # 1. Periksa apakah pesan ini atau pesan yang dibalas (reply) berisi berkas media
    target_msg = msg.reply_to_message if msg.reply_to_message else msg
    media_obj = None
    media_name = "Audio"

    if target_msg.voice:
        media_obj = target_msg.voice
        media_name = "Voice Note"
    elif target_msg.video_note:
        media_obj = target_msg.video_note
        media_name = "Video Note"
    elif target_msg.audio:
        media_obj = target_msg.audio
        media_name = target_msg.audio.file_name or "Audio File"
    elif target_msg.video:
        media_obj = target_msg.video
        media_name = target_msg.video.file_name or "Video File"
    elif target_msg.document:
        doc_name = target_msg.document.file_name or ""
        doc_ext = Path(doc_name).suffix.lower()
        if doc_ext in (SUPPORTED_AUDIO_EXTENSIONS | SUPPORTED_VIDEO_EXTENSIONS):
            media_obj = target_msg.document
            media_name = doc_name

    # Jika membalas pesan media, atau pesan saat ini memiliki media dengan caption /transcribe:
    if media_obj and (msg.reply_to_message or msg.caption or (context.args is not None and len(context.args) == 0) or target_lang):
        await process_transcribe_from_telegram_file(update, context, media_obj, media_name, language=target_lang, mode=target_mode)
        return

    # 2. Periksa apakah pesan yang dibalas berisi teks URL
    if not url_target and msg.reply_to_message:
        reply_text = msg.reply_to_message.text or msg.reply_to_message.caption or ""
        url_match = re.search(r"https?://[^\s]+", reply_text)
        if url_match:
            url_target = url_match.group(0).rstrip('.,;)]}>"')
        else:
            domain_match = re.search(r"(?:www\.|(?:youtube|youtu|tiktok|instagram|twitter|x|soundcloud|facebook|fb)\.(?:com|be|watch))[^\s]*", reply_text, re.IGNORECASE)
            if domain_match:
                url_target = f"https://{domain_match.group(0).rstrip('.,;)]}>\"')}"

    # Jika ada target URL valid (dari argumen atau dari pesan yang dibalas):
    if url_target:
        await process_transcribe_from_url(update, context, url_target, language=target_lang, mode=target_mode)
        return

    # 3. Tampilan Panduan & Tombol Mini App jika tidak ada input media langsung
    header = app_header(
        title="SHEDAP TRANSKRIP",
        subtitle="Broadcast & Editorial Speech-to-Text Studio",
        breadcrumb="BERANDA › TRANSKRIP",
        badge_text="STUDIO",
    )

    info_card = card_box(
        "🎙️ <b>Transkrip Suara Otomatis ke Teks & Subtitle</b>\n\n"
        "Ubah rekaman suara, podcast, wawancara, atau video media sosial menjadi teks rapi secara instan.\n\n"
        "⚡ <b>Cara Penggunaan Cepat:</b>\n"
        "• <b>Kirim Voice Note:</b> Balas (reply) pesan suara dengan ketik <code>/transcribe</code>\n"
        "• <b>Kirim Berkas:</b> Unggah file audio/video lalu sertakan caption <code>/transcribe</code>\n"
        "• <b>Kirim Tautan:</b> Ketik <code>/transcribe &lt;link_video/audio&gt;</code> (YouTube, TikTok, Reels, dll)\n"
        "• <b>Pilih Bahasa:</b> Tambahkan kode bahasa, misal: <code>/transcribe en</code> atau <code>/transcribe &lt;link&gt; id</code>\n"
        "• <b>Pilih Mode:</b> Tambahkan mode, misal: <code>/transcribe cepat</code> (Tiny), <code>/transcribe seimbang</code> (Base), atau <code>/transcribe tepat</code> (Medium)\n"
        "• <b>Buka Web App:</b> Sentuh tombol di bawah untuk antarmuka visual studio penuh"
    )

    formats_card = card_box(
        "📄 <b>Format Keluaran Tersedia:</b>\n"
        "• <b>.TXT:</b> Naskah teks utuh dengan paragraf bersih\n"
        "• <b>.SRT:</b> File subtitle standar video dengan penanda waktu\n"
        "• <b>.VTT &amp; .JSON:</b> Tersedia di Web App Studio"
    )

    keyboard = []
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        keyboard.append([
            InlineKeyboardButton(
                "🎙️ BUKA SHEDAP TRANSKRIP",
                web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=transcribe"),
            )
        ])
    keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

    await msg.reply_text(
        f"{header}\n\n{info_card}\n\n{formats_card}\n\n{divider()}\n{cta_prompt('Pilih aksi atau kirimkan audio sekarang:')}",
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )


async def process_transcribe_from_telegram_file(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE,
    media_obj,
    file_title: str,
    language: Optional[str] = None,
    mode: str = "seimbang",
):
    """Mengunduh berkas audio/video dari Telegram dan mentranskripsinya."""
    message = update.message or update.effective_message
    file_size = getattr(media_obj, "file_size", 0) or 0

    # Batas ukuran Telegram bot get_file adalah 20MB
    if file_size > 20 * 1024 * 1024:
        btn = []
        if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
            btn.append([InlineKeyboardButton("🎙️ Buka Shedap Transkrip Web App", web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=transcribe"))])
        await message.reply_text(
            "⚠️ <b>Ukuran Berkas Terlalu Besar (>20MB)</b>\n\n"
            f"Berkas <code>{clean_html(file_title)}</code> berukuran {round(file_size/(1024**2), 1)} MB.\n"
            "Telegram membatasi bot mengunduh langsung berkas di atas 20 MB melalui chat.\n\n"
            "💡 <i>Gunakan Web App Shedap Transkrip untuk memproses berkas hingga 150 MB tanpa batas chat!</i>",
            reply_markup=InlineKeyboardMarkup(btn) if btn else None,
            parse_mode="HTML",
        )
        return

    status_msg = await message.reply_text(
        "⏳ <b>Mengunduh berkas audio dari Telegram...</b>\n<i>Mohon tunggu sebentar...</i>",
        parse_mode="HTML",
    )

    temp_input_path = None
    extracted_audio_path = None
    try:
        tg_file = await media_obj.get_file()
        if hasattr(media_obj, "file_name") and media_obj.file_name and "." in media_obj.file_name:
            ext = Path(media_obj.file_name).suffix.lower()
        elif file_title == "Video Note":
            ext = ".mp4"
        elif file_title == "Voice Note":
            ext = ".ogg"
        elif "." in file_title:
            ext = Path(file_title).suffix.lower()
        else:
            ext = ".mp3"

        temp_input_path = TRANSCRIBE_TEMP_DIR / f"tg_{uuid.uuid4().hex[:10]}{ext}"
        await tg_file.download_to_drive(custom_path=temp_input_path)

        await status_msg.edit_text(
            f"🎙️ <b>Mengekstrak audio & menganalisis ucapan...</b>\n<i>Engine Whisper int8 (Mode: {mode.capitalize()}) sedang bekerja...</i>",
            parse_mode="HTML",
        )

        extracted_audio_path = await asyncio.to_thread(extract_audio_with_ffmpeg, temp_input_path)

        result = await asyncio.to_thread(
            perform_transcription,
            audio_path=extracted_audio_path,
            language=language,
            include_timecode=True,
            mode=mode,
        )

        await deliver_transcribe_result(update, status_msg, result, file_title)

    except Exception as e:
        logger.error(f"Gagal memproses berkas telegram untuk transkrip: {e}", exc_info=True)
        await status_msg.edit_text(
            f"❌ <b>Gagal mentranskripsi berkas:</b>\n<code>{clean_html(str(e)[:300])}</code>",
            parse_mode="HTML",
        )
    finally:
        if temp_input_path and temp_input_path.exists():
            temp_input_path.unlink(missing_ok=True)
        if extracted_audio_path and extracted_audio_path.exists():
            extracted_audio_path.unlink(missing_ok=True)


async def process_transcribe_from_url(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE,
    url: str,
    language: Optional[str] = None,
    mode: str = "seimbang",
):
    """Memproses transkripsi dari tautan media online."""
    message = update.message or update.effective_message
    status_msg = await message.reply_text(
        "⏳ <b>Mengunduh dan mengekstrak audio dari tautan...</b>\n<i>Mohon tunggu sebentar...</i>",
        parse_mode="HTML",
    )

    temp_audio: Optional[Path] = None
    try:
        # 1. Unduh audio via yt-dlp
        temp_audio, meta = await asyncio.to_thread(download_audio_from_url, url)

        await status_msg.edit_text(
            f"🎙️ <b>Menganalisis gelombang suara & mentranskripsi...</b>\n<i>Engine Whisper int8 (Mode: {mode.capitalize()}) sedang bekerja...</i>",
            parse_mode="HTML",
        )

        # 2. Transkripsi audio
        result = await asyncio.to_thread(
            perform_transcription,
            audio_path=temp_audio,
            language=language,
            include_timecode=True,
            mode=mode,
        )

        await deliver_transcribe_result(update, status_msg, result, meta.get("title", "Transkrip Audio"))

    except Exception as e:
        logger.error(f"Gagal memproses URL untuk transkrip: {e}")
        await status_msg.edit_text(
            f"❌ <b>Gagal mentranskripsi tautan:</b>\n<code>{clean_html(str(e)[:300])}</code>",
            parse_mode="HTML",
        )
    finally:
        if temp_audio and temp_audio.exists():
            temp_audio.unlink(missing_ok=True)


async def deliver_transcribe_result(
    update: Update,
    status_msg,
    result: dict,
    title: str = "Transkrip Audio",
):
    """Mengirim ringkasan hasil transkripsi dan berkas TXT serta SRT ke pengguna Telegram."""
    message = update.message or update.effective_message
    lang_name = result.get("language_label", result.get("language", "Auto"))
    prob = int(result.get("language_prob", 1.0) * 100)
    duration_str = result.get("duration_formatted", "00:00")
    word_count = result.get("word_count", 0)
    mode_badge = result.get("mode_badge") or result.get("mode", "Seimbang").capitalize()
    model_label = result.get("model_label") or "Whisper int8"
    clean_text = (result.get("clean_text") or "").strip()
    timecoded_text = (result.get("timecoded_text") or "").strip()
    srt_content = (result.get("srt") or "").strip()

    # Cuplikan teks (maksimal 500 karakter untuk pesan chat)
    preview = clean_text[:500] + ("..." if len(clean_text) > 500 else "") if clean_text else "(Tidak ada suara ucapan yang terdeteksi)"

    summary_text = (
        f"✅ <b>TRANSKRIPSI SELESAI</b>\n"
        f"━━━━━━━━━━━━━━━━━━━\n"
        f"🏷️ <b>Judul:</b> {clean_html(title)}\n"
        f"⚙️ <b>Mode AI:</b> {clean_html(mode_badge)} ({clean_html(model_label)})\n"
        f"🌐 <b>Bahasa Terdeteksi:</b> {clean_html(lang_name)} ({prob}%)\n"
        f"⏱️ <b>Durasi:</b> {duration_str} | 📝 <b>Kata:</b> {word_count}\n"
        f"━━━━━━━━━━━━━━━━━━━\n\n"
        f"📖 <b>Pratinjau Teks:</b>\n"
        f"<i>\"{clean_html(preview)}\"</i>\n\n"
    )

    if not clean_text and not timecoded_text:
        summary_text += "ℹ️ <i>Tidak ada berkas yang dilampirkan karena tidak ditemukan ucapan suara pada media.</i>"
        await status_msg.edit_text(summary_text, parse_mode="HTML")
        return

    summary_text += "📎 <i>Berkas naskah lengkap (.txt) dan subtitle (.srt) terlampir di bawah:</i>"
    await status_msg.edit_text(summary_text, parse_mode="HTML")

    # Siapkan berkas .txt langsung isi naskah transkripnya murni
    safe_title = "".join(c for c in title if c.isalnum() or c in (" ", "_", "-")).strip()[:30] or "transkrip"
    txt_body = (clean_text if clean_text else (timecoded_text or "")).strip() + "\n"

    txt_filename = f"{safe_title}_transkrip.txt"
    txt_bytes = io.BytesIO(txt_body.encode("utf-8"))
    txt_bytes.name = txt_filename

    # Kirim berkas TXT
    await message.reply_document(
        document=txt_bytes,
        filename=txt_filename,
        caption="📄 Naskah Transkrip Lengkap (.txt)",
    )

    # Kirim berkas SRT jika ada konten subtitle
    if srt_content:
        srt_filename = f"{safe_title}_subtitle.srt"
        srt_bytes = io.BytesIO(srt_content.encode("utf-8"))
        srt_bytes.name = srt_filename

        await message.reply_document(
            document=srt_bytes,
            filename=srt_filename,
            caption="⏱️ Subtitle Standard (.srt)",
        )
