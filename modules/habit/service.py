"""
Layanan inti ShedapHabit & Reminder: SQLite WAL berelasi (habits, habit_logs, reminders),
heatmap konsistensi 28 hari tanpa N+1 query, dan background worker pengingat Telegram idempoten.
"""

import html as html_lib
import logging
import sqlite3
import threading
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Callable, Dict, List, Optional, Tuple

import requests

from .constants import (
    DAY_NAMES_ID,
    HABIT_CATEGORIES,
    HABIT_COLORS,
    REPEAT_MODES,
    compute_habit_streak,
    validate_date_str,
    validate_time_str,
)

logger = logging.getLogger("ShedapHabit")

HABIT_DIR = Path(__file__).resolve().parent.parent.parent / "cache" / "habit"
HABIT_DB_PATH = HABIT_DIR / "shedaphabit.db"

_DB_LOCK = threading.Lock()
_DB_READY = False
_WORKER_LOCK = threading.Lock()
_WORKER_STARTED = False


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _get_conn() -> sqlite3.Connection:
    HABIT_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(HABIT_DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def _ensure_db() -> None:
    global _DB_READY
    if _DB_READY:
        return
    with _DB_LOCK:
        if _DB_READY:
            return
        with _get_conn() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS habits (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT 'Kesehatan',
                    color TEXT NOT NULL DEFAULT '#4D6B2A',
                    reminder_time TEXT DEFAULT '',
                    reminder_enabled INTEGER NOT NULL DEFAULT 0 CHECK (reminder_enabled IN (0, 1)),
                    last_reminded_date TEXT DEFAULT '',
                    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute("CREATE INDEX IF NOT EXISTS idx_habits_user ON habits(user_id, archived)")
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS habit_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    habit_id INTEGER NOT NULL,
                    user_id TEXT NOT NULL,
                    log_date TEXT NOT NULL,
                    completed_at TEXT NOT NULL,
                    UNIQUE(habit_id, log_date),
                    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
                )
                """
            )
            conn.execute("CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON habit_logs(user_id, log_date DESC)")
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS reminders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    note TEXT DEFAULT '',
                    remind_date TEXT NOT NULL,
                    remind_time TEXT NOT NULL,
                    repeat_mode TEXT NOT NULL DEFAULT 'once' CHECK (repeat_mode IN ('once', 'daily', 'weekdays')),
                    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
                    last_sent_date TEXT DEFAULT '',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute("CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id, is_active)")
            conn.commit()
        _DB_READY = True


def _clean_color(c: Optional[str]) -> str:
    val = str(c or "").strip()
    return val if val in HABIT_COLORS else HABIT_COLORS[0]


def _clean_cat(c: Optional[str]) -> str:
    val = str(c or "").strip()
    return val if val in HABIT_CATEGORIES else "Kesehatan"


def _clean_repeat(r: Optional[str]) -> str:
    val = str(r or "once").strip().lower()
    return val if val in REPEAT_MODES else "once"


def get_overview(user_id: str, target_date: Optional[str] = None) -> Dict:
    """Mengambil kebiasaan, progres mingguan, heatmap 28 hari, dan pengingat dalam 3 query efisien."""
    _ensure_db()
    uid = str(user_id or "default")
    tdate_str = validate_date_str(target_date)
    tdate = datetime.strptime(tdate_str, "%Y-%m-%d").date()
    today = date.today()
    since_60d = (today - timedelta(days=60)).isoformat()

    with _get_conn() as conn:
        habit_rows = conn.execute(
            "SELECT * FROM habits WHERE user_id = ? AND archived = 0 ORDER BY id DESC",
            (uid,),
        ).fetchall()
        log_rows = conn.execute(
            "SELECT habit_id, log_date FROM habit_logs WHERE user_id = ? AND log_date >= ?",
            (uid, since_60d),
        ).fetchall()
        rem_rows = conn.execute(
            "SELECT * FROM reminders WHERE user_id = ? ORDER BY is_active DESC, remind_date ASC, remind_time ASC, id DESC",
            (uid,),
        ).fetchall()

    logs_by_habit: Dict[int, List[str]] = {}
    count_by_date: Dict[str, int] = {}
    for lr in log_rows:
        hid = int(lr["habit_id"])
        ld = str(lr["log_date"])
        logs_by_habit.setdefault(hid, []).append(ld)
        count_by_date[ld] = count_by_date.get(ld, 0) + 1

    last_7_days = [(today - timedelta(days=offset)).isoformat() for offset in range(6, -1, -1)]
    habits_out: List[Dict] = []
    done_today_count = 0
    best_streak = 0

    for hr in habit_rows:
        item = dict(hr)
        hid = int(item["id"])
        h_dates = logs_by_habit.get(hid, [])
        h_set = set(h_dates)
        done_on_date = tdate_str in h_set
        if done_on_date:
            done_today_count += 1
        streak = compute_habit_streak(h_dates, ref_date=today)
        if streak > best_streak:
            best_streak = streak
        item["done_on_date"] = done_on_date
        item["streak"] = streak
        item["week_dots"] = [d in h_set for d in last_7_days]
        item["reminder_enabled"] = bool(item.get("reminder_enabled"))
        habits_out.append(item)

    total_habits = len(habits_out)
    week_strip = []
    for d_str in last_7_days:
        dt = datetime.strptime(d_str, "%Y-%m-%d").date()
        week_strip.append({
            "date": d_str,
            "day_short": DAY_NAMES_ID[dt.weekday()],
            "day_num": dt.day,
            "completed": count_by_date.get(d_str, 0),
            "total": total_habits,
        })

    heatmap_28d = []
    denom = max(1, total_habits)
    for offset in range(27, -1, -1):
        d_str = (today - timedelta(days=offset)).isoformat()
        cnt = count_by_date.get(d_str, 0)
        if cnt <= 0:
            lvl = 0
        else:
            ratio = cnt / denom
            if ratio >= 0.85:
                lvl = 4
            elif ratio >= 0.55:
                lvl = 3
            elif ratio >= 0.25:
                lvl = 2
            else:
                lvl = 1
        heatmap_28d.append({"date": d_str, "count": cnt, "level": lvl})

    reminders_out = []
    active_rem = 0
    for rr in rem_rows:
        rem = dict(rr)
        rem["is_active"] = bool(rem.get("is_active"))
        if rem["is_active"]:
            active_rem += 1
        reminders_out.append(rem)

    pct = round((done_today_count / total_habits) * 100) if total_habits > 0 else 0
    return {
        "target_date": tdate_str,
        "habits": habits_out,
        "reminders": reminders_out,
        "week_strip": week_strip,
        "heatmap_28d": heatmap_28d,
        "stats": {
            "completed_count": done_today_count,
            "total_habits": total_habits,
            "pct": pct,
            "best_streak": best_streak,
            "active_reminders": active_rem,
        },
    }


def get_habit(user_id: str, habit_id: int) -> Optional[Dict]:
    """Mengambil 1 kebiasaan milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM habits WHERE id = ? AND user_id = ? AND archived = 0",
            (int(habit_id), uid),
        ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["reminder_enabled"] = bool(item.get("reminder_enabled"))
    return item


def create_habit(user_id: str, data: Dict) -> Dict:
    """Menambahkan kebiasaan harian baru."""
    _ensure_db()
    uid = str(user_id or "default")
    d = data or {}
    title = str(d.get("title") or "").strip()[:90]
    if not title:
        raise ValueError("Nama kebiasaan tidak boleh kosong.")
    category = _clean_cat(d.get("category"))
    color = _clean_color(d.get("color"))
    rem_enabled = 1 if d.get("reminder_enabled") else 0
    rem_time = validate_time_str(d.get("reminder_time"), allow_empty=not rem_enabled)
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO habits
                (user_id, title, category, color, reminder_time, reminder_enabled, last_reminded_date, archived, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, '', 0, ?, ?)
                """,
                (uid, title, category, color, rem_time, rem_enabled, now, now),
            )
            new_id = int(cur.lastrowid)
            conn.commit()
    return get_habit(uid, new_id)


def update_habit(user_id: str, habit_id: int, data: Dict) -> Optional[Dict]:
    """Memperbarui kebiasaan milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    existing = get_habit(uid, habit_id)
    if not existing:
        return None
    d = data or {}
    title = str(d.get("title") if d.get("title") is not None else existing["title"]).strip()[:90]
    if not title:
        raise ValueError("Nama kebiasaan tidak boleh kosong.")
    category = _clean_cat(d.get("category") or existing["category"])
    color = _clean_color(d.get("color") or existing["color"])
    rem_enabled = 1 if (d.get("reminder_enabled") if "reminder_enabled" in d else existing["reminder_enabled"]) else 0
    raw_time = d.get("reminder_time") if "reminder_time" in d else existing.get("reminder_time")
    rem_time = validate_time_str(raw_time, allow_empty=not rem_enabled)
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            conn.execute(
                """
                UPDATE habits
                SET title = ?, category = ?, color = ?, reminder_time = ?, reminder_enabled = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (title, category, color, rem_time, rem_enabled, now, int(habit_id), uid),
            )
            conn.commit()
    return get_habit(uid, habit_id)


def delete_habit(user_id: str, habit_id: int) -> bool:
    """Menghapus kebiasaan beserta seluruh log centangnya (ON DELETE CASCADE)."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute("DELETE FROM habits WHERE id = ? AND user_id = ?", (int(habit_id), uid))
            conn.commit()
            return cur.rowcount > 0


def toggle_habit_log(user_id: str, habit_id: int, log_date: Optional[str] = None) -> Dict:
    """Mengubah status centang kebiasaan pada tanggal tertentu (insert atau delete atomik)."""
    _ensure_db()
    uid = str(user_id or "default")
    ldate = validate_date_str(log_date)
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            hrow = conn.execute("SELECT id FROM habits WHERE id = ? AND user_id = ?", (int(habit_id), uid)).fetchone()
            if not hrow:
                raise ValueError("Kebiasaan tidak ditemukan.")

            existing = conn.execute(
                "SELECT id FROM habit_logs WHERE habit_id = ? AND log_date = ?",
                (int(habit_id), ldate),
            ).fetchone()
            if existing:
                conn.execute("DELETE FROM habit_logs WHERE id = ?", (int(existing["id"]),))
                done = False
            else:
                conn.execute(
                    "INSERT INTO habit_logs (habit_id, user_id, log_date, completed_at) VALUES (?, ?, ?, ?)",
                    (int(habit_id), uid, ldate, now),
                )
                done = True

            all_dates = [
                str(r["log_date"])
                for r in conn.execute("SELECT log_date FROM habit_logs WHERE habit_id = ?", (int(habit_id),)).fetchall()
            ]
            conn.commit()

    return {"done": done, "log_date": ldate, "streak": compute_habit_streak(all_dates)}


def mark_habit_done(user_id: str, habit_id: int, log_date: Optional[str] = None) -> bool:
    """Menandai kebiasaan selesai secara idempoten (untuk tombol inline Telegram)."""
    _ensure_db()
    uid = str(user_id or "default")
    ldate = validate_date_str(log_date)
    now = _now_str()
    with _DB_LOCK:
        with _get_conn() as conn:
            hrow = conn.execute("SELECT id FROM habits WHERE id = ? AND user_id = ?", (int(habit_id), uid)).fetchone()
            if not hrow:
                return False
            conn.execute(
                "INSERT OR IGNORE INTO habit_logs (habit_id, user_id, log_date, completed_at) VALUES (?, ?, ?, ?)",
                (int(habit_id), uid, ldate, now),
            )
            conn.commit()
    return True


def get_reminder(user_id: str, reminder_id: int) -> Optional[Dict]:
    """Mengambil 1 pengingat milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM reminders WHERE id = ? AND user_id = ?",
            (int(reminder_id), uid),
        ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["is_active"] = bool(item.get("is_active"))
    return item


def create_reminder(user_id: str, data: Dict) -> Dict:
    """Membuat jadwal pengingat chat Telegram baru."""
    _ensure_db()
    uid = str(user_id or "default")
    d = data or {}
    title = str(d.get("title") or "").strip()[:120]
    if not title:
        raise ValueError("Judul pengingat wajib diisi.")
    note = str(d.get("note") or "").strip()[:300]
    rdate = validate_date_str(d.get("remind_date"))
    rtime = validate_time_str(d.get("remind_time"), allow_empty=False)
    rmode = _clean_repeat(d.get("repeat_mode"))
    active = 1 if (d.get("is_active", True)) else 0
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO reminders
                (user_id, title, note, remind_date, remind_time, repeat_mode, is_active, last_sent_date, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?)
                """,
                (uid, title, note, rdate, rtime, rmode, active, now, now),
            )
            new_id = int(cur.lastrowid)
            conn.commit()
    return get_reminder(uid, new_id)


def update_reminder(user_id: str, reminder_id: int, data: Dict) -> Optional[Dict]:
    """Memperbarui atau menjeda/mengaktifkan pengingat."""
    _ensure_db()
    uid = str(user_id or "default")
    existing = get_reminder(uid, reminder_id)
    if not existing:
        return None
    d = data or {}
    title = str(d.get("title") if d.get("title") is not None else existing["title"]).strip()[:120]
    if not title:
        raise ValueError("Judul pengingat wajib diisi.")
    note = str(d.get("note") if d.get("note") is not None else existing["note"]).strip()[:300]
    rdate = validate_date_str(d.get("remind_date") or existing["remind_date"])
    rtime = validate_time_str(d.get("remind_time") or existing["remind_time"], allow_empty=False)
    rmode = _clean_repeat(d.get("repeat_mode") or existing["repeat_mode"])
    active = 1 if (d.get("is_active") if "is_active" in d else existing["is_active"]) else 0
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            conn.execute(
                """
                UPDATE reminders
                SET title = ?, note = ?, remind_date = ?, remind_time = ?, repeat_mode = ?, is_active = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (title, note, rdate, rtime, rmode, active, now, int(reminder_id), uid),
            )
            conn.commit()
    return get_reminder(uid, reminder_id)


def delete_reminder(user_id: str, reminder_id: int) -> bool:
    """Menghapus pengingat."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute("DELETE FROM reminders WHERE id = ? AND user_id = ?", (int(reminder_id), uid))
            conn.commit()
            return cur.rowcount > 0


def format_reminder_message(title: str, note: str, time_str: str, repeat_mode: str = "once") -> str:
    """Memformat teks HTML pengingat yang aman dengan html.escape."""
    repeat_labels = {"once": "Sekali", "daily": "Setiap Hari", "weekdays": "Hari Kerja"}
    rep = repeat_labels.get(repeat_mode, "Terjadwal")
    parts = [
        f"⏰ <b>Pengingat ShedapHabit</b>",
        f"📌 <b>{html_lib.escape(str(title))}</b>",
        f"🕒 Pukul <code>{html_lib.escape(str(time_str))}</code> • <i>{html_lib.escape(rep)}</i>",
    ]
    if note and str(note).strip():
        parts.append(f"📝 {html_lib.escape(str(note).strip())}")
    return "\n".join(parts)


def send_telegram_text(chat_id: int, html_text: str, reply_markup: Optional[Dict] = None) -> Tuple[bool, str]:
    """Mengirim pesan HTML via Bot API ke chat Telegram target."""
    try:
        from config import BOT_TOKEN
        if not BOT_TOKEN:
            return False, "BOT_TOKEN tidak ditemukan."
        payload: Dict = {"chat_id": int(chat_id), "text": html_text, "parse_mode": "HTML"}
        if reply_markup:
            payload["reply_markup"] = reply_markup
        resp = requests.post(
            f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
            json=payload,
            timeout=20,
        )
        data = resp.json()
        if data.get("ok"):
            return True, "ok"
        return False, str(data.get("description") or "Gagal mengirim pesan.")
    except Exception as exc:
        return False, str(exc)


def dispatch_due_reminders(
    now_dt: Optional[datetime] = None,
    sender_fn: Optional[Callable[[str, str, Optional[Dict]], Tuple[bool, str]]] = None,
) -> int:
    """Memeriksa & mengirim pengingat jatuh tempo secara atomik dan idempoten per hari."""
    _ensure_db()
    now = now_dt or datetime.now()
    today_str = now.strftime("%Y-%m-%d")
    hhmm = now.strftime("%H:%M")
    is_weekday = now.weekday() < 5
    sent_count = 0

    def _default_send(uid: str, text: str, markup: Optional[Dict]) -> Tuple[bool, str]:
        if uid.lstrip("-").isdigit():
            return send_telegram_text(int(uid), text, reply_markup=markup)
        return False, "non_numeric_uid"

    send_cb = sender_fn or _default_send

    with _DB_LOCK:
        with _get_conn() as conn:
            rem_rows = conn.execute(
                """
                SELECT * FROM reminders
                WHERE is_active = 1
                  AND remind_time <= ?
                  AND COALESCE(last_sent_date, '') != ?
                """,
                (hhmm, today_str),
            ).fetchall()

            for r in rem_rows:
                rmode = str(r["repeat_mode"])
                rdate = str(r["remind_date"])
                should_fire = False
                if rmode == "once" and rdate <= today_str:
                    should_fire = True
                elif rmode == "daily":
                    should_fire = True
                elif rmode == "weekdays" and is_weekday:
                    should_fire = True
                if not should_fire:
                    continue

                new_active = 0 if rmode == "once" else 1
                cur = conn.execute(
                    """
                    UPDATE reminders
                    SET last_sent_date = ?, is_active = ?, updated_at = ?
                    WHERE id = ? AND is_active = 1 AND COALESCE(last_sent_date, '') != ?
                    """,
                    (today_str, new_active, _now_str(), int(r["id"]), today_str),
                )
                conn.commit()
                if cur.rowcount == 1:
                    msg = format_reminder_message(r["title"], r["note"], r["remind_time"], rmode)
                    ok, _ = send_cb(str(r["user_id"]), msg, None)
                    if ok:
                        sent_count += 1

            hab_rows = conn.execute(
                """
                SELECT h.* FROM habits h
                WHERE h.archived = 0
                  AND h.reminder_enabled = 1
                  AND h.reminder_time != ''
                  AND h.reminder_time <= ?
                  AND COALESCE(h.last_reminded_date, '') != ?
                  AND NOT EXISTS (
                      SELECT 1 FROM habit_logs l
                      WHERE l.habit_id = h.id AND l.log_date = ?
                  )
                """,
                (hhmm, today_str, today_str),
            ).fetchall()

            for h in hab_rows:
                cur = conn.execute(
                    """
                    UPDATE habits
                    SET last_reminded_date = ?, updated_at = ?
                    WHERE id = ? AND COALESCE(last_reminded_date, '') != ?
                    """,
                    (today_str, _now_str(), int(h["id"]), today_str),
                )
                conn.commit()
                if cur.rowcount == 1:
                    msg = (
                        f"🌿 <b>Waktunya Ritual Harian!</b>\n"
                        f"✅ <b>{html_lib.escape(str(h['title']))}</b>\n"
                        f"🕒 Jadwal: <code>{html_lib.escape(str(h['reminder_time']))}</code> • "
                        f"<i>{html_lib.escape(str(h['category']))}</i>"
                    )
                    markup = {
                        "inline_keyboard": [[{"text": "✅ Tandai Selesai Hari Ini", "callback_data": f"habit_done:{int(h['id'])}"}]]
                    }
                    ok, _ = send_cb(str(h["user_id"]), msg, markup)
                    if ok:
                        sent_count += 1

    return sent_count


def _worker_loop() -> None:
    while True:
        try:
            dispatch_due_reminders()
        except Exception as exc:
            logger.debug(f"[ShedapHabit] Reminder loop error: {exc}")
        time.sleep(25)


def start_reminder_worker() -> None:
    """Memulai thread daemon pengingat Telegram sekali saja secara aman."""
    global _WORKER_STARTED
    if _WORKER_STARTED:
        return
    with _WORKER_LOCK:
        if _WORKER_STARTED:
            return
        t = threading.Thread(target=_worker_loop, daemon=True, name="ShedapHabitReminderWorker")
        t.start()
        _WORKER_STARTED = True
        logger.info("[ShedapHabit] Background Telegram reminder worker aktif (interval 25s).")
