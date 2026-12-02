import random
import logging
import re
import asyncio
from pathlib import Path
from typing import Optional
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import ContextTypes

from .constants import MUSIC_CATEGORIES
from . import service
from modules.general.banner_gen import get_music_banner
from modules.general.ui import (
    app_header,
    card_box,
    alert_box,
    section_title,
    colored_metric_row,
    divider,
    cta_prompt,
    list_tile,
    clean_html,
    format_bytes,
    safe_edit_message,
    safe_edit_or_send_banner,
    clean_display_title,
    short_button_title,
)

logger = logging.getLogger(__name__)


def extract_youtube_video_id(text: str) -> Optional[str]:
    """Mengekstrak 11-karakter ID YouTube dari URL atau string jika ada."""
    if not text:
        return None
    match = re.search(r"(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})", text)
    if match:
        return match.group(1)
    if len(text) == 11 and re.match(r"^[a-zA-Z0-9_-]{11}$", text):
        return text
    return None


async def show_music_menu(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan Menu Utama Studio Pemutar Musik dengan antarmuka native modern & dynamic banner Pillow."""
    if update.callback_query:
        try:
            await update.callback_query.answer()
        except Exception:
            pass

    context.user_data["waiting_for_music_search"] = False
    banner_path = get_music_banner()

    cached = service.get_all_cached_songs()
    total_songs = len(cached)
    total_bytes = 0
    for c in cached:
        p = Path(c.get("path", ""))
        if p.exists():
            total_bytes += p.stat().st_size

    header = app_header(
        title="SPOTIFY • SHEDAP MUSIC",
        subtitle="Spotify-Grade Player & Synchronized Lyrics",
        breadcrumb="BERANDA › SPOTIFY MUSIK",
        badge_text="SPOTIFY HQ",
    )

    from config import WEBAPP_URL
    from telegram import WebAppInfo

    intro_card = card_box(
        "🟢 <b>Spotify • Shedap Music Studio &amp; Web Player</b>\n"
        "Nikmati jutaan lagu resmi dalam format jernih <b>MP3 320kbps</b>, "
        "dilengkapi Cover Art HD, file lirik sinkron <code>.lrc</code>, teks terstruktur <code>.txt</code>, "
        "dan Web Player modern bertema Spotify yang dapat dibuka langsung di Telegram."
    )

    collection_specs = (
        f"{section_title('STATISTIK KOLEKSI SERVER', icon='🟢')}\n"
        f"{colored_metric_row('Koleksi Unduhan', f'{total_songs} trek', format_bytes(total_bytes), category='music')}\n"
        f"{colored_metric_row('Kualitas Audio', 'MP3 320 kbps (HQ CBR Master)', category='music')}\n"
        f"{colored_metric_row('Player Engine', 'Spotify Hybrid Web Player (Karaoke Sync)', category='system')}"
    )

    body = (
        f"{header}\n\n"
        f"{intro_card}\n\n"
        f"{collection_specs}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh tombol aksi di bawah untuk mulai memutar:')}"
    )

    music_url = f"{WEBAPP_URL.rstrip('/')}/?app=music"
    keyboard = [
        [InlineKeyboardButton("🟢 BUKA SPOTIFY WEB PLAYER", web_app=WebAppInfo(url=music_url))],
        [
            InlineKeyboardButton("🔍 Cari Judul / Artis", callback_data="m_search"),
            InlineKeyboardButton("📋 Playlist Pilihan", callback_data="m_cats"),
        ],
        [
            InlineKeyboardButton("🎲 Putar Lagu Acak", callback_data="m_rand"),
            InlineKeyboardButton("📂 Koleksi Unduhan", callback_data="m_cache"),
        ],
        [
            InlineKeyboardButton("🚀 Portal Shedap OS", web_app=WebAppInfo(url=WEBAPP_URL)),
            InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main"),
        ],
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)

    if update.callback_query:
        await safe_edit_or_send_banner(
            update.callback_query,
            banner_path=banner_path,
            caption=body,
            reply_markup=reply_markup,
            toast="🎵 Studio Musik"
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
                logger.warning(f"Gagal mengirim reply_photo di show_music_menu: {e}")
        await update.message.reply_text(body, reply_markup=reply_markup, parse_mode="HTML")


async def music_menu_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Callback navigasi ke menu pemutar musik."""
    if update.callback_query:
        try:
            await update.callback_query.answer("🎵 Studio Musik")
        except Exception:
            pass
    context.user_data["waiting_for_music_search"] = False
    await show_music_menu(update, context)


async def prompt_music_search(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mengaktifkan mode pencarian lagu interaktif dengan panduan bersih."""
    if update.callback_query:
        try:
            await update.callback_query.answer("🔍 Mode Pencarian")
        except Exception:
            pass

    context.user_data["waiting_for_music_search"] = True

    header = app_header(
        title="PENCARIAN LAGU STUDIO",
        subtitle="Katalog Resmi YouTube Music Master",
        breadcrumb="BERANDA › MUSIK › CARI LAGU",
    )

    guide_card = card_box(
        "🔍 <b>Ketik judul lagu atau nama penyanyi</b> langsung di obrolan ini.\n"
        "Kamu juga bisa langsung menempelkan tautan (link) YouTube.\n\n"
        "💡 <i>Contoh pencarian cepat:</i>\n"
        "• <code>Bernadya Satu Bulan</code>\n"
        "• <code>Coldplay Yellow</code>\n"
        "• <code>Dewa 19 Kangen</code>\n"
        "• <code>https://youtu.be/...</code>"
    )

    body = (
        f"{header}\n\n"
        f"{guide_card}\n\n"
        f"{divider()}\n"
        "<i>(Ketik langsung judul lagu di chat atau sentuh tombol Batal di bawah)</i>"
    )
    keyboard = [[InlineKeyboardButton("❌ Batalkan Pencarian", callback_data="m_cancel")]]

    if update.callback_query:
        await safe_edit_message(update.callback_query, body, reply_markup=InlineKeyboardMarkup(keyboard), toast="🔍 Mode Pencarian")
    else:
        await update.message.reply_text(body, reply_markup=InlineKeyboardMarkup(keyboard), parse_mode="HTML")


async def cancel_music_search(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Membatalkan mode pencarian musik."""
    context.user_data["waiting_for_music_search"] = False
    if update.callback_query:
        try:
            await update.callback_query.answer("Pencarian dibatalkan.", show_alert=False)
        except Exception:
            pass
        await show_music_menu(update, context)
    else:
        await update.message.reply_text("Pencarian dibatalkan.")
        await show_music_menu(update, context)


async def search_music_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handler perintah /play [judul lagu / URL] atau /musik."""
    context.user_data["waiting_for_music_search"] = False
    query_text = " ".join(context.args).strip() if context.args else ""

    if not query_text:
        await show_music_menu(update, context)
        return

    # Jika argumen berupa tautan YouTube langsung
    vid_id = extract_youtube_video_id(query_text)
    if vid_id:
        header = app_header(
            title="TAUTAN YOUTUBE DITERIMA",
            subtitle=f"ID: {vid_id}",
            breadcrumb="BERANDA › MUSIK › MEMUAT"
        )
        status_msg = await update.effective_message.reply_text(
            f"{header}\n\n<i>Sedang menyiapkan audio studio MP3 320kbps &amp; lirik...</i>",
            parse_mode="HTML"
        )
        await play_and_send_song(vid_id, status_msg, context, update.effective_chat.id)
        return

    await perform_music_search(query_text, update, context)


async def handle_music_text_input(update: Update, context: ContextTypes.DEFAULT_TYPE) -> bool:
    """Menangani input teks pencarian lagu jika user sedang dalam sesi pencarian."""
    if not context.user_data.get("waiting_for_music_search"):
        return False

    user_text = update.message.text.strip()
    context.user_data["waiting_for_music_search"] = False

    if user_text.lower() in ["/batal", "batal", "cancel"]:
        await update.message.reply_text("Pencarian dibatalkan.")
        await show_music_menu(update, context)
        return True

    # Jika user menempelkan tautan YouTube di sesi pencarian
    vid_id = extract_youtube_video_id(user_text)
    if vid_id:
        header = app_header(
            title="TAUTAN YOUTUBE DITERIMA",
            subtitle=f"ID: {vid_id}",
            breadcrumb="BERANDA › MUSIK › MEMUAT"
        )
        status_msg = await update.message.reply_text(
            f"{header}\n\n<i>Sedang menyiapkan audio studio MP3 320kbps &amp; lirik...</i>",
            parse_mode="HTML"
        )
        await play_and_send_song(vid_id, status_msg, context, update.effective_chat.id)
        return True

    await perform_music_search(user_text, update, context)
    return True


async def perform_music_search(query_text: str, update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mencari lagu di database YouTube Music dan menampilkan hasil studio berdaya baca tinggi."""
    chat_id = update.effective_chat.id
    header = app_header(
        title="MENGHUBUNGI DATABASE",
        subtitle=f"Query: {clean_html(query_text[:22])}",
        breadcrumb="BERANDA › MUSIK › MEMUAT",
    )
    status_msg = await context.bot.send_message(
        chat_id=chat_id,
        text=f"{header}\n\n<i>Sedang mencari di katalog resmi YouTube Music...</i>\n<i>Mohon tunggu sebentar...</i>",
        parse_mode="HTML"
    )

    results = await service.search_song(query_text, limit=5)

    if not results:
        err_box = alert_box(
            f"Lagu <b>\"{clean_html(query_text)}\"</b> tidak ditemukan di katalog resmi.\n"
            "Pastikan ejaan judul lagu atau nama artis sudah benar.",
            level="error",
            title="LAGU TIDAK DITEMUKAN"
        )
        keyboard = [
            [InlineKeyboardButton("🔍 Coba Judul Lain", callback_data="m_search")],
            [InlineKeyboardButton("📋 Playlist Rekomendasi", callback_data="m_cats")],
            [InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")],
        ]
        await status_msg.edit_text(
            err_box,
            reply_markup=InlineKeyboardMarkup(keyboard),
            parse_mode="HTML"
        )
        return

    res_header = app_header(
        title="HASIL PENCARIAN STUDIO",
        subtitle=f"Ditemukan {len(results)} trek resmi terbaik",
        breadcrumb="BERANDA › MUSIK › HASIL PENCARIAN",
        badge_text="HQ 320K",
    )
    search_card = card_box(f"🔎 <b>Kata Kunci:</b> \"{clean_html(query_text)}\"")

    text_lines = [
        res_header,
        "",
        search_card,
        "",
        section_title("TREK TERSEDIA"),
    ]
    buttons = []

    for idx, item in enumerate(results, 1):
        clean_t = clean_display_title(item["title"])
        dur = item.get("duration_str", "--:--")
        artist = item.get("artist", "Artis")
        album = item.get("album", "Single")

        text_lines.append(
            list_tile(
                index=idx,
                title=clean_t,
                subtitle=f"👤 {artist}  ·  💿 {album}",
                extra=dur,
                badge_text="320K"
            )
        )
        text_lines.append("")

        short_title = short_button_title(clean_t, max_len=22)
        idx_str = f"{idx:02d}."
        buttons.append([
            InlineKeyboardButton(
                f"▶️ {idx_str} {short_title} ({dur})",
                callback_data=f"play_vid:{item['id']}"
            )
        ])

    text_lines.append(f"{divider()}\n{cta_prompt('Sentuh nomor trek di bawah untuk memutar & unduh:')}")

    buttons.append([
        InlineKeyboardButton("🔍 Cari Lain", callback_data="m_search"),
        InlineKeyboardButton("🎲 Putar Acak", callback_data="m_rand"),
        InlineKeyboardButton("📋 Playlist", callback_data="m_cats"),
    ])
    buttons.append([
        InlineKeyboardButton("🎵 Studio Musik", callback_data="m_menu"),
        InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main"),
    ])

    await status_msg.edit_text(
        "\n".join(text_lines),
        reply_markup=InlineKeyboardMarkup(buttons),
        parse_mode="HTML"
    )


async def show_categories_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan pilihan playlist lagu hits dan terpopuler dalam tata letak rapi."""
    if update.callback_query:
        try:
            await update.callback_query.answer("📋 Playlist Lagu")
        except Exception:
            pass

    header = app_header(
        title="PLAYLIST LAGU PILIHAN",
        subtitle="Koleksi Terpopuler & Trending",
        breadcrumb="BERANDA › MUSIK › PLAYLIST"
    )
    intro_card = card_box(
        "Pilih salah satu kategori playlist di bawah ini untuk melihat daftar lagu kurasi "
        "dan langsung mendengarkannya dalam kualitas jernih <b>MP3 320kbps</b> lengkap dengan lirik otomatis."
    )
    text = (
        f"{header}\n\n"
        f"{intro_card}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh salah satu kategori playlist di bawah:')}"
    )

    keyboard = [
        [
            InlineKeyboardButton("🇮🇩 Hits Indonesia", callback_data="m_cat:top_indo"),
            InlineKeyboardButton("🌍 Hits Global", callback_data="m_cat:top_global"),
        ],
        [
            InlineKeyboardButton("🎸 Kenangan Nostalgia", callback_data="m_cat:top_nostalgia"),
            InlineKeyboardButton("☕ Akustik & Santai", callback_data="m_cat:top_akustik"),
        ],
        [
            InlineKeyboardButton("⚡ Koplo & Dangdut", callback_data="m_cat:top_koplo"),
            InlineKeyboardButton("🎧 Lofi Chill Beats", callback_data="m_cat:top_lofi"),
        ],
        [InlineKeyboardButton("🎲 Putar Lagu Acak (Surprise)", callback_data="m_rand")],
        [InlineKeyboardButton("🔙 Kembali ke Menu Musik", callback_data="m_menu")],
    ]

    if update.callback_query:
        await safe_edit_message(update.callback_query, text, reply_markup=InlineKeyboardMarkup(keyboard), toast="📋 Playlist Lagu")
    else:
        await update.message.reply_text(text, reply_markup=InlineKeyboardMarkup(keyboard), parse_mode="HTML")


async def show_category_songs_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan daftar lagu dalam kategori tertentu dengan tombol 2-kolom yang rapi."""
    query = update.callback_query
    try:
        await query.answer("🎧 Memuat Kategori...")
    except Exception:
        pass

    cat_key = query.data.split(":")[1]
    cat_data = MUSIC_CATEGORIES.get(cat_key)

    if not cat_data:
        await safe_edit_message(
            query,
            alert_box("Kategori playlist tidak ditemukan.", level="error", title="ERROR"),
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🔙 Kembali ke Kategori", callback_data="m_cats")]])
        )
        return

    header = app_header(
        title=cat_data['title'],
        subtitle=cat_data.get("description", "Daftar Lagu Pilihan"),
        breadcrumb=f"BERANDA › MUSIK › {cat_data['title'][:14]}"
    )
    text_lines = [
        f"{header}\n",
    ]

    for idx, song in enumerate(cat_data["songs"], 1):
        s_clean = clean_display_title(song['title'])
        text_lines.append(
            list_tile(
                index=idx,
                title=clean_html(s_clean),
                subtitle="🎧 Studio Version",
                extra="⚡ MP3 320k"
            )
        )

    text_lines.append(f"\n{divider()}\n{cta_prompt('Sentuh nomor lagu di bawah untuk memutar:')}")

    buttons = []
    row = []
    for idx, song in enumerate(cat_data["songs"], 1):
        short = short_button_title(song['title'], max_len=14)
        idx_str = f"{idx:02d}."
        row.append(
            InlineKeyboardButton(
                f"▶️ {idx_str} {short}",
                callback_data=f"m_psong:{cat_key}:{idx-1}"
            )
        )
        if len(row) == 2:
            buttons.append(row)
            row = []
    if row:
        buttons.append(row)

    buttons.append([
        InlineKeyboardButton("🎲 Acak Kategori Ini", callback_data=f"m_randcat:{cat_key}"),
        InlineKeyboardButton("🔙 Kategori Lain", callback_data="m_cats"),
    ])
    buttons.append([InlineKeyboardButton("🏠 Menu Musik", callback_data="m_menu")])

    await safe_edit_message(query, "\n".join(text_lines), reply_markup=InlineKeyboardMarkup(buttons), toast=f"🎧 {cat_data['title']}")


async def play_category_song_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Memutar lagu yang dipilih dari daftar kategori."""
    query = update.callback_query
    try:
        await query.answer("⏳ Menyiapkan pemutar audio...")
    except Exception:
        pass

    parts = query.data.split(":")
    cat_key = parts[1]
    song_idx = int(parts[2])

    cat_data = MUSIC_CATEGORIES.get(cat_key)
    if not cat_data or song_idx >= len(cat_data["songs"]):
        await query.message.reply_text("Lagu tidak ditemukan.")
        return

    selected_song = cat_data["songs"][song_idx]
    clean_t = clean_display_title(selected_song["title"])
    search_q = selected_song["query"]

    header = app_header(
        title="MENYIAPKAN AUDIO STUDIO",
        subtitle=clean_html(clean_t[:24]),
        breadcrumb="BERANDA › MUSIK › MENYIAPKAN"
    )
    status_msg = await query.message.reply_text(
        f"{header}\n\n<i>Mencari versi studio <b>{clean_html(clean_t)}</b>...</i>",
        parse_mode="HTML"
    )

    results = await service.search_song(search_q, limit=1)
    if not results:
        await status_msg.edit_text(
            alert_box(f"Gagal memuat lagu <b>{clean_html(clean_t)}</b>.", level="error", title="GAGAL MEMUAT"),
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")]]),
            parse_mode="HTML"
        )
        return

    vid_id = results[0]["id"]
    await play_and_send_song(vid_id, status_msg, context, query.message.chat_id)


async def play_random_song_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Memutar satu lagu secara acak dari database lagu populer."""
    query = update.callback_query
    try:
        await query.answer("🎲 Memilih lagu acak...")
    except Exception:
        pass

    if query and query.data.startswith("m_randcat:"):
        cat_key = query.data.split(":")[1]
        cat_data = MUSIC_CATEGORIES.get(cat_key)
        all_songs = cat_data["songs"] if cat_data else []
    else:
        all_songs = []
        for cat in MUSIC_CATEGORIES.values():
            all_songs.extend(cat["songs"])

    target_msg = query.message if query else update.message

    if not all_songs:
        await target_msg.reply_text("Daftar lagu kosong.")
        return

    chosen = random.choice(all_songs)
    clean_t = clean_display_title(chosen["title"])
    header = app_header(
        title="LAGU KEJUTAN (SURPRISE)",
        subtitle=clean_html(clean_t[:24]),
        breadcrumb="BERANDA › MUSIK › ACAK"
    )
    status_msg = await target_msg.reply_text(
        f"{header}\n\n⏳ <i>Mempersiapkan lagu <b>{clean_html(clean_t)}</b> dalam kualitas studio...</i>",
        parse_mode="HTML"
    )

    results = await service.search_song(chosen["query"], limit=1)
    if not results:
        await status_msg.edit_text("❌ Gagal memuat lagu acak. Silakan coba lagi.")
        return

    vid_id = results[0]["id"]
    await play_and_send_song(vid_id, status_msg, context, target_msg.chat_id)


async def play_song_by_vid_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Memutar lagu berdasarkan YouTube Video ID."""
    query = update.callback_query
    try:
        await query.answer("⚡ Menyiapkan lagu studio...")
    except Exception:
        pass

    data = query.data
    if ":" in data:
        vid_id = data.split(":")[1]
    elif "_" in data:
        vid_id = data.split("_", 1)[1]
    else:
        vid_id = data

    header = app_header(
        title="MEMPROSES AUDIO STUDIO",
        subtitle="Konversi MP3 320kbps & Lirik",
        breadcrumb="BERANDA › MUSIK › STREAMING"
    )
    status_msg = await query.message.reply_text(
        f"{header}\n\n<i>Sedang mengunduh audio studio 320kbps dan menyelaraskan lirik...</i>",
        parse_mode="HTML"
    )
    await play_and_send_song(vid_id, status_msg, context, query.message.chat_id)


async def play_and_send_song(vid_id: str, status_msg, context: ContextTypes.DEFAULT_TYPE, chat_id: int):
    """Mengunduh audio MP3 320kbps + ID3 cover artwork dan mengirimkannya bersama kontrol pemutar kaya fitur."""
    try:
        meta_cache = service.get_song_info(vid_id)
        file_path, metadata = await service.download_audio(
            vid_id,
            title_hint=meta_cache.get("title"),
            artist_hint=meta_cache.get("artist")
        )

        if not file_path:
            await status_msg.edit_text(
                alert_box("Maaf, gagal mengunduh audio dari server musik. Silakan coba lagu lainnya.", level="error", title="UNDUHAN GAGAL"),
                reply_markup=InlineKeyboardMarkup([
                    [InlineKeyboardButton("🔍 Cari Lagu Lain", callback_data="m_search")],
                    [InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")]
                ]),
                parse_mode="HTML"
            )
            return

        title = metadata.get("title", "Lagu Pilihan")
        artist = metadata.get("artist", "Artis")
        album = metadata.get("album", "Single")
        dur_seconds = service.time_to_seconds(metadata.get("duration", 0))
        dur_str = metadata.get("duration_str", "--:--")

        clean_t = clean_display_title(title)
        safe_artist = service.sanitize_filename(artist)
        safe_title = service.sanitize_filename(clean_t)
        filename_mp3 = f"{safe_artist} - {safe_title}.mp3"

        from config import WEBAPP_URL
        from telegram import WebAppInfo

        meta_content = (
            f"🟢 <b>Judul :</b> <b>{clean_html(clean_t)}</b>\n"
            f"👤 <b>Artis :</b> {clean_html(artist)}\n"
            f"💿 <b>Album :</b> {clean_html(album)}\n"
            f"⚡ <b>Format:</b> <code>320 KBPS CBR HQ</code> · <code>{dur_str}</code>\n"
            f"🟢 <b>Status:</b> <code>Tersedia &amp; Siap Putar</code>"
        )
        caption = (
            "🟢 <b>SPOTIFY • SHEDAP MUSIC</b>\n"
            "<i>Master Studio Audio &amp; Synchronized Lyrics</i>\n\n"
            f"{card_box(meta_content)}\n\n"
            f"{divider()}\n"
            f"{cta_prompt('Unduh file lirik (.txt / .lrc) atau buka Spotify Web Player:')}"
        )

        keyboard = [
            [
                InlineKeyboardButton(
                    "🟢 BUKA SPOTIFY WEB PLAYER",
                    web_app=WebAppInfo(url=f"{WEBAPP_URL.rstrip('/')}/?app=music&track={vid_id}")
                )
            ],
            [
                InlineKeyboardButton("🎤 Lirik Lagu", callback_data=f"lyric_vid:{vid_id}"),
                InlineKeyboardButton("📄 File .TXT", callback_data=f"dl_txt:{vid_id}"),
                InlineKeyboardButton("⏱ File .LRC", callback_data=f"dl_lrc:{vid_id}"),
            ],
            [
                InlineKeyboardButton("🔍 Cari Lain", callback_data="m_search"),
                InlineKeyboardButton("🎲 Putar Acak", callback_data="m_rand"),
                InlineKeyboardButton("🗑️ Hapus dari Unduhan", callback_data=f"del_dl:{vid_id}"),
            ],
            [
                InlineKeyboardButton("🔙 Studio Musik", callback_data="m_menu"),
                InlineKeyboardButton("🏠 Beranda Utama", callback_data="menu_main"),
            ],
        ]

        thumb_path = service.prepare_telegram_thumbnail(vid_id) or service.get_cached_thumbnail(vid_id)
        thumb_file_obj = open(thumb_path, "rb") if thumb_path and thumb_path.exists() else None

        try:
            with open(file_path, "rb") as audio_file:
                sent_msg = await context.bot.send_audio(
                    chat_id=chat_id,
                    audio=audio_file,
                    title=clean_t,
                    performer=artist,
                    duration=dur_seconds,
                    filename=filename_mp3,
                    thumbnail=thumb_file_obj,
                    caption=caption,
                    parse_mode="HTML",
                    reply_markup=InlineKeyboardMarkup(keyboard),
                )
                if sent_msg:
                    service.update_song_tg_message(vid_id, chat_id, sent_msg.message_id)
        finally:
            if thumb_file_obj:
                try:
                    thumb_file_obj.close()
                except Exception:
                    pass

        try:
            await status_msg.delete()
        except Exception:
            pass

    except Exception as e:
        logger.error(f"Error saat memproses audio {vid_id}: {e}", exc_info=True)
        await status_msg.edit_text(
            f"❌ Terjadi kesalahan saat memproses audio: {e}",
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")]])
        )


async def lyric_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan teks lirik lagu yang mudah dibaca langsung di chat dengan pemisahan bait rapi."""
    query = update.callback_query
    try:
        await query.answer("📜 Memuat lirik lagu...")
    except Exception:
        pass

    data = query.data
    vid_id = data.split(":")[1] if ":" in data else (data.split("_", 1)[1] if "_" in data else data)

    song_info = service.get_or_fetch_song_meta(vid_id)
    title = song_info.get("title", "Lagu Pilihan")
    artist = song_info.get("artist", "")
    clean_t = clean_display_title(title)

    header = app_header(
        title="MENGAMBIL LIRIK",
        subtitle=clean_html(clean_t[:24]),
        breadcrumb="BERANDA › MUSIK › LIRIK"
    )
    status_msg = await query.message.reply_text(
        f"{header}\n\n<i>Sedang mengambil lirik berstruktur rapi di database...</i>",
        parse_mode="HTML"
    )

    lyrics = await service.fetch_lyrics(clean_t, artist)
    has_valid_lyrics = bool(lyrics and not lyrics.startswith("Maaf,"))

    if has_valid_lyrics:
        keyboard = [
            [
                InlineKeyboardButton("📄 Unduh File .TXT", callback_data=f"dl_txt:{vid_id}"),
                InlineKeyboardButton("⏱ Unduh File .LRC", callback_data=f"dl_lrc:{vid_id}"),
            ],
            [InlineKeyboardButton("❌ Tutup Jendela Lirik", callback_data="close_lyric")],
        ]

        if len(lyrics) > 3500:
            safe_lyrics = lyrics[:3500]
            last_break = safe_lyrics.rfind("\n\n")
            if last_break > 2500:
                safe_lyrics = safe_lyrics[:last_break] + "\n\n...(Lirik lengkap tersedia di file unduhan .txt)"
        else:
            safe_lyrics = lyrics

        lyric_box = (
            "<b>L I R I K   L A G U</b>\n"
            f"<i>{clean_html(clean_t)} — {clean_html(artist)}</i>\n\n"
            f"<blockquote expandable>\n{clean_html(safe_lyrics)}\n</blockquote>\n\n"
            f"{divider()}\n"
            "💡 <i>Ketuk blok lirik di atas untuk memperluas / unduh berkas di bawah:</i>"
        )
    else:
        keyboard = [
            [InlineKeyboardButton("🔍 Cari Lagu Lain", callback_data="m_search")],
            [InlineKeyboardButton("❌ Tutup Pesan", callback_data="close_lyric")],
        ]
        lyric_box = (
            f"{app_header(title='LIRIK TIDAK TERSEDIA', subtitle=clean_html(clean_t[:24]))}\n\n"
            f"{alert_box('Maaf, lirik resmi untuk lagu ini belum tersedia di database LRCLIB.', level='warning', title='LIRIK KOSONG')}\n\n"
            "Kamu tetap dapat menikmati alunan musik berkualitas tinggi MP3 320kbps!"
        )

    await status_msg.edit_text(lyric_box, reply_markup=InlineKeyboardMarkup(keyboard), parse_mode="HTML")


async def download_txt_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mengirimkan file lirik teks berstruktur rapi (.txt) persis format koleksi Playlist/lyrics."""
    query = update.callback_query
    try:
        await query.answer("📄 Menyiapkan file .txt...")
    except Exception:
        pass

    data = query.data
    vid_id = data.split(":")[1] if ":" in data else data

    song_info = service.get_or_fetch_song_meta(vid_id)
    title = song_info.get("title", "Lagu Pilihan")
    artist = song_info.get("artist", "Artis")
    clean_t = clean_display_title(title)

    txt_file = service.get_txt_file(vid_id)

    if not txt_file:
        structured = await service.fetch_lyrics(clean_t, artist)
        if structured and not structured.startswith("Maaf,"):
            txt_path = service.DOWNLOAD_DIR / f"{vid_id}.txt"
            with open(txt_path, "w", encoding="utf-8") as f:
                f.write(structured)
            txt_file = txt_path

    if not txt_file or not txt_file.exists():
        await query.answer("⚠️ File teks lirik tidak ditemukan di database.", show_alert=True)
        return

    safe_artist = service.sanitize_filename(artist)
    safe_title = service.sanitize_filename(clean_t)
    doc_name = f"{safe_artist} - {safe_title}.txt"

    caption = (
        "<b>─── 📄 FILE LIRIK TEKS (.TXT) ───</b>\n\n"
        f"🎵 <b>Judul :</b> <code>{clean_html(clean_t)}</code>\n"
        f"👤 <b>Artis :</b> <code>{clean_html(artist)}</code>\n"
        "📋 <b>Format:</b> Teks berstruktur per bait rapi\n\n"
        "💡 <i>Buka di editor teks, catatan HP, atau baca santai saat berkaraoke!</i>"
    )

    try:
        with open(txt_file, "rb") as f:
            await context.bot.send_document(
                chat_id=query.message.chat_id,
                document=f,
                filename=doc_name,
                caption=caption,
                parse_mode="HTML"
            )
    except Exception as e:
        logger.error(f"Gagal mengirim file txt: {e}")
        await query.message.reply_text("❌ Gagal mengirimkan file lirik .txt.")


async def download_lrc_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mengirimkan file lirik sinkron (.lrc) langsung ke pengguna."""
    query = update.callback_query
    try:
        await query.answer("⏱ Menyiapkan file .lrc...")
    except Exception:
        pass

    data = query.data
    vid_id = data.split(":")[1] if ":" in data else data

    song_info = service.get_or_fetch_song_meta(vid_id)
    title = song_info.get("title", "Lagu Pilihan")
    artist = song_info.get("artist", "Artis")
    clean_t = clean_display_title(title)

    lrc_file = service.get_lrc_file(vid_id)

    if not lrc_file:
        synced_lyr, plain_lyr, lrc_dur, is_synced = await asyncio.to_thread(
            service.fetch_lyrics_from_lrclib,
            artist, clean_t, song_info.get("duration")
        )
        lyrics = synced_lyr or plain_lyr
        if lyrics:
            lrc_path = service.DOWNLOAD_DIR / f"{vid_id}.lrc"
            with open(lrc_path, "w", encoding="utf-8") as f:
                f.write(lyrics)
            lrc_file = lrc_path

    if not lrc_file or not lrc_file.exists():
        await query.answer("⚠️ File lirik sinkron (.lrc) tidak ditemukan di database LRCLIB.", show_alert=True)
        return

    safe_artist = service.sanitize_filename(artist)
    safe_title = service.sanitize_filename(clean_t)
    doc_name = f"{safe_artist} - {safe_title}.lrc"

    caption = (
        "<b>─── ⏱ FILE LIRIK SINKRON (.LRC) ───</b>\n\n"
        f"🎵 <b>Judul :</b> <code>{clean_html(clean_t)}</code>\n"
        f"👤 <b>Artis :</b> <code>{clean_html(artist)}</code>\n"
        "⏱ <b>Status:</b> Auto-Sync Akurat (LRCLIB)\n\n"
        "💡 <i>Dapat diputar di Musicolet, Samsung Music, atau PC "
        "agar lirik berjalan otomatis mengikuti ketukan lagu!</i>"
    )

    try:
        with open(lrc_file, "rb") as f:
            await context.bot.send_document(
                chat_id=query.message.chat_id,
                document=f,
                filename=doc_name,
                caption=caption,
                parse_mode="HTML"
            )
    except Exception as e:
        logger.error(f"Gagal mengirim file lrc: {e}")
        await query.message.reply_text("❌ Gagal mengirimkan file lirik .lrc.")


async def close_lyric_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menutup pesan lirik lagu."""
    query = update.callback_query
    try:
        await query.answer("Lirik ditutup.")
        await query.message.delete()
    except Exception:
        pass


async def cached_songs_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan daftar lagu yang tersimpan di penyimpanan unduhan lokal secara rapi (Cermin 1:1 Tab Diunduh)."""
    if update.callback_query:
        try:
            await update.callback_query.answer("📂 Membuka Koleksi Unduhan...")
        except Exception:
            pass

    cached = service.get_all_cached_songs(only_user_downloaded=True)
    if not cached:
        header = app_header(
            title="KOLEKSI UNDUHAN",
            subtitle="Penyimpanan Kosong",
            breadcrumb="BERANDA › MUSIK › UNDUHAN"
        )
        text = (
            f"{header}\n\n"
            f"{card_box('Belum ada lagu yang tersimpan di koleksi unduhan server.\n\nSetiap lagu yang kamu unduh dari WebApp ShedapMusic (tab Diunduh) atau dari bot akan otomatis tersimpan dalam format MP3 320kbps dan siap diputar offline kapan saja!')}\n\n"
            f"{divider()}\n"
            f"{cta_prompt('Sentuh tombol di bawah untuk mulai mencari musik:')}"
        )
        keyboard = [
            [InlineKeyboardButton("🔍 Cari Lagu Sekarang", callback_data="m_search")],
            [InlineKeyboardButton("📋 Lihat Playlist Hits", callback_data="m_cats")],
            [InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")],
        ]
        if update.callback_query:
            await safe_edit_message(update.callback_query, text, reply_markup=InlineKeyboardMarkup(keyboard), toast="📂 Unduhan Kosong")
        else:
            await update.message.reply_text(text, reply_markup=InlineKeyboardMarkup(keyboard), parse_mode="HTML")
        return

    total_bytes = 0
    for item in cached:
        p = Path(item.get("path", ""))
        if p.exists():
            total_bytes += p.stat().st_size

    header = app_header(
        title="KOLEKSI UNDUHAN",
        subtitle=f"{len(cached)} Lagu Siap Diputar",
        breadcrumb="BERANDA › MUSIK › UNDUHAN"
    )
    text_lines = [
        f"{header}\n",
        f"📊 <b>Total Tersimpan:</b> <code>{len(cached)} lagu</code> ({format_bytes(total_bytes)})\n",
        "⚡ <i>Tersinkronisasi 1:1 dengan tab 'Diunduh' di ShedapMusic WebApp!</i>\n",
    ]
    buttons = []

    for idx, item in enumerate(cached[:15], 1):
        clean_t = clean_display_title(item["title"])
        badges = []
        if item.get("has_lrc"):
            badges.append("LRC")
        if item.get("has_txt"):
            badges.append("TXT")
        badge_str = f" · 🏷️ [{'/'.join(badges)}]" if badges else ""

        text_lines.append(
            list_tile(
                index=idx,
                title=clean_html(clean_t),
                subtitle=f"👤 {clean_html(item['artist'])}",
                extra=f"⏱ {item['duration_str']} · 💾 {item['size_mb']}{badge_str}"
            )
        )
        text_lines.append("")
        short_title = short_button_title(clean_t, max_len=20)
        idx_str = f"{idx:02d}."
        buttons.append([
            InlineKeyboardButton(
                f"⚡ {idx_str} {short_title}",
                callback_data=f"play_vid:{item['id']}"
            ),
            InlineKeyboardButton(
                "🗑️",
                callback_data=f"del_dl:{item['id']}"
            )
        ])

    if len(cached) > 15:
        text_lines.append(f"<i>...dan {len(cached) - 15} lagu lainnya. Buka WebApp untuk memutar seluruh daftar!</i>\n")

    text_lines.append(f"\n{divider()}\n{cta_prompt('Sentuh lagu di bawah untuk memutar instan:')}")
    buttons.append([
        InlineKeyboardButton("🗑️ Bersihkan Semua Unduhan", callback_data="m_delcache"),
        InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu"),
    ])

    if update.callback_query:
        await safe_edit_message(update.callback_query, "\n".join(text_lines), reply_markup=InlineKeyboardMarkup(buttons), toast="📂 Koleksi Unduhan")
    else:
        await update.message.reply_text("\n".join(text_lines), reply_markup=InlineKeyboardMarkup(buttons), parse_mode="HTML")


async def clear_cache_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menghapus seluruh cache file musik dan lirik dengan konfirmasi jelas."""
    query = update.callback_query
    deleted_count = await asyncio.to_thread(service.clear_cache)
    header = app_header(
        title="UNDUHAN DIBERSIHKAN",
        subtitle="Penyimpanan Dikosongkan",
        breadcrumb="BERANDA › MUSIK › UNDUHAN BERSIH"
    )
    text = (
        f"{header}\n\n"
        f"{card_box(f'✅ Berhasil menghapus <b>{deleted_count}</b> berkas audio &amp; pesan chat dari server.\n\nPenyimpanan unduhan kini telah kembali bersih.')}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh menu di bawah untuk melanjutkan:')}"
    )
    keyboard = [
        [InlineKeyboardButton("🔍 Cari Lagu Baru", callback_data="m_search")],
        [InlineKeyboardButton("🔙 Menu Musik", callback_data="m_menu")],
    ]
    await safe_edit_message(query, text, reply_markup=InlineKeyboardMarkup(keyboard), toast="🗑️ Unduhan Dikosongkan")


async def delete_download_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menghapus satu lagu dari koleksi unduhan disk & chat Telegram (Smart Sync 1:1)."""
    query = update.callback_query
    data = query.data
    vid_id = data.split(":")[1] if ":" in data else data

    from modules.common.telegram_sync import delete_song_fully
    res = delete_song_fully(vid_id)

    try:
        await query.answer("🗑️ Lagu dihapus dari Unduhan & Chat!", show_alert=False)
    except Exception:
        pass

    # Jika tombol ditekan pada pesan audio, hapus pesan audionya
    if query.message and query.message.audio:
        try:
            await query.message.delete()
            return
        except Exception:
            pass

    # Jika ditekan pada menu Koleksi Unduhan, perbarui daftarnya
    await cached_songs_callback(update, context)
