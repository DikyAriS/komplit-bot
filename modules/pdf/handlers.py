"""
Telegram Bot Handlers untuk Modul ShedapPDF.
Menampilkan ringkasan dokumen terproses, daftar 6 alat PDF, dan tombol buka Studio Mini App.
"""

import html
import logging
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import app_header, card_box, cta_prompt, divider
from .service import get_stats

logger = logging.getLogger("PdfHandlers")


def _pdf_webapp_button(label: str = "📕  BUKA SHEDAPPDF STUDIO") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=pdf"))]
    return []


async def pdf_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan statistik ShedapPDF dan tombol membuka PDF Studio Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    stats = get_stats(user_id)

    header = app_header(
        title="SHEDAPPDF",
        subtitle="Studio Dokumen & Bindery Digital",
        breadcrumb="BERANDA › SHEDAPPDF",
        badge_text="6 ALAT PDF",
    )

    stats_card = card_box(
        f"📁 <b>Berkas Tersimpan:</b> <code>{int(stats['total_docs'])}</code> dokumen\n"
        f"📑 <b>Total Halaman:</b> <code>{int(stats['total_pages'])}</code> halaman "
        f"(<code>{html.escape(str(stats['total_size_label']))}</code>)"
    )

    feat_card = card_box(
        "🛠️ <b>6 Instrumen ShedapPDF:</b>\n"
        "• <b>Gabung PDF</b> — Satukan hingga 20 file sekaligus\n"
        "• <b>Pisah Halaman</b> — Ekstrak rentang, ganjil, genap, atau balik\n"
        "• <b>Atur &amp; Putar</b> — Geser urutan, putar 90°, atau buang halaman\n"
        "• <b>Foto ke PDF</b> — JPG/PNG ke A4, Letter, atau ukuran pas gambar\n"
        "• <b>Watermark</b> — Cap teks diagonal, tengah, atau grid beropasitas\n"
        "• <b>Kunci / Buka</b> — Enkripsi kata sandi atau buka kunci PDF"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Kelola dokumen PDF Anda lebih cepat dari Mini App:')}"
    )

    btn_row = _pdf_webapp_button()
    markup = InlineKeyboardMarkup([btn_row]) if btn_row else None
    await msg.reply_text(body, parse_mode="HTML", reply_markup=markup)
