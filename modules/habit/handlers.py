"""
Telegram Bot Handlers untuk Modul ShedapHabit & Reminder:
/habit, /ingatkan HH:MM Pesan, dan tombol inline habit_done:<id>.
"""

import html
import logging
import re
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import app_header, card_box, cta_prompt, divider
from .constants import validate_date_str, validate_time_str
from .service import create_reminder, get_overview, mark_habit_done

logger = logging.getLogger("HabitHandlers")


def _habit_webapp_button(label: str = "🌿  BUKA SHEDAPHABIT & PENGINGAT") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=habit"))]
    return []


async def habit_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menampilkan ringkasan kebiasaan hari ini, streak terbaik, dan tombol Mini App."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    ov = get_overview(user_id)
    st = ov["stats"]

    header = app_header(
        title="SHEDAPHABIT",
        subtitle="Pelacak Kebiasaan & Pengingat Telegram",
        breadcrumb="BERANDA › SHEDAPHABIT",
        badge_text="STREAK & 28D",
    )

    stats_card = card_box(
        f"✅ <b>Progres Hari Ini:</b> <code>{int(st['completed_count'])}/{int(st['total_habits'])}</code> "
        f"(<code>{int(st['pct'])}%</code>)\n"
        f"🔥 <b>Streak Terbaik:</b> <code>{int(st['best_streak'])}</code> hari • "
        f"⏰ <b>Pengingat Aktif:</b> <code>{int(st['active_reminders'])}</code>"
    )

    feat_card = card_box(
        "🛠️ <b>Cara Pakai Cepat:</b>\n"
        "• Buka Mini App untuk centang harian, <b>Heatmap 28 Hari</b>, &amp; atur rutinitas\n"
        "• Atau ketik langsung di chat:\n"
        "  <code>/ingatkan 21:00 Minum vitamin malam</code>"
    )

    body = (
        f"{header}\n\n{stats_card}\n\n{feat_card}\n\n"
        f"{divider()}\n{cta_prompt('Kelola ritual harian dan pengingat Telegram Anda:')}"
    )

    btn_row = _habit_webapp_button()
    markup = InlineKeyboardMarkup([btn_row]) if btn_row else None
    await msg.reply_text(body, parse_mode="HTML", reply_markup=markup)


async def ingatkan_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menambahkan pengingat cepat langsung dari perintah chat: /ingatkan HH:MM Pesan."""
    msg = update.message or update.effective_message
    if not msg:
        return

    raw_args = " ".join(context.args or []).strip()
    m = re.match(r"^(\d{1,2}[:.]\d{2})\s+(.+)$", raw_args)
    if not m:
        await msg.reply_text(
            "⏰ <b>Format Pengingat Cepat:</b>\n"
            "<code>/ingatkan 08:30 Rapat tim pagi</code>\n"
            "<code>/ingatkan 21:00 Baca buku 15 menit</code>",
            parse_mode="HTML",
        )
        return

    raw_time = m.group(1).replace(".", ":")
    if len(raw_time.split(":")[0]) == 1:
        raw_time = "0" + raw_time
    title = m.group(2).strip()
    user_id = str(update.effective_user.id) if update.effective_user else str(msg.chat_id)

    try:
        valid_time = validate_time_str(raw_time)
        today_str = validate_date_str(None)
        rem = create_reminder(
            user_id,
            {
                "title": title,
                "remind_date": today_str,
                "remind_time": valid_time,
                "repeat_mode": "once",
            },
        )
        await msg.reply_text(
            f"✅ <b>Pengingat Terjadwal!</b>\n"
            f"📌 {html.escape(rem['title'])}\n"
            f"🕒 Hari ini pukul <code>{html.escape(rem['remind_time'])}</code>",
            parse_mode="HTML",
        )
    except ValueError as ve:
        await msg.reply_text(f"⚠️ {html.escape(str(ve))}", parse_mode="HTML")


async def habit_done_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Menandai kebiasaan selesai saat tombol inline Telegram diklik."""
    query = update.callback_query
    if not query or not query.data:
        return

    await query.answer("Kebiasaan dicatat selesai!")
    parts = query.data.split(":")
    if len(parts) != 2 or not parts[1].isdigit():
        return

    habit_id = int(parts[1])
    user_id = str(update.effective_user.id) if update.effective_user else "default"
    mark_habit_done(user_id, habit_id)

    try:
        orig_text = query.message.text_html if query.message else "Ritual Harian"
        await query.edit_message_text(
            f"{orig_text}\n\n✅ <b>Sudah ditandai selesai hari ini!</b>",
            parse_mode="HTML",
        )
    except Exception:
        pass
