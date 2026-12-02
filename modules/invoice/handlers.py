"""
Telegram Bot Handlers untuk Modul ShedapInvoice.
Menampilkan ringkasan omzet Lunas, tagihan Menunggu Pembayaran, dan tombol WebApp.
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
    clean_html,
)
from .constants import format_rupiah
from .service import get_summary, get_profile

logger = logging.getLogger("InvoiceHandlers")


def _invoice_webapp_button(label: str = "🧾  BUKA SHEDAPINVOICE") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=invoice"))]
    return []


async def invoice_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan ringkasan buku besar ShedapInvoice dan tombol buka Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    summary = get_summary(user_id)
    profile = get_profile(user_id)

    biz_title = clean_html(profile.get("business_name") or "Usaha Belum Diatur")
    header = app_header(
        title="SHEDAPINVOICE",
        subtitle="Nota, Invoice & Kwitansi Digital",
        breadcrumb="BERANDA › SHEDAPINVOICE",
        badge_text="PDF & PNG",
    )

    ledger_card = card_box(
        f"🏢 <b>Profil Usaha:</b> {biz_title}\n"
        f"📄 <b>Total Dokumen:</b> <code>{summary['total_count']}</code> berkas\n"
        f"✅ <b>Sudah Lunas:</b> <code>{format_rupiah(summary['paid_total'])}</code> ({summary['paid_count']})\n"
        f"⏳ <b>Menunggu Pembayaran:</b> <code>{format_rupiah(summary['pending_total'])}</code> ({summary['pending_count']})"
    )

    feat_card = card_box(
        "✨ <b>Keunggulan ShedapInvoice:</b>\n"
        "• Buat <b>Invoice, Kwitansi (Terbilang Otomatis), & Nota</b>\n"
        "• Tanda tangan digital langsung di layar HP\n"
        "• Ekspor instan ke <b>PDF A4</b> & <b>Gambar PNG HD</b>\n"
        "• Kirim dokumen langsung ke chat Telegram Anda"
    )

    body = (
        f"{header}\n\n{ledger_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Kelola tagihan, nota & tanda tangan di Mini App:')}"
    )

    keyboard = []
    wa_btn = _invoice_webapp_button()
    if wa_btn:
        keyboard.append(wa_btn)
    keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

    await msg.reply_text(
        body,
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )
