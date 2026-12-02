"""
ShedapBot General Handlers (v3.0 Production Edition)
Modul pengendali perintah utama, telemetri server, bantuan, dan navigasi menu beranda.
"""

import os
import sys
import platform
import shutil
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import ContextTypes

from config import DOWNLOAD_DIR
from .banner_gen import (
    get_banner,
    get_main_banner,
    get_music_banner,
    get_converter_banner,
    get_downloader_banner,
    get_tools_banner,
)
from .ui import (
    app_header,
    card_box,
    quote_card,
    alert_box,
    section_title,
    metric_row,
    colored_metric_row,
    colored_bullet,
    divider,
    cta_prompt,
    progress_bar,
    format_bytes,
    clean_html,
    get_ram_info,
    get_uptime,
    get_main_keyboard,
    safe_edit_message,
    safe_edit_or_send_banner,
    EMOJI_MUSIC,
    EMOJI_CONVERTER,
    EMOJI_SYSTEM,
    EMOJI_DOWNLOADER,
    STATUS_ONLINE,
)

logger = logging.getLogger(__name__)


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan Beranda Utama aplikasi dengan visual banner grafis dinamis (Pillow), card mewah, dan Hero Buttons."""
    user = update.effective_user
    first_name = clean_html(user.first_name if user and user.first_name else "Sobat")
    uptime_str = get_uptime()

    banner_path = get_main_banner()

    header = app_header(
        title="SHEDAP UNIVERSAL APP",
        subtitle="High Fidelity Audio & Multi-Utility Suite",
        breadcrumb="SHEDAP ECOSYSTEM · v3.0",
        badge_text="PRO",
    )

    welcome_card = card_box(
        f"👋 Halo, <b>{first_name}</b>!\n"
        "Selamat datang di <b>Shedap OS Portal</b>. "
        "Semua fitur unggulan (Streaming Musik Spotify-Grade, Unduh MP3 320k, dan Multi File Converter) "
        "kini beroperasi <b>100% mandiri</b> di dalam <b>Telegram Web App</b> tanpa perlu berkirim berkas atau perintah teks ke chat."
    )

    system_metrics = (
        f"{section_title('KONDISI SISTEM', icon='🟪')}\n"
        f"{colored_metric_row('Status', 'Online & Siap Digunakan', category='online')}\n"
        f"{colored_metric_row('Waktu Aktif', uptime_str, category='system')}\n"
        f"{colored_metric_row('Platform', 'Debian Linux · Android Termux', category='system')}"
    )

    feature_highlights = (
        f"{section_title('LAYANAN MANDIRI DI WEB APP', icon='💠')}\n"
        f"• 🎵 <b>ShedapMusic:</b> Player Spotify-grade, direct stream, MP3 320k & playlist offline\n"
        f"• 🔄 <b>ShedapConvert:</b> Transcode dokumen, gambar, audio, & video langsung di browser\n"
        f"• 🗜️ <b>ShedapKompress:</b> Kompresi cerdas gambar, video, audio, PDF & ZIP multi-level"
    )

    body = (
        f"{header}\n\n"
        f"{welcome_card}\n\n"
        f"{system_metrics}\n\n"
        f"{feature_highlights}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh tombol peluncur di bawah untuk membuka aplikasi:')}"
    )

    from config import WEBAPP_URL

    # Tombol aksi utama fokus meluncurkan Web App secara instan
    inline_keyboard = [
        [InlineKeyboardButton("🚀 BUKA SHEDAP OS", web_app=WebAppInfo(url=WEBAPP_URL))],
        [
            InlineKeyboardButton("🎵 BUKA SHEDAP MUSIC", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=music")),
            InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter")),
        ],
        [
            InlineKeyboardButton("🛠️ Status Server", callback_data="menu_tools"),
            InlineKeyboardButton("📖 Panduan Bot", callback_data="menu_about"),
        ],
    ]
    reply_markup = InlineKeyboardMarkup(inline_keyboard)

    if update.callback_query:
        await safe_edit_or_send_banner(
            update.callback_query,
            banner_path=banner_path,
            caption=body,
            reply_markup=reply_markup,
            toast="🏠 Beranda Utama"
        )
    else:
        # Sematkan Persistent Reply Keyboard di bawah chat
        await update.message.reply_text(
            "🚀 <b>Aplikasi Siap Digunakan!</b>\n<i>Gunakan bilah menu bawah obrolan untuk navigasi cepat satu sentuhan kapan saja.</i>",
            reply_markup=get_main_keyboard(),
            parse_mode="HTML"
        )
        if banner_path and banner_path.exists():
            try:
                with open(banner_path, "rb") as pf:
                    await update.message.reply_photo(
                        photo=pf,
                        caption=body,
                        reply_markup=reply_markup,
                        parse_mode="HTML"
                    )
                    return
            except Exception as e:
                logger.warning(f"Gagal mengirim reply_photo di start_command: {e}")

        # Fallback jika foto gagal dikirim
        await update.message.reply_text(body, reply_markup=reply_markup, parse_mode="HTML")



async def status_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handler /status untuk dashboard resource server modern, presisi, dan elegan."""
    total_cache_size = 0
    cache_count = 0
    temp_size = 0
    if DOWNLOAD_DIR.exists():
        for f in DOWNLOAD_DIR.glob("**/*"):
            if f.is_file():
                total_cache_size += f.stat().st_size
                if "converter_temp" in str(f):
                    temp_size += f.stat().st_size
                elif f.suffix.lower() in [".mp3", ".m4a", ".opus", ".ogg"]:
                    cache_count += 1

    check_path = DOWNLOAD_DIR if DOWNLOAD_DIR.exists() else "/"
    total_disk, used_disk, free_disk = shutil.disk_usage(check_path)
    disk_percent = (used_disk / total_disk * 100) if total_disk > 0 else 0
    free_gb = free_disk / (1024 * 1024 * 1024)

    total_ram, used_ram, ram_percent = get_ram_info()
    uptime_str = get_uptime()

    header = app_header(
        title="SYSTEM MONITOR DASHBOARD",
        subtitle="Resource Metrics & Infrastructure Health",
        breadcrumb="BERANDA › STATUS SERVER",
        badge_text="LIVE",
    )

    status_summary = card_box(
        "🟢 <b>Status Operasional: Optimal &amp; Normal</b>\n"
        "Semua proses worker audio dan konverter berjalan responsif tanpa hambatan antrean."
    )

    host_specs = (
        f"{section_title('METRIK INFRASTRUKTUR')}\n"
        f"{metric_row('Waktu Aktif', f'⏱ {uptime_str}')}\n"
        f"{metric_row('Host Platform', f'{platform.system()} ({platform.machine()})')}\n"
        f"{metric_row('Core Python', f'v{platform.python_version()} · PTB v21')}"
    )

    ram_widget = (
        f"{section_title('PENGGUNAAN MEMORI RAM')}\n"
        f"{progress_bar(ram_percent)}  <code>{used_ram:.2f} / {total_ram:.2f} GB</code>"
    )

    disk_widget = (
        f"{section_title('PENYIMPANAN DISK SERVER')}\n"
        f"{progress_bar(disk_percent)}  <code>{free_gb:.2f} GB Bebas</code>"
    )

    cache_specs = (
        f"{section_title('KAPASITAS CACHE MULTIMEDIA')}\n"
        f"{metric_row('Cache Lagu MP3', f'{format_bytes(total_cache_size - temp_size)}', f'{cache_count} trek tersimpan')}\n"
        f"{metric_row('Berkas Sementara', f'{format_bytes(temp_size)}', 'Bersih & siap pakai')}"
    )

    body = (
        f"{header}\n\n"
        f"{status_summary}\n\n"
        f"{host_specs}\n\n"
        f"{ram_widget}\n\n"
        f"{disk_widget}\n\n"
        f"{cache_specs}\n\n"
        f"{divider()}\n"
        "💡 <i>Data telemetri dibaca langsung dari kernel sistem host secara real-time.</i>"
    )

    keyboard = [
        [
            InlineKeyboardButton("🔄 Segarkan Status", callback_data="menu_refresh_status"),
            InlineKeyboardButton("📂 Kelola Cache", callback_data="m_cache"),
        ],
        [InlineKeyboardButton("🏠 Kembali ke Beranda", callback_data="menu_main")],
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    banner_path = get_tools_banner()

    if update.callback_query:
        await safe_edit_or_send_banner(
            update.callback_query,
            banner_path=banner_path,
            caption=body,
            reply_markup=reply_markup,
            toast="🔄 Status diperbarui!"
        )
    else:
        if banner_path and banner_path.exists():
            try:
                with open(banner_path, "rb") as pf:
                    await update.message.reply_photo(
                        photo=pf,
                        caption=body,
                        reply_markup=reply_markup,
                        parse_mode="HTML"
                    )
                    return
            except Exception as e:
                logger.warning(f"Gagal mengirim banner di status_command: {e}")
        await update.message.reply_text(body, reply_markup=reply_markup, parse_mode="HTML")


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan panduan penggunaan dengan tata letak terstruktur, rapi, dan mudah dipahami."""
    from config import WEBAPP_URL

    header = app_header(
        title="PANDUAN SHEDAP OS",
        subtitle="Portal Resmi & Petunjuk Penggunaan",
        breadcrumb="BERANDA › PANDUAN APLIKASI",
    )

    help_card = card_box(
        "📖 <b>Pusat Bantuan &amp; Dokumentasi</b>\n"
        "Semua fitur unggulan (Streaming Musik Spotify-grade &amp; Converter Berkas) kini beroperasi "
        "<b>100% mandiri</b> di dalam <b>Shedap Mini App</b> tanpa perlu berkirim berkas atau teks ke bot."
    )

    commands_list = (
        f"{section_title('LAYANAN MANDIRI DI MINI APP', icon='🟪')}\n"
        f"• 🎵 <b>ShedapMusic:</b> Cari lagu, direct stream AAC/M4A, download MP3 320k, dan putar playlist offline.\n"
        f"• 🔄 <b>ShedapConvert:</b> Pilih berkas langsung dari perangkat HP/PC, pilih format tujuan, file otomatis terunduh.\n"
        f"• 🛠️ <b>/status:</b> Pantau kapasitas penyimpanan disk dan kondisi memori RAM server."
    )

    body = (
        f"{header}\n\n"
        f"{help_card}\n\n"
        f"{commands_list}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh tombol peluncur di bawah untuk membuka aplikasi:')}"
    )

    keyboard = [
        [InlineKeyboardButton("🚀 BUKA SHEDAP OS", web_app=WebAppInfo(url=WEBAPP_URL))],
        [
            InlineKeyboardButton("🎵 BUKA SHEDAP MUSIC", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=music")),
            InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter")),
        ],
        [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    if update.callback_query:
        await safe_edit_message(update.callback_query, body, reply_markup=reply_markup, toast="📖 Panduan Bot")
    else:
        await update.message.reply_text(body, reply_markup=reply_markup, parse_mode="HTML")


async def main_menu_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mengatur navigasi callback menu utama dengan responsivitas tinggi & mulus."""
    query = update.callback_query
    data = query.data
    from config import WEBAPP_URL

    if data == "menu_main":
        await start_command(update, context)

    elif data == "menu_music":
        header = app_header(title="SHEDAP MUSIC PORTAL", subtitle="Spotify-Grade Web Player", breadcrumb="BERANDA › SHEDAP MUSIC")
        info = card_box(
            "🎵 <b>ShedapMusic kini 100% mandiri di Web App!</b>\n"
            "Nikmati direct streaming audio fidelitas tinggi, unduh MP3 320k ke disk, "
            "dan dengarkan playlist offline tanpa kuota langsung di layar Mini App."
        )
        keyboard = [
            [InlineKeyboardButton("🎵 BUKA SHEDAP MUSIC", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=music"))],
            [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
        ]
        await safe_edit_message(query, f"{header}\n\n{info}", reply_markup=InlineKeyboardMarkup(keyboard), toast="🎵 Shedap Music")

    elif data == "menu_converter":
        header = app_header(title="SHEDAP CONVERT PORTAL", subtitle="In-App Universal Transcoder", breadcrumb="BERANDA › SHEDAP CONVERT")
        info = card_box(
            "🔄 <b>ShedapConvert kini 100% mandiri di Web App!</b>\n"
            "Unggah berkas langsung dari perangkat Anda di Web App, pilih format tujuan, "
            "dan berkas hasil konversi akan otomatis terunduh langsung ke memori HP/komputer kamu."
        )
        keyboard = [
            [InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter"))],
            [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
        ]
        await safe_edit_message(query, f"{header}\n\n{info}", reply_markup=InlineKeyboardMarkup(keyboard), toast="🔄 Shedap Convert")

    elif data == "menu_downloader":
        header = app_header(title="SHEDAPDOWNLOADER", subtitle="Universal Media & Video Downloader", breadcrumb="BERANDA › DOWNLOADER")
        info = card_box(
            "⚡ <b>SHEDAPDOWNLOADER Siap Digunakan!</b>\n"
            "Unduh video MP4 (144p, 240p, 360p, 480p, 720p, 1080p, s/d 4K) dan audio MP3 dari YouTube, Instagram Reels, TikTok, Facebook Video, X/Twitter, dan sosmed lainnya.\n\n"
            "Ketuk tombol di bawah untuk membuka antarmuka aplikasi secara instan:"
        )
        keyboard = [
            [InlineKeyboardButton("📥 BUKA SHEDAPDOWNLOADER", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=downloader"))],
            [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
        ]
        await safe_edit_message(query, f"{header}\n\n{info}", reply_markup=InlineKeyboardMarkup(keyboard), toast="📥 SHEDAPDOWNLOADER")

    elif data in ["menu_tools", "menu_refresh_status"]:
        await status_command(update, context)

    elif data == "menu_about":
        header = app_header(
            title="TENTANG SHEDAP BOT",
            subtitle="Universal Telegram Assistant Suite",
            breadcrumb="BERANDA › TENTANG PROGRAM",
            badge_text="v4.2",
        )
        intro_card = card_box(
            "ShedapBot dirancang sebagai portal sistem operasi multimedia modern. "
            "Semua fitur kini berjalan secara mandiri dan interaktif melalui Telegram Web App."
        )
        tech_specs = (
            f"{section_title('SPESIFIKASI SISTEM', icon='🟪')}\n"
            f"{colored_metric_row('Program', 'Shedap OS (Web Edition)', category='system')}\n"
            f"{colored_metric_row('Frontend', 'Neo-Brutalism HTML5 · Tailwind', category='system')}\n"
            f"{colored_metric_row('Backend API', 'Python Flask · yt-dlp · FFmpeg', category='system')}"
        )
        highlights = (
            f"{section_title('FITUR UNGGULAN', icon='💠')}\n"
            f"• {EMOJI_MUSIC} <b>ShedapMusic:</b> Player Spotify-grade, Audio 320k, Cover Art, dan Playlist Offline.\n"
            f"• {EMOJI_CONVERTER} <b>ShedapConvert:</b> Unggah berkas langsung di Web App &amp; download otomatis.\n"
            f"• {STATUS_ONLINE} <b>Cross-Platform:</b> Berjalan mulus di Android, iOS, dan Desktop Telegram."
        )
        body = (
            f"{header}\n\n"
            f"{intro_card}\n\n"
            f"{tech_specs}\n\n"
            f"{highlights}\n\n"
            f"{divider('accent')}\n"
            "<i>Semua fitur dapat diakses melalui portal Web App berikut:</i>"
        )
        keyboard = [
            [InlineKeyboardButton("🚀 BUKA SHEDAP OS", web_app=WebAppInfo(url=WEBAPP_URL))],
            [InlineKeyboardButton("🏠 Kembali ke Beranda", callback_data="menu_main")],
        ]
        await safe_edit_message(query, body, reply_markup=InlineKeyboardMarkup(keyboard), toast="ℹ️ Tentang Aplikasi")


async def handle_web_app_data(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menangani kiriman data interaktif dari Telegram Mini App (Web App)."""
    if not update.message or not update.message.web_app_data:
        return

    import json
    raw_data = update.message.web_app_data.data
    logger.info(f"Menerima Web App Data: {raw_data}")

    try:
        data = json.loads(raw_data)
    except Exception:
        data = {"action": "raw", "data": raw_data}

    action = data.get("action")
    if action == "play_music":
        query = data.get("query", "").strip()
        if query:
            context.args = query.split()
            from modules.music.handlers import search_music_command
            await search_music_command(update, context)
    elif action == "prepare_converter":
        target = data.get("target_format", "pdf").lower()
        context.user_data["conv_target"] = target
        await update.message.reply_text(
            f"🎯 <b>Format Target:</b> <code>.{target.upper()}</code>\n"
            "Silakan kirimkan berkas dokumen, gambar, audio, atau video yang ingin kamu konversi sekarang!",
            parse_mode="HTML"
        )

