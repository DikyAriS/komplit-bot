import os
import time
import asyncio
import logging
from pathlib import Path
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import ContextTypes

from .constants import SUPPORTED_CONVERSIONS, FORMAT_LABELS, FORMAT_BUTTON_LABELS, CATEGORY_DETAILS
from . import service
from .service import CONVERTER_TEMP_DIR
from modules.general.banner_gen import get_converter_banner
from modules.general.ui import (
    app_header,
    card_box,
    section_title,
    divider,
    cta_prompt,
    clean_html,
    clean_md,
    format_bytes,
    safe_edit_message,
    safe_edit_or_send_banner,
    EMOJI_CONVERTER,
)

logger = logging.getLogger(__name__)


async def show_converter_menu(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan Menu Utama Program Multi File Converter dengan antarmuka native modern & dynamic banner Pillow."""
    from config import WEBAPP_URL
    from telegram import WebAppInfo

    if update.callback_query:
        try:
            await update.callback_query.answer()
        except Exception:
            pass

    banner_path = get_converter_banner()

    header = app_header(
        title="MULTI FILE CONVERTER",
        subtitle="Universal Document & Media Converter Studio",
        breadcrumb="BERANDA › FILE CONVERTER",
        badge_text="WEB APP",
    )
    intro_card = card_box(
        "🔄 <b>Konversi Cepat Mandiri di Web App</b>\n"
        "Semua proses konversi berkas (Dokumen, Spreadsheet, Gambar, Audio, Video) "
        "kini beroperasi <b>100% mandiri</b> di dalam <b>Telegram Web App</b>.\n\n"
        "Cukup pilih berkas dari memori perangkat kamu, tentukan format tujuan, dan berkas "
        "hasil konversi akan langsung terunduh secara otomatis ke HP/komputer!"
    )
    formats_list = (
        f"{section_title('KATEGORI FORMAT TERSEDIA DI WEB APP', icon='🟨')}\n"
        "• 📄 <b>Dokumen:</b> PDF, Word (DOCX), PPTX, ODT, RTF, TXT, MD\n"
        "• 📊 <b>Spreadsheet:</b> Excel (XLSX), ODS, CSV\n"
        "• 🖼️ <b>Gambar:</b> JPG, PNG, WEBP, BMP, ICO\n"
        "• 🎵 <b>Audio:</b> MP3, M4A, WAV, OGG, FLAC\n"
        "• 🎬 <b>Video &amp; GIF:</b> MP4, MKV, WEBM, GIF"
    )
    body = (
        f"{header}\n\n"
        f"{intro_card}\n\n"
        f"{formats_list}\n\n"
        f"{divider()}\n"
        f"{cta_prompt('Sentuh tombol peluncur di bawah untuk membuka Shedap Convert:')}"
    )
    keyboard = [
        [InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter"))],
        [
            InlineKeyboardButton("📋 Rincian Format", callback_data="conv_formats"),
            InlineKeyboardButton("📤 Panduan Berkas", callback_data="conv_prompt"),
        ],
        [
            InlineKeyboardButton("🚀 BUKA SHEDAP OS", web_app=WebAppInfo(url=WEBAPP_URL)),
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
            toast="🔄 File Converter"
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
                logger.warning(f"Gagal mengirim reply_photo di show_converter_menu: {e}")
        await update.message.reply_text(body, reply_markup=reply_markup, parse_mode="HTML")


async def converter_menu_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Callback navigasi ke menu converter."""
    if update.callback_query:
        try:
            await update.callback_query.answer("🔄 File Converter")
        except Exception:
            pass
    await show_converter_menu(update, context)


async def show_formats_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan pilihan kategori daftar format lengkap dalam grid 2 kolom rapi."""
    query = update.callback_query
    try:
        await query.answer("📋 Format Konversi")
    except Exception:
        pass

    header = app_header(
        title="RINCIAN FORMAT KONVERSI",
        subtitle="Pilih Kategori Dokumen / Media",
        breadcrumb="🏠 Beranda › 🔄 Converter › 📋 Format"
    )
    body = (
        f"{header}\n\n"
        "Pilih salah satu kategori di bawah ini untuk melihat seluruh kombinasi "
        "konversi berkas yang didukung:\n\n"
        f"{divider()}\n"
        "👇 <b>PILIH KATEGORI FORMAT:</b>"
    )
    keyboard = [
        [
            InlineKeyboardButton("📄 Dokumen & Kantor", callback_data="conv_cat:doc"),
            InlineKeyboardButton("🖼️ Gambar & Grafis", callback_data="conv_cat:img"),
        ],
        [
            InlineKeyboardButton("🎵 Audio & Suara", callback_data="conv_cat:audio"),
            InlineKeyboardButton("🎬 Video & Animasi", callback_data="conv_cat:video"),
        ],
        [InlineKeyboardButton("🔙 Menu Converter", callback_data="conv_menu")],
    ]
    await safe_edit_message(query, body, reply_markup=InlineKeyboardMarkup(keyboard), toast="📋 Format Konversi")


async def show_category_formats_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan rincian format untuk kategori tertentu."""
    query = update.callback_query
    cat_key = query.data.split(":")[1]
    cat_info = CATEGORY_DETAILS.get(cat_key)

    if not cat_info:
        await safe_edit_message(
            query,
            "Kategori tidak ditemukan.",
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🔙 Kembali", callback_data="conv_formats")]])
        )
        return

    try:
        await query.answer(f"📋 {cat_info['title']}")
    except Exception:
        pass

    header = app_header(
        title=cat_info['title'],
        subtitle="Format yang Didukung",
        breadcrumb=f"🏠 Beranda › 🔄 Converter › 📋 {cat_info['title'][:12]}"
    )
    body = (
        f"{header}\n\n"
        f"{cat_info['description']}\n\n"
        f"{divider()}\n"
        "💡 <b>Tips:</b> Kamu bisa langsung mengirimkan berkas format di atas ke chat ini kapan saja!"
    )
    keyboard = [
        [InlineKeyboardButton("🔙 Kategori Lain", callback_data="conv_formats")],
        [InlineKeyboardButton("🏠 Menu Converter", callback_data="conv_menu")],
    ]
    await safe_edit_message(query, body, reply_markup=InlineKeyboardMarkup(keyboard), toast=f"📋 {cat_info['title']}")


async def prompt_upload_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Memberikan instruksi pengiriman berkas dengan rapi."""
    query = update.callback_query
    try:
        await query.answer("📤 Panduan Berkas")
    except Exception:
        pass

    header = app_header(
        title="PANDUAN PENGIRIMAN BERKAS",
        subtitle="Kirim Berkas Langsung ke Chat",
        breadcrumb="🏠 Beranda › 🔄 Converter › 📤 Upload"
    )
    body = (
        f"{header}\n\n"
        "Silakan lampirkan berkas yang ingin kamu konversi langsung di chat ini:\n\n"
        "✦ <b>FORMAT YANG DIDUKUNG:</b>\n"
        "• 📄 <b>Dokumen:</b> PDF, DOCX, PPTX, ODT, TXT\n"
        "• 📊 <b>Spreadsheet:</b> XLSX, ODS, CSV\n"
        "• 🖼️ <b>Gambar:</b> JPG, PNG, WEBP, BMP, ICO\n"
        "• 🎵 <b>Audio:</b> MP3, M4A, WAV, OGG, FLAC\n"
        "• 🎬 <b>Video / GIF:</b> MP4, MKV, WEBM, MOV, GIF\n\n"
        f"{divider()}\n"
        "⚡ <i>Batas maksimal ukuran berkas: 20 MB (standar bot Telegram)</i>"
    )
    keyboard = [[InlineKeyboardButton("❌ Batal / Kembali", callback_data="conv_menu")]]
    await safe_edit_message(query, body, reply_markup=InlineKeyboardMarkup(keyboard), toast="📤 Panduan Berkas")


async def cancel_conversion_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Membatalkan pemilihan format konversi."""
    query = update.callback_query
    try:
        await query.answer("Konversi dibatalkan.", show_alert=False)
    except Exception:
        pass
    context.user_data.pop("conv_pending", None)
    await show_converter_menu(update, context)


async def handle_incoming_file(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    Handler utama saat pengguna mengunggah file.
    Mendeteksi format file dan menampilkan tombol pilihan format tujuan dalam grid rapi.
    """
    message = update.message
    file_id = None
    file_name = None
    file_size = 0

    if message.document:
        doc = message.document
        file_id = doc.file_id
        file_name = doc.file_name or "document"
        file_size = doc.file_size or 0

    elif message.photo:
        photo = message.photo[-1]
        file_id = photo.file_id
        file_name = f"photo_{photo.file_unique_id[:8]}.jpg"
        file_size = photo.file_size or 0

    elif message.audio:
        aud = message.audio
        file_id = aud.file_id
        file_name = aud.file_name or f"audio_{aud.file_unique_id[:8]}.mp3"
        file_size = aud.file_size or 0

    elif message.voice:
        voice = message.voice
        file_id = voice.file_id
        file_name = f"voice_{voice.file_unique_id[:8]}.ogg"
        file_size = voice.file_size or 0

    elif message.video:
        vid = message.video
        file_id = vid.file_id
        file_name = vid.file_name or f"video_{vid.file_unique_id[:8]}.mp4"
        file_size = vid.file_size or 0

    elif message.animation:
        anim = message.animation
        file_id = anim.file_id
        file_name = anim.file_name or f"animation_{anim.file_unique_id[:8]}.gif"
        file_size = anim.file_size or 0

    if not file_id:
        return

    from config import WEBAPP_URL
    from telegram import WebAppInfo

    src_ext = Path(file_name).suffix.lower().replace(".", "").strip()
    target_formats = SUPPORTED_CONVERSIONS.get(src_ext, [])

    if target_formats:
        context.user_data["conv_pending"] = {
            "file_id": file_id,
            "filename": file_name,
            "src_ext": src_ext,
        }
        buttons = []
        row = []
        for tgt in target_formats:
            label = FORMAT_BUTTON_LABELS.get(tgt, f"📦 .{tgt.upper()}")
            row.append(InlineKeyboardButton(label, callback_data=f"conv_to:{tgt}"))
            if len(row) == 2:
                buttons.append(row)
                row = []
        if row:
            buttons.append(row)

        buttons.append([
            InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter")),
        ])
        buttons.append([
            InlineKeyboardButton("❌ Batal", callback_data="conv_cancel"),
            InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main"),
        ])

        header = app_header(
            title="PILIH FORMAT TUJUAN",
            subtitle=f"Berkas: .{src_ext.upper()} ➔ ?",
            breadcrumb="BERANDA › SHEDAP CONVERT",
            badge_text="CONVERTER",
        )
        info_card = card_box(
            f"📁 Berkas: <code>{clean_html(file_name)}</code> ({format_bytes(file_size)})\n\n"
            "Pilih format tujuan di bawah untuk konversi langsung di chat Telegram, "
            "atau sentuh <b>BUKA SHEDAP CONVERT</b> untuk memprosesnya di Web App:"
        )
        await message.reply_text(
            f"{header}\n\n{info_card}",
            reply_markup=InlineKeyboardMarkup(buttons),
            parse_mode="HTML"
        )
        return

    # Jika format berkas belum didukung
    header = app_header(
        title="FORMAT TIDAK DIDUKUNG",
        subtitle=f"Berkas: .{src_ext.upper() if src_ext else 'UNKNOWN'}",
        breadcrumb="BERANDA › SHEDAP CONVERT",
        badge_text="CONVERTER",
    )
    info_card = card_box(
        f"📁 Berkas: <code>{clean_html(file_name)}</code> ({format_bytes(file_size)})\n\n"
        f"⚠️ Format berkas <code>.{clean_html(src_ext)}</code> belum didukung untuk konversi otomatis.\n"
        "Silakan periksa daftar format yang didukung melalui tombol di bawah:"
    )
    keyboard = [
        [InlineKeyboardButton("📋 Rincian Format", callback_data="conv_formats")],
        [InlineKeyboardButton("🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter"))],
        [InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")],
    ]
    await message.reply_text(
        f"{header}\n\n{info_card}",
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML"
    )
    return


async def execute_conversion_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mengeksekusi proses konversi file dan mengirimkan hasilnya kembali."""
    query = update.callback_query
    try:
        await query.answer("⚙️ Memulai proses konversi...")
    except Exception:
        pass

    pending = context.user_data.get("conv_pending")
    if not pending:
        await safe_edit_message(
            query,
            "⚠️ Sesi konversi telah kedaluwarsa. Silakan kirimkan kembali berkas yang ingin kamu konversi.",
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🏠 Menu Converter", callback_data="conv_menu")]])
        )
        return

    target_ext = query.data.split(":")[1]
    file_id = pending["file_id"]
    src_name = pending["filename"]
    src_ext = pending["src_ext"]

    context.user_data.pop("conv_pending", None)

    header = app_header(
        title="PROSES KONVERSI BERKAS",
        subtitle=f"{src_ext.upper()} ➔ {target_ext.upper()}",
        breadcrumb="🏠 Beranda › 🔄 Converter › ⚙️ Konversi"
    )
    status_card_content = card_box(
        f"🟨 <b>Berkas :</b> <code>{clean_html(src_name)}</code>\n"
        f"🎯 <b>Target :</b> <code>.{clean_html(target_ext.upper())}</code>\n"
        f"🟠 <b>Status :</b> <code>Mengunduh &amp; Mentranscode...</code>"
    )
    status_msg = await query.message.reply_text(
        f"{header}\n\n{status_card_content}\n\n<i>Mohon tunggu beberapa detik...</i>",
        parse_mode="HTML"
    )

    input_path = None
    output_path = None

    try:
        # Unduh file dari Telegram ke folder sementara
        telegram_file = await context.bot.get_file(file_id)
        clean_stem = "".join(c for c in Path(src_name).stem if c.isalnum() or c in ("-", "_"))[:40] or "file"
        input_filename = f"in_{query.from_user.id}_{int(time.time() * 1000)}_{clean_stem}.{src_ext}"
        input_path = str(CONVERTER_TEMP_DIR / input_filename)
        await telegram_file.download_to_drive(input_path)

        # Jalankan konversi non-blocking
        ok, output_path, msg = await asyncio.to_thread(
            service.perform_conversion_sync,
            input_path,
            target_ext
        )

        if not ok or not output_path or not os.path.exists(output_path):
            fail_header = app_header(
                title="KONVERSI GAGAL",
                subtitle="Gagal Memproses File",
                breadcrumb="BERANDA › CONVERTER › GAGAL"
            )
            err_box = card_box(
                f"🔴 <b>Error:</b> <code>{clean_html(msg)}</code>\n"
                f"🟨 <b>Berkas:</b> <code>{clean_html(src_name)}</code>"
            )
            await status_msg.edit_text(
                f"{fail_header}\n\n{err_box}\n\n"
                "Silakan coba lagi dengan format atau berkas lainnya.",
                reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🏠 Menu Converter", callback_data="conv_menu")]]),
                parse_mode="HTML"
            )
            return

        out_size = format_bytes(os.path.getsize(output_path))
        conv_card = card_box(
            f"🟢 <b>Status:</b> <code>Konversi Sukses 100%</code>\n"
            f"🟨 <b>Berkas Asal:</b> <code>{clean_html(src_name)}</code>\n"
            f"🎯 <b>Format Hasil:</b> <code>.{clean_html(target_ext.upper())}</code>\n"
            f"📊 <b>Ukuran Hasil:</b> <code>{out_size}</code>"
        )
        caption = (
            "<b>K O N V E R S I   S E L E S A I</b>\n"
            "<i>Universal Transcoding Engine</i>\n\n"
            f"{conv_card}\n\n"
            f"{divider()}\n"
            "💡 <i>Berkas siap diunduh dan dibuka langsung!</i>"
        )
        keyboard = [
            [InlineKeyboardButton("🔄 Konversi Berkas Lain", callback_data="conv_prompt")],
            [
                InlineKeyboardButton("📁 Menu Converter", callback_data="conv_menu"),
                InlineKeyboardButton("🏠 Beranda Bot", callback_data="menu_main"),
            ],
        ]

        with open(output_path, "rb") as result_file:
            await context.bot.send_document(
                chat_id=query.message.chat_id,
                document=result_file,
                filename=f"{Path(src_name).stem}_converted.{target_ext}",
                caption=caption,
                parse_mode="HTML",
                reply_markup=InlineKeyboardMarkup(keyboard),
            )

        try:
            await status_msg.delete()
        except Exception:
            pass

    except Exception as e:
        logger.error(f"Error eksekusi konversi file {src_name}: {e}", exc_info=True)
        await status_msg.edit_text(
            f"❌ Terjadi kesalahan saat memproses berkas: {e}",
            reply_markup=InlineKeyboardMarkup([[InlineKeyboardButton("🏠 Menu Converter", callback_data="conv_menu")]])
        )

    finally:
        if input_path and os.path.exists(input_path):
            try:
                os.remove(input_path)
            except Exception:
                pass
        if output_path and os.path.exists(output_path):
            try:
                os.remove(output_path)
            except Exception:
                pass
        service.cleanup_temp_files()
