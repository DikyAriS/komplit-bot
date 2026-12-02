"""
Telegram Bot Handlers untuk Modul ShedapCV.
Menampilkan jumlah CV tersimpan, skor ATS tertinggi, dan tombol buka Mini App.
"""

import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import (
    app_header,
    card_box,
    divider,
    cta_prompt,
)
from .service import get_stats

logger = logging.getLogger("CvHandlers")


def _cv_webapp_button(label: str = "📄  BUKA SHEDAPCV STUDIO") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=cv"))]
    return []


async def cv_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan statistik ShedapCV dan tombol membuka Studio Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    stats = get_stats(user_id)

    header = app_header(
        title="SHEDAPCV",
        subtitle="ATS-Friendly CV & Surat Lamaran",
        breadcrumb="BERANDA › SHEDAPCV",
        badge_text="PDF & DOCX",
    )

    stats_card = card_box(
        f"📂 <b>CV Tersimpan:</b> <code>{stats['total_count']}</code> versi\n"
        f"🎯 <b>Skor ATS Tertinggi:</b> <code>{stats['best_ats']}/100</code>"
    )

    feat_card = card_box(
        "✨ <b>Keunggulan ShedapCV:</b>\n"
        "• Format 1-kolom bersih ramah mesin <b>ATS</b> (Harvard, Executive, Minimal)\n"
        "• Hitung <b>Skor Kesiapan ATS</b> & tips perbaikan otomatis\n"
        "• Susun <b>Surat Lamaran Kerja</b> ID/EN otomatis dari data CV\n"
        "• Ekspor langsung ke <b>PDF</b> & <b>Word (.docx)</b> + kirim ke Telegram"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Susun CV ATS & Surat Lamaran profesional Anda:')}"
    )

    keyboard = []
    wa_btn = _cv_webapp_button()
    if wa_btn:
        keyboard.append(wa_btn)
    keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

    await msg.reply_text(
        body,
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )
