"""
ShedapHabit Blueprint: Ritual Harian, Heatmap 28 Hari & Pengingat Telegram.
"""
import html as html_lib

from flask import Blueprint, request

from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id
from modules.habit.constants import HABIT_PRESETS
from modules.habit.service import (
    create_habit as habit_create_habit,
    create_reminder as habit_create_reminder,
    delete_habit as habit_delete_habit,
    delete_reminder as habit_delete_reminder,
    format_reminder_message as habit_format_reminder_message,
    get_overview as habit_get_overview,
    get_reminder as habit_get_reminder,
    send_telegram_text as habit_send_telegram_text,
    toggle_habit_log as habit_toggle_log,
    update_habit as habit_update_habit,
    update_reminder as habit_update_reminder,
)
from routes.common import get_logger, json_no_cache, resolve_user_id

bp = Blueprint("habit", __name__)
logger = get_logger()


@bp.route("/api/habit/overview", methods=["GET"])
def api_habit_overview():
    """Mengambil kebiasaan, progres 7 hari, heatmap 28 hari, pengingat, dan preset."""
    try:
        uid = resolve_user_id(check_form=False, check_header=False, skip_default=True, prefer_data=True)
        target_date = request.args.get("date")
        ov = habit_get_overview(uid, target_date=target_date)
        return json_no_cache({"status": "ok", "presets": HABIT_PRESETS, **ov})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error overview: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/habits", methods=["POST"])
def api_habit_create():
    """Menambahkan kebiasaan harian baru."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        habit = habit_create_habit(uid, data)
        ov = habit_get_overview(uid, target_date=data.get("target_date"))
        return json_no_cache({"status": "ok", "habit": habit, "overview": ov}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error create habit: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/habits/<int:habit_id>", methods=["PUT"])
def api_habit_update(habit_id: int):
    """Memperbarui kebiasaan harian."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        habit = habit_update_habit(uid, habit_id, data)
        if not habit:
            return json_no_cache({"status": "error", "error": "Kebiasaan tidak ditemukan."}, 404)
        ov = habit_get_overview(uid, target_date=data.get("target_date"))
        return json_no_cache({"status": "ok", "habit": habit, "overview": ov})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error update habit: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/habits/<int:habit_id>", methods=["DELETE"])
def api_habit_delete(habit_id: int):
    """Menghapus kebiasaan harian beserta seluruh log-nya."""
    uid = resolve_user_id(check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        deleted = habit_delete_habit(uid, habit_id)
        if not deleted:
            return json_no_cache({"status": "error", "error": "Kebiasaan tidak ditemukan."}, 404)
        ov = habit_get_overview(uid, target_date=request.args.get("date"))
        return json_no_cache({"status": "ok", "deleted_id": habit_id, "overview": ov})
    except Exception as e:
        logger.error(f"[Habit] Error delete habit: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/habits/<int:habit_id>/toggle", methods=["POST"])
def api_habit_toggle(habit_id: int):
    """Mengubah status centang kebiasaan pada tanggal target."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        log_date = data.get("date")
        res = habit_toggle_log(uid, habit_id, log_date=log_date)
        ov = habit_get_overview(uid, target_date=log_date)
        return json_no_cache({"status": "ok", **res, "overview": ov})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error toggle habit: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/reminders", methods=["POST"])
def api_habit_create_reminder():
    """Membuat jadwal pengingat chat Telegram baru."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        rem = habit_create_reminder(uid, data)
        ov = habit_get_overview(uid)
        return json_no_cache({"status": "ok", "reminder": rem, "overview": ov}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error create reminder: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/reminders/<int:reminder_id>", methods=["PUT"])
def api_habit_update_reminder(reminder_id: int):
    """Memperbarui atau menjeda pengingat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        rem = habit_update_reminder(uid, reminder_id, data)
        if not rem:
            return json_no_cache({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)
        ov = habit_get_overview(uid)
        return json_no_cache({"status": "ok", "reminder": rem, "overview": ov})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[Habit] Error update reminder: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/reminders/<int:reminder_id>", methods=["DELETE"])
def api_habit_delete_reminder(reminder_id: int):
    """Menghapus jadwal pengingat."""
    uid = resolve_user_id(check_form=False, check_header=False, skip_default=True, prefer_data=True)
    try:
        deleted = habit_delete_reminder(uid, reminder_id)
        if not deleted:
            return json_no_cache({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)
        ov = habit_get_overview(uid)
        return json_no_cache({"status": "ok", "deleted_id": reminder_id, "overview": ov})
    except Exception as e:
        logger.error(f"[Habit] Error delete reminder: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/habit/reminders/<int:reminder_id>/test-telegram", methods=["POST"])
def api_habit_test_reminder(reminder_id: int):
    """Mengirim notifikasi tes langsung ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    rem = habit_get_reminder(uid, reminder_id)
    if not rem:
        return json_no_cache({"status": "error", "error": "Pengingat tidak ditemukan."}, 404)

    chat_id = int(uid) if uid.lstrip("-").isdigit() else dompet_get_active_chat_id()
    if not chat_id:
        return json_no_cache({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    msg = habit_format_reminder_message(rem["title"], rem.get("note") or "", rem["remind_time"], rem["repeat_mode"])
    ok, err = habit_send_telegram_text(int(chat_id), f"🔔 <i>(Tes Pengingat)</i>\n{msg}")
    if ok:
        return json_no_cache({"status": "ok"})
    return json_no_cache({"status": "error", "error": err}, 500)


@bp.route("/api/habit/send-summary", methods=["POST"])
def api_habit_send_summary():
    """Mengirim rekap kebiasaan harian & streak terbaik ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=False, check_header=False, skip_default=True, prefer_data=True)
    chat_id = int(uid) if uid.lstrip("-").isdigit() else dompet_get_active_chat_id()
    if not chat_id:
        return json_no_cache({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        ov = habit_get_overview(uid, target_date=data.get("date"))
        st = ov["stats"]
        lines = [
            f"🌿 <b>Rekap Ritual Harian ({html_lib.escape(ov['target_date'])})</b>",
            f"✅ Selesai: <code>{int(st['completed_count'])}/{int(st['total_habits'])}</code> (<code>{int(st['pct'])}%</code>)",
            f"🔥 Streak Terbaik: <code>{int(st['best_streak'])} hari</code>",
            "",
        ]
        for h in ov["habits"][:15]:
            mark = "✅" if h.get("done_on_date") else "⬜"
            lines.append(f"{mark} {html_lib.escape(str(h['title']))} <i>({int(h.get('streak') or 0)}h)</i>")
        lines.append("\n<i>Dikirim dari ShedapHabit</i>")
        ok, err = habit_send_telegram_text(int(chat_id), "\n".join(lines)[:4000])
        if ok:
            return json_no_cache({"status": "ok"})
        return json_no_cache({"status": "error", "error": err}, 500)
    except Exception as e:
        logger.error(f"[Habit] Error send summary: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)
