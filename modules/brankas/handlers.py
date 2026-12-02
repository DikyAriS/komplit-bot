"""
Telegram Bot Handlers untuk Modul ShedapBrankas:
/brankas, /vault, dan /simpan <teks atau link>.
"""

import html
import logging
import re
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import app_header, card_box, cta_prompt, divider
from .service import create_note_or_link, get_stats_and_tags

logger = logging.getLogger("BrankasHandlers")


def _brankas_webapp_button(label: str = "🔐  BUKA SHEDAPBRANKAS VAULT") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=brankas"))]
    return []


async def brankas_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan statistik ShedapBrankas dan tombol buka Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    stats, _tags = get_stats_and_tags(user_id)

    header = app_header(
        title="SHEDAPBRANKAS",
        subtitle="Second Brain: Link, Catatan & Dokumen",
        breadcrumb="BERANDA › SHEDAPBRANKAS",
        badge_text="VAULT",
    )

    stats_card = card_box(
        f"🔐 <b>Total Tersimpan:</b> <code>{int(stats['total_count'])}</code> item "
        f"(<code>{html.escape(str(stats['total_size_label']))}</code>)\n"
        f"📝 Catatan: <code>{int(stats['note_count'])}</code> • "
        f"🔗 Link: <code>{int(stats['link_count'])}</code> • "
        f"📎 Dokumen: <code>{int(stats['file_count'])}</code>"
    )

    feat_card = card_box(
        "✨ <b>Simpan Kilat dari Chat:</b>\n"
        "• <code>/simpan https://... catatan singkat</code> — Simpan bookmark web\n"
        "• <code>/simpan Ide proyek baru minggu depan</code> — Simpan catatan cepat"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Cari atau kelola arsip Second Brain Anda di Mini App:')}"
    )

    btn_row = _brankas_webapp_button()
    markup = InlineKeyboardMarkup([btn_row]) if btn_row else None
    await msg.reply_text(body, parse_mode="HTML", reply_markup=markup)


async def simpan_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menyimpan tautan atau catatan langsung ke ShedapBrankas lewat perintah /simpan."""
    msg = update.message or update.effective_message
    if not msg:
        return

    raw_text = " ".join(context.args or []).strip()
    if not raw_text:
        await msg.reply_text(
            "🔐 <b>Cara Pakai Simpan Cepat:</b>\n"
            "<code>/simpan https://docs.python.org Referensi Python</code>\n"
            "<code>/simpan Kata sandi WiFi ruang rapat: tamu2026</code>",
            parse_mode="HTML",
        )
        return

    user_id = str(update.effective_user.id) if update.effective_user else str(msg.chat_id)
    try:
        url_match = re.search(r"https?://\S+", raw_text, flags=re.IGNORECASE)
        if url_match:
            url = url_match.group(0)
            note = re.sub(re.escape(url), "", raw_text, count=1).strip()
            item = create_note_or_link(user_id, {"kind": "link", "url": url, "content": note})
            await msg.reply_text(
                f"🔗 <b>Link Tersimpan ke Brankas!</b>\n"
                f"🌐 <b>{html.escape(item['title'])}</b>\n"
                f"<code>{html.escape(item['url'])}</code>",
                parse_mode="HTML",
            )
        else:
            item = create_note_or_link(user_id, {"kind": "note", "content": raw_text})
            await msg.reply_text(
                f"📝 <b>Catatan Tersimpan ke Brankas!</b>\n"
                f"📌 <b>{html.escape(item['title'])}</b>",
                parse_mode="HTML",
            )
    except ValueError as ve:
        await msg.reply_text(f"⚠️ {html.escape(str(ve))}", parse_mode="HTML")
