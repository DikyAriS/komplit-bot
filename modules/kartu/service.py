"""
Layanan inti ShedapKartu: skema SQLite WAL berelasi (decks, cards, study_logs),
agregasi tanpa N+1, penjadwalan SM-2, generator kuis pilihan ganda, dan pelacak streak.
"""

import random
import sqlite3
import threading
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Dict, List, Optional

from .constants import (
    DECK_CATEGORIES,
    DECK_COLORS,
    MAX_BULK_IMPORT,
    STARTER_PACKS,
    compute_sm2,
    parse_bulk_lines,
    preview_intervals,
)

KARTU_DIR = Path(__file__).resolve().parent.parent.parent / "cache" / "kartu"
KARTU_DB_PATH = KARTU_DIR / "shedapkartu.db"

_DB_LOCK = threading.Lock()
_DB_READY = False

_PACK_MAP = {p["id"]: p for p in STARTER_PACKS}


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _today_str() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def _get_conn() -> sqlite3.Connection:
    KARTU_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(KARTU_DB_PATH), check_same_thread=False, timeout=15.0)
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
                CREATE TABLE IF NOT EXISTS decks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT 'Umum',
                    color TEXT NOT NULL DEFAULT '#5B46E8',
                    description TEXT DEFAULT '',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_decks_user_updated ON decks(user_id, updated_at DESC)"
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS cards (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    deck_id INTEGER NOT NULL,
                    user_id TEXT NOT NULL,
                    front TEXT NOT NULL,
                    back TEXT NOT NULL,
                    hint TEXT DEFAULT '',
                    repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
                    interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
                    ease_factor REAL NOT NULL DEFAULT 2.5 CHECK (ease_factor >= 1.3 AND ease_factor <= 3.5),
                    next_review_at TEXT NOT NULL,
                    last_reviewed_at TEXT DEFAULT NULL,
                    lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0),
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
                )
                """
            )
            conn.execute("CREATE INDEX IF NOT EXISTS idx_cards_deck ON cards(deck_id)")
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_cards_user_due ON cards(user_id, next_review_at)"
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS study_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    mode TEXT NOT NULL CHECK (mode IN ('srs', 'quiz')),
                    deck_id INTEGER DEFAULT NULL,
                    cards_studied INTEGER NOT NULL DEFAULT 0 CHECK (cards_studied >= 0),
                    correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
                    study_date TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE SET NULL
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_study_logs_user_date ON study_logs(user_id, study_date DESC)"
            )
            conn.commit()
        _DB_READY = True


def _clean_color(color: Optional[str]) -> str:
    c = str(color or "").strip()
    return c if c in DECK_COLORS else DECK_COLORS[0]


def _clean_category(cat: Optional[str]) -> str:
    c = str(cat or "").strip()
    return c if c in DECK_CATEGORIES else "Umum"


def list_decks(user_id: str) -> List[Dict]:
    """Mengambil daftar dek pengguna beserta jumlah kartu, jatuh tempo, dan kartu dikuasai dalam 1 query."""
    _ensure_db()
    uid = str(user_id or "default")
    now = _now_str()
    with _get_conn() as conn:
        rows = conn.execute(
            """
            SELECT
                d.*,
                COUNT(c.id) AS card_count,
                COALESCE(SUM(CASE WHEN c.id IS NOT NULL AND c.next_review_at <= ? THEN 1 ELSE 0 END), 0) AS due_count,
                COALESCE(SUM(CASE WHEN c.id IS NOT NULL AND c.repetitions >= 2 AND c.interval_days >= 6 THEN 1 ELSE 0 END), 0) AS mastered_count
            FROM decks d
            LEFT JOIN cards c ON c.deck_id = d.id
            WHERE d.user_id = ?
            GROUP BY d.id
            ORDER BY d.updated_at DESC, d.id DESC
            """,
            (now, uid),
        ).fetchall()
    out: List[Dict] = []
    for r in rows:
        item = dict(r)
        total = int(item.get("card_count") or 0)
        mastered = int(item.get("mastered_count") or 0)
        item["card_count"] = total
        item["due_count"] = int(item.get("due_count") or 0)
        item["mastered_count"] = mastered
        item["mastery_pct"] = round((mastered / total) * 100) if total > 0 else 0
        out.append(item)
    return out


def _compute_streak(conn: sqlite3.Connection, uid: str) -> int:
    rows = conn.execute(
        "SELECT DISTINCT study_date FROM study_logs WHERE user_id = ? ORDER BY study_date DESC LIMIT 120",
        (uid,),
    ).fetchall()
    if not rows:
        return 0
    dates = set(str(r["study_date"]) for r in rows if r["study_date"])
    today = date.today()
    cursor = today if today.isoformat() in dates else (today - timedelta(days=1))
    if cursor.isoformat() not in dates:
        return 0
    streak = 0
    while cursor.isoformat() in dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def get_stats(user_id: str) -> Dict:
    """Mengembalikan statistik belajar ringkas pengguna (dek, kartu, due, dikuasai, ulas hari ini, streak)."""
    _ensure_db()
    uid = str(user_id or "default")
    now = _now_str()
    today = _today_str()
    with _get_conn() as conn:
        deck_row = conn.execute(
            "SELECT COUNT(*) AS total_decks FROM decks WHERE user_id = ?",
            (uid,),
        ).fetchone()
        card_row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_cards,
                COALESCE(SUM(CASE WHEN next_review_at <= ? THEN 1 ELSE 0 END), 0) AS due_today,
                COALESCE(SUM(CASE WHEN repetitions >= 2 AND interval_days >= 6 THEN 1 ELSE 0 END), 0) AS mastered_cards
            FROM cards
            WHERE user_id = ?
            """,
            (now, uid),
        ).fetchone()
        log_row = conn.execute(
            "SELECT COALESCE(SUM(cards_studied), 0) AS reviewed_today FROM study_logs WHERE user_id = ? AND study_date = ?",
            (uid, today),
        ).fetchone()
        streak_days = _compute_streak(conn, uid)

    return {
        "total_decks": int(deck_row["total_decks"] or 0),
        "total_cards": int(card_row["total_cards"] or 0),
        "due_today": int(card_row["due_today"] or 0),
        "mastered_cards": int(card_row["mastered_cards"] or 0),
        "reviewed_today": int(log_row["reviewed_today"] or 0),
        "streak_days": streak_days,
    }


