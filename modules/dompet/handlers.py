"""
Telegram Bot Handlers untuk Modul ShedapDompet.
Menangani perintah /dompet, /catat, dan callback batalkan transaksi.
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
from .constants import (
    format_rupiah,
    get_category_meta,
    parse_quick_input,
)
from .service import (
    add_transaction,
    delete_transaction,
    get_monthly_summary,
)

logger = logging.getLogger("DompetHandlers")


def _dompet_webapp_button(label: str = "💸  BUKA SHEDAPDOMPET") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=dompet"))]
    return []


async def dompet_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan ringkasan keuangan bulan ini + tombol membuka Mini App ShedapDompet."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    summary = get_monthly_summary(user_id)

    header = app_header(
        title="SHEDAPDOMPET",
        subtitle="Catatan Keuangan & Split Bill",
        breadcrumb="BERANDA › SHEDAPDOMPET",
        badge_text=summary["month"],
    )

    budget_line = ""
    if summary["monthly_budget"] > 0:
        pct = summary["budget_used_pct"]
        status_icon = "🟢" if pct < 75 else ("🟡" if pct <= 100 else "🔴")
        budget_line = (
            f"\n🎯 <b>Budget:</b> {format_rupiah(summary['monthly_budget'])} "
            f"({status_icon} {pct:.1f}% terpakai)"
        )

    net_sign = "+" if summary["net_balance"] > 0 else ""
    summary_card = card_box(
        f"💸 <b>Pengeluaran Bulan Ini:</b> <code>{format_rupiah(summary['total_expense'])}</code>\n"
        f"💰 <b>Pemasukan Bulan Ini:</b> <code>{format_rupiah(summary['total_income'])}</code>\n"
        f"⚖️ <b>Arus Kas Bersih:</b> <code>{net_sign}{format_rupiah(summary['net_balance'])}</code>\n"
        f"📅 <b>Hari Ini:</b> <code>{format_rupiah(summary['today_expense'])}</code>"
        f"{budget_line}"
    )

    tips_card = card_box(
        "⚡ <b>Catat Kilat dari Chat:</b>\n"
        "• <code>/catat kopi kenangan 25rb</code>\n"
        "• <code>/catat bensin pertalite 50k</code>\n"
        "• <code>/catat +gaji 5jt</code>"
    )

    body = f"{header}\n\n{summary_card}\n\n{tips_card}\n\n{divider()}\n{cta_prompt('Kelola grafik, budget & split bill di Mini App:')}"

    keyboard = []
    wa_btn = _dompet_webapp_button()
    if wa_btn:
        keyboard.append(wa_btn)
    keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

    await msg.reply_text(
        body,
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )


async def catat_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Mencatat transaksi pengeluaran atau pemasukan secara cepat via chat."""
    msg = update.message or update.effective_message
    if not msg:
        return

    raw_text = " ".join(context.args).strip() if context.args else ""
    if not raw_text:
        header = app_header(
            title="CATAT KILAT DOMPET",
            subtitle="Format Input Cepat",
            breadcrumb="SHEDAPDOMPET › /CATAT",
        )
        guide = card_box(
            "✍️ <b>Contoh penggunaan:</b>\n"
            "• <code>/catat kopi 25rb</code>\n"
            "• <code>/catat makan siang 35.000</code>\n"
            "• <code>/catat bensin 50k</code>\n"
            "• <code>/catat +gaji 5jt</code> <i>(pakai + untuk pemasukan)</i>\n"
            "• <code>/catat +freelance desain 350rb</code>"
        )
        keyboard = []
        wa_btn = _dompet_webapp_button("💸 Buka ShedapDompet")
        if wa_btn:
            keyboard.append(wa_btn)
        keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])

        await msg.reply_text(
            f"{header}\n\n{guide}",
            reply_markup=InlineKeyboardMarkup(keyboard),
            parse_mode="HTML",
        )
        return

    parsed = parse_quick_input(raw_text)
    if not parsed:
        await msg.reply_text(
            "⚠️ Nominal tidak dikenali.\n"
            "Contoh yang benar: <code>/catat kopi 25rb</code> atau <code>/catat +gaji 5jt</code>",
            parse_mode="HTML",
        )
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    tx = add_transaction(
        user_id=user_id,
        tx_type=parsed["type"],
        amount=parsed["amount"],
        category=parsed["category"],
        note=parsed["note"],
    )
    summary = get_monthly_summary(user_id)
    meta = get_category_meta(tx["category"], tx["type"])
    is_income = tx["type"] == "income"
    tipe_label = "PEMASUKAN" if is_income else "PENGELUARAN"
    badge_emoji = "💰" if is_income else "💸"

    header = app_header(
        title="TRANSAKSI TERCATAT",
        subtitle=f"{meta['emoji']} {meta['label']}",
        breadcrumb="SHEDAPDOMPET › CATAT CEPAT",
        badge_text=tipe_label,
    )

    detail_card = card_box(
        f"{badge_emoji} <b>Nominal:</b> <code>{format_rupiah(tx['amount'])}</code>\n"
        f"🏷️ <b>Kategori:</b> {meta['emoji']} {clean_html(meta['label'])}\n"
        f"📝 <b>Catatan:</b> {clean_html(tx['note'])}\n"
        f"📅 <b>Tanggal:</b> <code>{tx['tx_date']}</code>\n\n"
        f"📊 <b>Pengeluaran Hari Ini:</b> <code>{format_rupiah(summary['today_expense'])}</code>\n"
        f"📆 <b>Total Bulan Ini:</b> <code>{format_rupiah(summary['total_expense'])}</code>"
    )

    keyboard = [
        [InlineKeyboardButton("↩️ Batalkan Transaksi Ini", callback_data=f"dompet_undo:{tx['id']}")]
    ]
    wa_btn = _dompet_webapp_button("💸 Buka ShedapDompet")
    if wa_btn:
        keyboard.append(wa_btn)

    await msg.reply_text(
        f"{header}\n\n{detail_card}",
        reply_markup=InlineKeyboardMarkup(keyboard),
        parse_mode="HTML",
    )


async def dompet_undo_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Membatalkan (menghapus) transaksi yang baru saja dicatat lewat /catat."""
    query = update.callback_query
    if not query:
        return
    await query.answer()

    data = query.data or ""
    try:
        tx_id = int(data.split(":", 1)[1])
    except (IndexError, ValueError):
        await query.edit_message_text("⚠️ ID transaksi tidak valid.")
        return

    user_id = str(query.from_user.id) if query.from_user else "default"
    deleted = delete_transaction(user_id, tx_id)

    if deleted:
        await query.edit_message_text(
            "↩️ <b>Transaksi berhasil dibatalkan dan dihapus.</b>\n"
            "Ketik <code>/dompet</code> untuk melihat ringkasan terbaru.",
            parse_mode="HTML",
        )
    else:
        await query.edit_message_text(
            "ℹ️ Transaksi ini sudah dihapus sebelumnya atau tidak ditemukan."
        )
