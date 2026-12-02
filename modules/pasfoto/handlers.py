"""
Telegram Bot Handlers untuk Modul ShedapPasFoto.
Menampilkan jumlah pas foto 300 DPI tersimpan, pilihan ukuran resmi & ganti latar AI, serta tombol buka Mini App.
"""

import logging
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import app_header, card_box, cta_prompt, divider
from .service import get_stats

logger = logging.getLogger("PasfotoHandlers")


def _pasfoto_webapp_button(label: str = "🪪  BUKA SHEDAPPASFOTO STUDIO") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=pasfoto"))]
    return []


async def pasfoto_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan ringkasan ShedapPasFoto dan tombol membuka Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    stats = get_stats(user_id)

    header = app_header(
        title="SHEDAPPASFOTO",
        subtitle="Studio Pas Foto 300 DPI Siap Cetak",
        breadcrumb="BERANDA › SHEDAPPASFOTO",
        badge_text="4R & A4",
    )

    stats_card = card_box(
        f"🖼️ <b>Pas Foto Tersimpan:</b> <code>{int(stats['total_count'])}</code> proyek\n"
        f"💾 <b>Total Arsip:</b> <code>{stats['total_size_label']}</code>"
    )

    feat_card = card_box(
        "✨ <b>Keunggulan ShedapPasFoto:</b>\n"
        "• <b>5 Ukuran Resmi 300 DPI</b> — 2x3, 3x4, 4x6, Paspor (3.5x4.5), &amp; Visa (5x5)\n"
        "• <b>Ganti Latar AI Lokal</b> — Merah Resmi, Biru Resmi, Putih Visa, atau warna kustom\n"
        "• <b>Lembar Cetak 4R &amp; A4</b> — Tersusun otomatis + garis potong &amp; ekspor PDF 1:1"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Buat pas foto resmi langsung dari galeri HP Anda:')}"
    )

    btn_row = _pasfoto_webapp_button()
    markup = InlineKeyboardMarkup([btn_row]) if btn_row else None
    await msg.reply_text(body, parse_mode="HTML", reply_markup=markup)