def get_deck(user_id: str, deck_id: int) -> Optional[Dict]:
    """Mengambil 1 dek milik pengguna beserta statistik kartu ringkasnya."""
    _ensure_db()
    uid = str(user_id or "default")
    now = _now_str()
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT
                d.*,
                COUNT(c.id) AS card_count,
                COALESCE(SUM(CASE WHEN c.id IS NOT NULL AND c.next_review_at <= ? THEN 1 ELSE 0 END), 0) AS due_count,
                COALESCE(SUM(CASE WHEN c.id IS NOT NULL AND c.repetitions >= 2 AND c.interval_days >= 6 THEN 1 ELSE 0 END), 0) AS mastered_count
            FROM decks d
            LEFT JOIN cards c ON c.deck_id = d.id
            WHERE d.id = ? AND d.user_id = ?
            GROUP BY d.id
            """,
            (now, int(deck_id), uid),
        ).fetchone()
    if not row:
        return None
    item = dict(row)
    total = int(item.get("card_count") or 0)
    mastered = int(item.get("mastered_count") or 0)
    item["card_count"] = total
    item["due_count"] = int(item.get("due_count") or 0)
    item["mastered_count"] = mastered
    item["mastery_pct"] = round((mastered / total) * 100) if total > 0 else 0
    return item


def create_deck(user_id: str, data: Dict) -> Dict:
    """Membuat dek flashcard baru."""
    _ensure_db()
    uid = str(user_id or "default")
    title = str((data or {}).get("title") or "").strip()[:80]
    if not title:
        raise ValueError("Judul dek tidak boleh kosong.")
    category = _clean_category((data or {}).get("category"))
    color = _clean_color((data or {}).get("color"))
    description = str((data or {}).get("description") or "").strip()[:220]
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO decks (user_id, title, category, color, description, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (uid, title, category, color, description, now, now),
            )
            new_id = int(cur.lastrowid)
            conn.commit()
    return get_deck(uid, new_id)


def update_deck(user_id: str, deck_id: int, data: Dict) -> Optional[Dict]:
    """Memperbarui metadata dek milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    existing = get_deck(uid, deck_id)
    if not existing:
        return None

    title = str((data or {}).get("title") or existing["title"]).strip()[:80]
    if not title:
        raise ValueError("Judul dek tidak boleh kosong.")
    category = _clean_category((data or {}).get("category") or existing["category"])
    color = _clean_color((data or {}).get("color") or existing["color"])
    description = str(
        (data or {}).get("description") if (data or {}).get("description") is not None else existing["description"]
    ).strip()[:220]
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            conn.execute(
                """
                UPDATE decks
                SET title = ?, category = ?, color = ?, description = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (title, category, color, description, now, int(deck_id), uid),
            )
            conn.commit()
    return get_deck(uid, deck_id)


def delete_deck(user_id: str, deck_id: int) -> bool:
    """Menghapus dek (beserta seluruh kartunya melalui ON DELETE CASCADE)."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                "DELETE FROM decks WHERE id = ? AND user_id = ?",
                (int(deck_id), uid),
            )
            conn.commit()
            return cur.rowcount > 0


