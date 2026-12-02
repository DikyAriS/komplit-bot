"""
Telegram Bot Handlers untuk Modul ShedapKartu.
Menampilkan statistik dek/kartu/jatuh tempo/streak dan tombol buka Mini App.
"""

import logging
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import app_header, card_box, cta_prompt, divider
from .service import get_stats

logger = logging.getLogger("KartuHandlers")


def _kartu_webapp_button(label: str = "🗂️  BUKA SHEDAPKARTU STUDIO") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=kartu"))]
    return []


async def kartu_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan statistik belajar ShedapKartu dan tombol membuka Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    stats = get_stats(user_id)

    header = app_header(
        title="SHEDAPKARTU",
        subtitle="Flashcard 3D & Kuis Pintar SRS",
        breadcrumb="BERANDA › SHEDAPKARTU",
        badge_text="SM-2 SRS",
    )

    stats_card = card_box(
        f"📚 <b>Dek Aktif:</b> <code>{int(stats['total_decks'])}</code> dek "
        f"(<code>{int(stats['total_cards'])}</code> kartu)\n"
        f"⏳ <b>Siap Diulas:</b> <code>{int(stats['due_today'])}</code> kartu • "
        f"🔥 <b>Streak:</b> <code>{int(stats['streak_days'])}</code> hari"
    )

    feat_card = card_box(
        "✨ <b>Keunggulan ShedapKartu:</b>\n"
        "• <b>Flashcard 3D SM-2</b> — Penjadwalan ulang otomatis (Ulangi / Sulit / Bagus / Mudah)\n"
        "• <b>Kuis Pilihan Ganda</b> — Uji ingatan multi-pelajaran lengkap dengan skor instan\n"
        "• <b>4 Paket Pemula &amp; Bulk Import</b> — Pasang langsung atau tempel daftar Pertanyaan | Jawaban"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Mulai sesi ulas atau buat dek belajar Anda:')}"
    )

    btn_row = _kartu_webapp_button()
    markup = InlineKeyboardMarkup([btn_row]) if btn_row else None
    await msg.reply_text(body, parse_mode="HTML", reply_markup=markup)
