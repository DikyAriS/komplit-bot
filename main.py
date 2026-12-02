import re
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, BotCommand
from telegram.request import HTTPXRequest
from telegram.ext import (
    ApplicationBuilder,
    CommandHandler,
    CallbackQueryHandler,
    MessageHandler,
    TypeHandler,
    filters,
    ContextTypes,
)

import config
from modules.general.ui import app_header, header_card, divider, clean_md, clean_html, card_box, cta_prompt
from modules.general.handlers import (
    start_command,
    help_command,
    status_command,
    main_menu_callback,
    handle_web_app_data,
)
from modules.music.handlers import (
    show_music_menu,
    music_menu_callback,
    prompt_music_search,
    cancel_music_search,
    search_music_command,
    handle_music_text_input,
    show_categories_callback,
    show_category_songs_callback,
    play_category_song_callback,
    play_random_song_callback,
    play_song_by_vid_callback,
    lyric_callback,
    download_txt_callback,
    download_lrc_callback,
    close_lyric_callback,
    cached_songs_callback,
    clear_cache_callback,
    delete_download_callback,
)
from modules.common.telegram_sync import record_active_chat
from modules.converter.handlers import (
    show_converter_menu,
    converter_menu_callback,
    show_formats_callback,
    show_category_formats_callback,
    prompt_upload_callback,
    cancel_conversion_callback,
    execute_conversion_callback,
    handle_incoming_file,
)
from modules.transcribe.handlers import transcribe_command
from modules.dompet.handlers import (
    dompet_command,
    catat_command,
    dompet_undo_callback,
)
from modules.qr.handlers import qr_command
from modules.invoice.handlers import invoice_command
from modules.cv.handlers import cv_command
from modules.pdf.handlers import pdf_command
from modules.kartu.handlers import kartu_command
from modules.pasfoto.handlers import pasfoto_command
from modules.habit.handlers import habit_command, ingatkan_command, habit_done_callback
from modules.habit.service import start_reminder_worker as start_habit_reminder_worker
from modules.brankas.handlers import brankas_command, simpan_command

# Konfigurasi Logging
logging.basicConfig(
    format="%(asctime)s - [%(name)s] - %(levelname)s - %(message)s",
    level=getattr(logging, config.LOG_LEVEL.upper(), logging.INFO),
)
logger = logging.getLogger("UniversalBot")


async def post_init(application):
    """Mendaftarkan menu perintah (commands) resmi ke Telegram & pra-generate banner grafis."""
    commands = [
        BotCommand("start", "🚀 Buka Shedap OS Portal"),
        BotCommand("play", "🎵 Buka Shedap Music Web App"),
        BotCommand("convert", "🔄 Buka Shedap Convert Web App"),
        BotCommand("downloader", "📥 Buka SHEDAPDOWNLOADER"),
        BotCommand("transcribe", "🎙️ Buka Shedap Transkrip"),
        BotCommand("dompet", "💸 Buka ShedapDompet & Ringkasan"),
        BotCommand("catat", "⚡ Catat Pengeluaran/Pemasukan Kilat"),
        BotCommand("qr", "🔳 Buat & Pindai QR Code (ShedapQR)"),
        BotCommand("invoice", "🧾 Buat Invoice, Nota & Kwitansi (ShedapInvoice)"),
        BotCommand("cv", "📄 Buat CV ATS & Surat Lamaran (ShedapCV)"),
        BotCommand("pdf", "📕 Studio PDF: Gabung, Pisah, Watermark & Kunci (ShedapPDF)"),
        BotCommand("kartu", "🗂️ Flashcard & Kuis Pintar SRS (ShedapKartu)"),
        BotCommand("pasfoto", "🪪 Studio Pas Foto 2x3, 3x4, 4x6 & Cetak 4R/A4 (ShedapPasFoto)"),
        BotCommand("habit", "🌿 Pelacak Kebiasaan & Pengingat Telegram (ShedapHabit)"),
        BotCommand("ingatkan", "⏰ Set Pengingat Cepat ke Chat Telegram"),
        BotCommand("brankas", "🔐 Second Brain: Simpan Link, Catatan & Dokumen (ShedapBrankas)"),
        BotCommand("simpan", "📌 Simpan Cepat Link/Catatan ke Brankas"),
        BotCommand("status", "🛠️ Status Server & Sistem"),
        BotCommand("help", "📖 Panduan Penggunaan"),
    ]
    try:
        await application.bot.set_my_commands(commands)
        logger.info("Berhasil mendaftarkan daftar command resmi ke Telegram.")
    except Exception as e:
        logger.warning(f"Gagal mendaftarkan set_my_commands: {e}")

    try:
        if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
            from telegram import MenuButtonWebApp, WebAppInfo
            await application.bot.set_chat_menu_button(
                menu_button=MenuButtonWebApp(text="🚀 Shedap OS", web_app=WebAppInfo(url=config.WEBAPP_URL))
            )
            logger.info(f"Berhasil menyetel Menu Button Web App resmi: {config.WEBAPP_URL}")
    except Exception as e:
        logger.warning(f"Gagal menyetel set_chat_menu_button: {e}")

    try:
        from modules.general.banner_gen import generate_all_preset_banners
        generate_all_preset_banners()
        logger.info("Banner grafis dinamis berhasil disiapkan di folder cache.")
    except Exception as e:
        logger.warning(f"Gagal pra-generate banner di post_init: {e}")

    try:
        start_habit_reminder_worker()
    except Exception as e:
        logger.warning(f"Gagal memulai ShedapHabit reminder worker: {e}")