def install_starter_pack(user_id: str, pack_id: str) -> Dict:
    """Memasang 1 paket pemula lengkap berisi 8 kartu secara atomik."""
    _ensure_db()
    pack = _PACK_MAP.get(str(pack_id or "").strip())
    if not pack:
        raise ValueError("Paket pemula tidak ditemukan.")

    uid = str(user_id or "default")
    now = _now_str()
    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO decks (user_id, title, category, color, description, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (uid, pack["title"], pack["category"], pack["color"], pack["description"], now, now),
            )
            deck_id = int(cur.lastrowid)
            for front, back, hint in pack["cards"]:
                conn.execute(
                    """
                    INSERT INTO cards (
                        deck_id, user_id, front, back, hint,
                        repetitions, interval_days, ease_factor,
                        next_review_at, last_reviewed_at, lapses, created_at, updated_at
                    )
                    VALUES (?, ?, ?, ?, ?, 0, 0, 2.5, ?, NULL, 0, ?, ?)
                    """,
                    (deck_id, uid, front, back, hint, now, now, now),
                )
            conn.commit()
    return get_deck(uid, deck_id)


def list_cards(user_id: str, deck_id: int, search: Optional[str] = None, limit: int = 200) -> List[Dict]:
    """Mengambil daftar kartu di dalam dek."""
    _ensure_db()
    uid = str(user_id or "default")
    lim = max(1, min(300, int(limit or 200)))
    q = str(search or "").strip()
    now = _now_str()
    with _get_conn() as conn:
        if q:
            like = f"%{q}%"
            rows = conn.execute(
                """
                SELECT * FROM cards
                WHERE deck_id = ? AND user_id = ? AND (front LIKE ? OR back LIKE ? OR hint LIKE ?)
                ORDER BY id DESC LIMIT ?
                """,
                (int(deck_id), uid, like, like, like, lim),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM cards
                WHERE deck_id = ? AND user_id = ?
                ORDER BY id DESC LIMIT ?
                """,
                (int(deck_id), uid, lim),
            ).fetchall()
    out: List[Dict] = []
    for r in rows:
        item = dict(r)
        item["is_due"] = bool(str(item.get("next_review_at") or "") <= now)
        out.append(item)
    return out


def create_card(user_id: str, deck_id: int, data: Dict) -> Dict:
    """Menambahkan 1 kartu ke dalam dek milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    front = str((data or {}).get("front") or "").strip()[:400]
    back = str((data or {}).get("back") or "").strip()[:600]
    hint = str((data or {}).get("hint") or "").strip()[:240]
    if not front or not back:
        raise ValueError("Sisi depan (pertanyaan) dan belakang (jawaban) wajib diisi.")

    now = _now_str()
    with _DB_LOCK:
        with _get_conn() as conn:
            deck_row = conn.execute(
                "SELECT id FROM decks WHERE id = ? AND user_id = ?",
                (int(deck_id), uid),
            ).fetchone()
            if not deck_row:
                raise ValueError("Dek tidak ditemukan.")
            cur = conn.execute(
                """
                INSERT INTO cards (
                    deck_id, user_id, front, back, hint,
                    repetitions, interval_days, ease_factor,
                    next_review_at, last_reviewed_at, lapses, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, 0, 0, 2.5, ?, NULL, 0, ?, ?)
                """,
                (int(deck_id), uid, front, back, hint, now, now, now),
            )
            card_id = int(cur.lastrowid)
            conn.execute("UPDATE decks SET updated_at = ? WHERE id = ?", (now, int(deck_id)))
            conn.commit()
            row = conn.execute("SELECT * FROM cards WHERE id = ?", (card_id,)).fetchone()
    item = dict(row)
    item["is_due"] = True
    return item


def bulk_create_cards(user_id: str, deck_id: int, raw_text: str) -> List[Dict]:
    """Mengimpor banyak kartu sekaligus dalam 1 transaksi atomik."""
    _ensure_db()
    uid = str(user_id or "default")
    entries = parse_bulk_lines(raw_text)[:MAX_BULK_IMPORT]
    now = _now_str()

    created_ids: List[int] = []
    with _DB_LOCK:
        with _get_conn() as conn:
            deck_row = conn.execute(
                "SELECT id FROM decks WHERE id = ? AND user_id = ?",
                (int(deck_id), uid),
            ).fetchone()
            if not deck_row:
                raise ValueError("Dek tidak ditemukan.")
            for front, back, hint in entries:
                cur = conn.execute(
                    """
                    INSERT INTO cards (
                        deck_id, user_id, front, back, hint,
                        repetitions, interval_days, ease_factor,
                        next_review_at, last_reviewed_at, lapses, created_at, updated_at
                    )
                    VALUES (?, ?, ?, ?, ?, 0, 0, 2.5, ?, NULL, 0, ?, ?)
                    """,
                    (int(deck_id), uid, front, back, hint, now, now, now),
                )
                created_ids.append(int(cur.lastrowid))
            conn.execute("UPDATE decks SET updated_at = ? WHERE id = ?", (now, int(deck_id)))
            conn.commit()
            placeholders = ",".join("?" for _ in created_ids)
            rows = conn.execute(
                f"SELECT * FROM cards WHERE id IN ({placeholders}) ORDER BY id DESC",
                created_ids,
            ).fetchall()
    out: List[Dict] = []
    for r in rows:
        it = dict(r)
        it["is_due"] = True
        out.append(it)
    return out


def update_card(user_id: str, card_id: int, data: Dict) -> Optional[Dict]:
    """Memperbarui isi kartu milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    now = _now_str()
    with _DB_LOCK:
        with _get_conn() as conn:
            existing = conn.execute(
                "SELECT * FROM cards WHERE id = ? AND user_id = ?",
                (int(card_id), uid),
            ).fetchone()
            if not existing:
                return None
            front = str((data or {}).get("front") if (data or {}).get("front") is not None else existing["front"]).strip()[:400]
            back = str((data or {}).get("back") if (data or {}).get("back") is not None else existing["back"]).strip()[:600]
            hint = str((data or {}).get("hint") if (data or {}).get("hint") is not None else existing["hint"]).strip()[:240]
            if not front or not back:
                raise ValueError("Sisi depan dan belakang kartu wajib diisi.")
            conn.execute(
                "UPDATE cards SET front = ?, back = ?, hint = ?, updated_at = ? WHERE id = ? AND user_id = ?",
                (front, back, hint, now, int(card_id), uid),
            )
            conn.execute("UPDATE decks SET updated_at = ? WHERE id = ?", (now, int(existing["deck_id"])))
            conn.commit()
            row = conn.execute("SELECT * FROM cards WHERE id = ?", (int(card_id),)).fetchone()
    item = dict(row)
    item["is_due"] = bool(str(item.get("next_review_at") or "") <= now)
    return item


def delete_card(user_id: str, card_id: int) -> bool:
    """Menghapus 1 kartu milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                "DELETE FROM cards WHERE id = ? AND user_id = ?",
                (int(card_id), uid),
            )
            conn.commit()
            return cur.rowcount > 0


