"""
Konstanta ritual harian, preset kebiasaan, validator tanggal/jam,
dan kalkulator streak murni untuk ShedapHabit & Reminder.
"""

import re
from datetime import date, datetime, timedelta
from typing import Dict, List, Optional

HABIT_COLORS = ("#4D6B2A", "#D98218", "#0B7A8A", "#5B46E8", "#C2412D")
HABIT_CATEGORIES = ("Kesehatan", "Produktivitas", "Belajar", "Ibadah & Jiwa", "Keuangan")
REPEAT_MODES = ("once", "daily", "weekdays")

HABIT_PRESETS: List[Dict] = [
    {"id": "water", "title": "Minum Air 2 Liter", "category": "Kesehatan", "color": "#0B7A8A", "reminder_time": "08:00"},
    {"id": "sport", "title": "Olahraga 20 Menit", "category": "Kesehatan", "color": "#4D6B2A", "reminder_time": "06:30"},
    {"id": "read", "title": "Baca Buku 15 Menit", "category": "Belajar", "color": "#5B46E8", "reminder_time": "21:00"},
    {"id": "journal", "title": "Evaluasi Harian & Jurnal", "category": "Produktivitas", "color": "#D98218", "reminder_time": "21:30"},
]

DAY_NAMES_ID = ("Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min")


def validate_date_str(s: Optional[str]) -> str:
    """Memvalidasi string tanggal YYYY-MM-DD (default hari ini jika kosong)."""
    raw = str(s or "").strip()
    if not raw:
        return date.today().isoformat()
    try:
        parsed = datetime.strptime(raw, "%Y-%m-%d").date()
        return parsed.isoformat()
    except ValueError as exc:
        raise ValueError("Format tanggal tidak valid. Gunakan YYYY-MM-DD.") from exc


def validate_time_str(s: Optional[str], allow_empty: bool = False) -> str:
    """Memvalidasi format jam HH:MM (00:00 sampai 23:59)."""
    raw = str(s or "").strip()
    if not raw:
        if allow_empty:
            return ""
        raise ValueError("Jam pengingat wajib diisi (format HH:MM).")
    if not re.fullmatch(r"\d{2}:\d{2}", raw):
        raise ValueError("Format jam harus HH:MM (contoh: 08:30).")
    hh, mm = map(int, raw.split(":"))
    if hh < 0 or hh > 23 or mm < 0 or mm > 59:
        raise ValueError("Jam harus antara 00:00 hingga 23:59.")
    return f"{hh:02d}:{mm:02d}"


def compute_habit_streak(log_dates: List[str], ref_date: Optional[date] = None) -> int:
    """Menghitung streak hari berturut-turut mulai dari ref_date atau kemarin jika hari ini belum dicentang."""
    if not log_dates:
        return 0
    date_set = set(str(d).strip() for d in log_dates if d)
    today = ref_date or date.today()
    cursor = today if today.isoformat() in date_set else (today - timedelta(days=1))
    if cursor.isoformat() not in date_set:
        return 0
    streak = 0
    while cursor.isoformat() in date_set:
        streak += 1
        cursor -= timedelta(days=1)
    return streak