async def track_user_middleware(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mencatat pengguna aktif terakhir untuk keperluan WebApp sinkronisasi Telegram (Skenario A)."""
    if update.effective_chat:
        user_info = {}
        if update.effective_user:
            user_info = {
                "id": update.effective_user.id,
                "first_name": update.effective_user.first_name,
                "username": update.effective_user.username
            }
        record_active_chat(update.effective_chat.id, user_info)


async def handle_text_messages(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menangani input pesan teks dari pengguna secara cerdas."""
    if not update.message or not update.message.text:
        return

    text = update.message.text.strip()

    # 1. Cek tombol cepat navigasi persistent bottom keyboard
    if text in ["🎵 Cari Musik", "🎵 Cari Musik (Teks)"]:
        await prompt_music_search(update, context)
        return
    elif text == "📋 Playlist Hits":
        await show_categories_callback(update, context)
        return
    elif text in ["🔄 File Converter", "🔄 File Converter (Teks)"]:
        await show_converter_menu(update, context)
        return
    elif text in ["📂 Koleksi Offline", "📂 Koleksi Unduhan", "📂 Unduhan"]:
        await cached_songs_callback(update, context)
        return
    elif text in ["🎙️ Transkrip Audio", "🎙️ Transkrip", "🎙️ Transkrip (Teks)"]:
        await transcribe_command(update, context)
        return
    elif text == "🛠️ Status Server":
        await status_command(update, context)
        return
    elif text == "📖 Panduan Bot":
        await help_command(update, context)
        return

    # 2. Cek apakah pengguna sedang dalam mode pencarian musik interaktif
    is_music_search = await handle_music_text_input(update, context)
    if is_music_search:
        return

    # 3. Deteksi apakah pesan adalah tautan (link) YouTube
    yt_match = re.search(r"(?:v=|\/|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})", text)
    if yt_match:
        vid_id = yt_match.group(1)
        header = app_header(
            title="TAUTAN YOUTUBE TERDETEKSI",
            subtitle="Pilihan Tindakan Instan",
            breadcrumb="BERANDA › YOUTUBE TERDETEKSI",
            badge_text="DETECTED",
        )
        link_card = card_box(
            f"🎬 <b>Tautan video YouTube valid dikenali.</b>\n"
            f"ID Video: <code>{vid_id}</code>"
        )
        body = (
            f"{header}\n\n"
            f"{link_card}\n\n"
            f"{divider()}\n"
            f"{cta_prompt('Pilih tindakan yang ingin dijalankan:')}"
        )
        keyboard = [
            [InlineKeyboardButton("▶️  PUTAR & UNDUH AUDIO (HQ 320k)", callback_data=f"play_vid:{vid_id}")],
            [
                InlineKeyboardButton("📜 Baca Lirik (.txt)", callback_data=f"lyric_vid:{vid_id}"),
                InlineKeyboardButton("⏱ File Lirik (.lrc)", callback_data=f"dl_lrc:{vid_id}"),
            ],
            [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
        ]
        await update.message.reply_text(
            body,
            reply_markup=InlineKeyboardMarkup(keyboard),
            parse_mode="HTML",
        )
        return

    # 4. Pesan teks umum di luar mode pencarian: tampilkan navigasi ramah
    user_name = clean_html(update.effective_user.first_name if update.effective_user else "Sobat")
    header = app_header(
        title="PANDUAN CEPAT BOT",
        subtitle=f"Halo, {user_name}!",
        breadcrumb="BERANDA › NAVIGASI CEPAT",
    )
    tips_card = card_box(
        "💡 <b>Pintasan Akses Cepat</b>\n"
        "• Ketuk tombol pada bilah bawah keyboard untuk navigasi instan\n"
        "• Ketik <code>/play &lt;judul lagu&gt;</code> untuk streaming HQ 320k\n"
        "• Kirimkan berkas apa saja untuk langsung dikonversi\n"
        "• Tempelkan tautan YouTube untuk langsung diunduh"
    )
    body = (
        f"{header}\n\n"
        f"{tips_card}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh menu aplikasi di bawah:')}"
    )
    keyboard = [
        [InlineKeyboardButton("🎵  STUDIO PEMUTAR MUSIK HQ", callback_data="menu_music")],
        [InlineKeyboardButton("🔄  MULTI FILE CONVERTER", callback_data="menu_converter")],
        [
            InlineKeyboardButton("⬇️ Media Downloader", callback_data="menu_downloader"),
            InlineKeyboardButton("🛠️ Status Server", callback_data="menu_tools"),
        ],
        [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
    ]
    await update.message.reply_text(
        body,
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )


async def downloader_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan panduan dan tombol instan membuka SHEDAPDOWNLOADER Web App."""
    if not update.message:
        return
    header = app_header(
        title="SHEDAPDOWNLOADER",
        subtitle="Universal Video & Audio Downloader",
        breadcrumb="BERANDA › SHEDAPDOWNLOADER",
        badge_text="UNIVERSAL",
    )
    desc_card = card_box(
        "📥 <b>SHEDAPDOWNLOADER</b>\n"
        "Unduh video (MP4 resolusi 144p s/d 4K) dan audio (MP3 320k) dari YouTube, Instagram Reels, TikTok, Facebook Video, X/Twitter, dll.\n\n"
        "🚀 Buka aplikasi langsung lewat tombol Web App di bawah:"
    )
    from telegram import WebAppInfo
    keyboard = []
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        keyboard.append([InlineKeyboardButton("📥 BUKA SHEDAPDOWNLOADER", web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=downloader"))])
    keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

    await update.message.reply_text(
        f"{header}\n\n{desc_card}",
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )


async def error_handler(update: object, context: ContextTypes.DEFAULT_TYPE):
    """Menangani error yang tidak terduga agar bot tetap stabil."""
    logger.error("Exception saat memproses update:", exc_info=context.error)


def main():
    """Inisialisasi dan jalankan Universal Bot."""
    if not config.BOT_TOKEN or config.BOT_TOKEN.startswith("GANTI_"):
        logger.error("BOT_TOKEN belum disetel! Harap periksa file .env atau config.py")
        return

    print("=" * 50)
    print("🚀 MEMULAI SHEDAP BOT (UNIVERSAL EDITION)")
    print(f"📁 Folder Unduhan: {config.DOWNLOAD_DIR}")
    print("=" * 50)

    # Konfigurasi timeout jaringan yang lebih toleran terhadap latensi koneksi
    request_config = HTTPXRequest(
        connection_pool_size=16,
        connect_timeout=30.0,
        read_timeout=30.0,
        write_timeout=30.0,
        pool_timeout=30.0,
        media_write_timeout=60.0,
    )

    app = (
        ApplicationBuilder()
        .token(config.BOT_TOKEN)
        .request(request_config)
        .post_init(post_init)
        .build()
    )

    # --- 0. ACTIVE USER TRACKER (MIDDLEWARE UNTUK SINKRONISASI TELEGRAM) ---
    app.add_handler(TypeHandler(Update, track_user_middleware), group=-1)

    # --- 1. COMMAND HANDLERS ---
    app.add_handler(CommandHandler("start", start_command))
    app.add_handler(CommandHandler(["help", "bantuan"], help_command))
    app.add_handler(CommandHandler(["status", "server"], status_command))
    app.add_handler(CommandHandler(["play", "musik", "music"], search_music_command))
    app.add_handler(CommandHandler(["convert", "converter"], lambda u, c: show_converter_menu(u, c)))
    app.add_handler(CommandHandler(["downloader", "download", "unduh"], downloader_command))
    app.add_handler(CommandHandler(["transcribe", "transkrip", "stt"], transcribe_command))
    app.add_handler(MessageHandler(filters.CaptionRegex(r"^/(transcribe|transkrip|stt)"), transcribe_command))
    app.add_handler(CommandHandler(["dompet", "wallet", "keuangan"], dompet_command))
    app.add_handler(CommandHandler(["catat", "log"], catat_command))
    app.add_handler(CommandHandler(["qr", "qrcode"], qr_command))
    app.add_handler(CommandHandler(["invoice", "nota", "kwitansi"], invoice_command))
    app.add_handler(CommandHandler(["cv", "resume", "lamaran"], cv_command))
    app.add_handler(CommandHandler(["pdf", "pdfstudio", "gabungpdf"], pdf_command))
    app.add_handler(CommandHandler(["kartu", "flashcard", "kuis"], kartu_command))
    app.add_handler(CommandHandler(["pasfoto", "foto"], pasfoto_command))
    app.add_handler(CommandHandler(["habit", "kebiasaan", "pengingat"], habit_command))
    app.add_handler(CommandHandler(["ingatkan", "remind"], ingatkan_command))
    app.add_handler(CommandHandler(["brankas", "vault", "catatan"], brankas_command))
    app.add_handler(CommandHandler(["simpan", "save"], simpan_command))
    app.add_handler(CommandHandler(["batal", "cancel"], cancel_music_search))

    # --- 2. CALLBACK QUERY HANDLERS (PEMUTAR MUSIK & NAVIGASI) ---
    app.add_handler(CallbackQueryHandler(music_menu_callback, pattern="^(m_menu|menu_music)$"))
    app.add_handler(CallbackQueryHandler(prompt_music_search, pattern="^m_search$"))
    app.add_handler(CallbackQueryHandler(cancel_music_search, pattern="^m_cancel$"))
    app.add_handler(CallbackQueryHandler(show_categories_callback, pattern="^m_cats$"))
    app.add_handler(CallbackQueryHandler(show_category_songs_callback, pattern="^m_cat:"))
    app.add_handler(CallbackQueryHandler(play_category_song_callback, pattern="^m_psong:"))
    app.add_handler(CallbackQueryHandler(play_random_song_callback, pattern="^(m_rand|m_randcat:)"))
    app.add_handler(CallbackQueryHandler(cached_songs_callback, pattern="^(m_cache|m_downloads)$"))
    app.add_handler(CallbackQueryHandler(clear_cache_callback, pattern="^m_delcache$"))
    app.add_handler(CallbackQueryHandler(delete_download_callback, pattern="^del_dl:"))
    app.add_handler(CallbackQueryHandler(play_song_by_vid_callback, pattern="^(play_vid:|play_)"))
    app.add_handler(CallbackQueryHandler(lyric_callback, pattern="^(lyric_vid:|lyric_)"))
    app.add_handler(CallbackQueryHandler(download_txt_callback, pattern="^dl_txt:"))
    app.add_handler(CallbackQueryHandler(download_lrc_callback, pattern="^dl_lrc:"))
    app.add_handler(CallbackQueryHandler(close_lyric_callback, pattern="^close_lyric$"))

    # --- 3. CALLBACK QUERY HANDLERS (MULTI FILE CONVERTER) ---
    app.add_handler(CallbackQueryHandler(converter_menu_callback, pattern="^(conv_menu|menu_converter)$"))
    app.add_handler(CallbackQueryHandler(show_formats_callback, pattern="^conv_formats$"))
    app.add_handler(CallbackQueryHandler(show_category_formats_callback, pattern="^conv_cat:"))
    app.add_handler(CallbackQueryHandler(prompt_upload_callback, pattern="^conv_prompt$"))
    app.add_handler(CallbackQueryHandler(cancel_conversion_callback, pattern="^conv_cancel$"))
    app.add_handler(CallbackQueryHandler(execute_conversion_callback, pattern="^conv_to:"))

    # --- 4. CALLBACK QUERY HANDLERS (MENU UTAMA & SHEDAPDOMPET) ---
    app.add_handler(CallbackQueryHandler(dompet_undo_callback, pattern="^dompet_undo:"))
    app.add_handler(CallbackQueryHandler(habit_done_callback, pattern="^habit_done:"))
    app.add_handler(CallbackQueryHandler(main_menu_callback, pattern="^menu_"))

    # --- 5. MEDIA UPLOAD HANDLER (FILE CONVERTER) ---
    app.add_handler(
        MessageHandler(
            filters.Document.ALL | filters.PHOTO | filters.AUDIO | filters.VOICE | filters.VIDEO | filters.ANIMATION,
            handle_incoming_file,
        )
    )

    # --- 6. MESSAGE HANDLER (INPUT TEKS PENCARIAN & UMUM) ---
    app.add_handler(MessageHandler(filters.StatusUpdate.WEB_APP_DATA, handle_web_app_data))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_text_messages))

    # --- 7. GLOBAL ERROR HANDLER ---
    app.add_error_handler(error_handler)

    print("✅ Bot berhasil diinisialisasi dan siap menerima pesan serta file.")
    print("📲 Silakan buka Telegram dan ketik /start pada bot kamu.")
    app.run_polling(bootstrap_retries=10, drop_pending_updates=True, timeout=20)


if __name__ == "__main__":
    main()