def get_due_cards(
    user_id: str,
    deck_id: Optional[int] = None,
    limit: int = 30,
    include_practice: bool = False,
) -> List[Dict]:
    """Mengambil kartu yang jatuh tempo untuk diulas (atau mode latihan bebas jika belum ada yang due)."""
    _ensure_db()
    uid = str(user_id or "default")
    lim = max(1, min(60, int(limit or 30)))
    now = _now_str()

    with _get_conn() as conn:
        if deck_id:
            rows = conn.execute(
                """
                SELECT c.*, d.title AS deck_title, d.color AS deck_color
                FROM cards c
                JOIN decks d ON d.id = c.deck_id
                WHERE c.user_id = ? AND c.deck_id = ? AND c.next_review_at <= ?
                ORDER BY c.next_review_at ASC, c.id ASC
                LIMIT ?
                """,
                (uid, int(deck_id), now, lim),
            ).fetchall()
            if not rows and include_practice:
                rows = conn.execute(
                    """
                    SELECT c.*, d.title AS deck_title, d.color AS deck_color
                    FROM cards c
                    JOIN decks d ON d.id = c.deck_id
                    WHERE c.user_id = ? AND c.deck_id = ?
                    ORDER BY c.next_review_at ASC, c.id ASC
                    LIMIT ?
                    """,
                    (uid, int(deck_id), lim),
                ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT c.*, d.title AS deck_title, d.color AS deck_color
                FROM cards c
                JOIN decks d ON d.id = c.deck_id
                WHERE c.user_id = ? AND c.next_review_at <= ?
                ORDER BY c.next_review_at ASC, c.id ASC
                LIMIT ?
                """,
                (uid, now, lim),
            ).fetchall()
            if not rows and include_practice:
                rows = conn.execute(
                    """
                    SELECT c.*, d.title AS deck_title, d.color AS deck_color
                    FROM cards c
                    JOIN decks d ON d.id = c.deck_id
                    WHERE c.user_id = ?
                    ORDER BY c.next_review_at ASC, c.id ASC
                    LIMIT ?
                    """,
                    (uid, lim),
                ).fetchall()

    out: List[Dict] = []
    for r in rows:
        item = dict(r)
        item["interval_preview"] = preview_intervals(item)
        item["is_due"] = bool(str(item.get("next_review_at") or "") <= now)
        out.append(item)
    return out


def review_card(user_id: str, card_id: int, quality: int) -> Dict:
    """Menerapkan rating SM-2 pada 1 kartu dan mencatat log belajar harian secara atomik."""
    _ensure_db()
    uid = str(user_id or "default")
    q = int(quality)
    now_dt = datetime.now()
    now_str = now_dt.strftime("%Y-%m-%d %H:%M:%S")
    today = now_dt.strftime("%Y-%m-%d")

    with _DB_LOCK:
        with _get_conn() as conn:
            row = conn.execute(
                "SELECT * FROM cards WHERE id = ? AND user_id = ?",
                (int(card_id), uid),
            ).fetchone()
            if not row:
                raise ValueError("Kartu tidak ditemukan.")

            sm2 = compute_sm2(
                repetitions=int(row["repetitions"]),
                interval_days=int(row["interval_days"]),
                ease_factor=float(row["ease_factor"]),
                quality=q,
                now=now_dt,
            )
            new_lapses = int(row["lapses"] or 0) + sm2["lapses_delta"]
            conn.execute(
                """
                UPDATE cards
                SET repetitions = ?, interval_days = ?, ease_factor = ?,
                    next_review_at = ?, last_reviewed_at = ?, lapses = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (
                    sm2["repetitions"],
                    sm2["interval_days"],
                    sm2["ease_factor"],
                    sm2["next_review_at"],
                    now_str,
                    new_lapses,
                    now_str,
                    int(card_id),
                    uid,
                ),
            )
            conn.execute(
                """
                INSERT INTO study_logs (user_id, mode, deck_id, cards_studied, correct_count, study_date, created_at)
                VALUES (?, 'srs', ?, 1, ?, ?, ?)
                """,
                (uid, int(row["deck_id"]), 1 if q >= 3 else 0, today, now_str),
            )
            conn.commit()
            updated = conn.execute(
                """
                SELECT c.*, d.title AS deck_title, d.color AS deck_color
                FROM cards c
                JOIN decks d ON d.id = c.deck_id
                WHERE c.id = ?
                """,
                (int(card_id),),
            ).fetchone()

    item = dict(updated)
    item["interval_preview"] = preview_intervals(item, now=now_dt)
    item["scheduled_label"] = sm2["label"]
    return item


def generate_quiz(user_id: str, deck_id: Optional[int] = None, count: int = 10) -> List[Dict]:
    """Menghasilkan soal pilihan ganda (4 opsi) dari kartu pada dek target atau semua dek."""
    _ensure_db()
    uid = str(user_id or "default")
    q_count = max(1, min(25, int(count or 10)))

    with _get_conn() as conn:
        if deck_id:
            target_rows = conn.execute(
                """
                SELECT c.*, d.title AS deck_title
                FROM cards c
                JOIN decks d ON d.id = c.deck_id
                WHERE c.user_id = ? AND c.deck_id = ?
                """,
                (uid, int(deck_id)),
            ).fetchall()
        else:
            target_rows = conn.execute(
                """
                SELECT c.*, d.title AS deck_title
                FROM cards c
                JOIN decks d ON d.id = c.deck_id
                WHERE c.user_id = ?
                """,
                (uid,),
            ).fetchall()
        pool_rows = conn.execute(
            "SELECT id, back FROM cards WHERE user_id = ?",
            (uid,),
        ).fetchall()

    cards = [dict(r) for r in target_rows]
    if len(cards) < 4:
        raise ValueError("Minimal diperlukan 4 kartu di dalam cakupan dek untuk memulai kuis pilihan ganda.")

    all_answers = list({str(r["back"]).strip() for r in pool_rows if str(r["back"] or "").strip()})
    if len(all_answers) < 4:
        raise ValueError("Minimal diperlukan 4 jawaban berbeda untuk membuat opsi pilihan ganda.")

    random.shuffle(cards)
    selected = cards[: min(q_count, len(cards))]

    questions: List[Dict] = []
    for c in selected:
        correct_ans = str(c["back"]).strip()
        distractors = [ans for ans in all_answers if ans != correct_ans]
        if len(distractors) < 3:
            continue
        picks = random.sample(distractors, 3) + [correct_ans]
        random.shuffle(picks)
        correct_idx = picks.index(correct_ans)
        questions.append(
            {
                "card_id": int(c["id"]),
                "front": c["front"],
                "hint": c.get("hint") or "",
                "deck_title": c.get("deck_title") or "Dek",
                "choices": picks,
                "correct_index": correct_idx,
                "answer": correct_ans,
            }
        )

    if not questions:
        raise ValueError("Tidak cukup jawaban unik untuk menyusun kuis.")
    return questions


def log_quiz_session(user_id: str, deck_id: Optional[int], total: int, correct: int) -> Dict:
    """Mencatat hasil sesi kuis ke study_logs dan mengembalikan statistik terbaru."""
    _ensure_db()
    uid = str(user_id or "default")
    t = max(0, int(total or 0))
    c = max(0, min(t, int(correct or 0)))
    now_str = _now_str()
    today = _today_str()
    clean_deck_id = int(deck_id) if deck_id else None

    with _DB_LOCK:
        with _get_conn() as conn:
            if clean_deck_id is not None:
                found = conn.execute(
                    "SELECT id FROM decks WHERE id = ? AND user_id = ?",
                    (clean_deck_id, uid),
                ).fetchone()
                if not found:
                    clean_deck_id = None
            conn.execute(
                """
                INSERT INTO study_logs (user_id, mode, deck_id, cards_studied, correct_count, study_date, created_at)
                VALUES (?, 'quiz', ?, ?, ?, ?, ?)
                """,
                (uid, clean_deck_id, t, c, today, now_str),
            )
            conn.commit()
    return get_stats(uid)
