"""
Service layer & SQLite storage untuk ShedapDompet.
Menangani CRUD transaksi, budget bulanan, ringkasan statistik, dan ekspor CSV.
"""

import calendar
import csv
import io
import logging
import re
import sqlite3
from datetime import datetime
from typing import Dict, List, Optional, Tuple

from config import BASE_DIR
from .constants import (
    EXPENSE_CATEGORIES,
    detect_category,
    get_category_meta,
)

logger = logging.getLogger("DompetService")

DOMPET_DIR = BASE_DIR / "cache" / "dompet"
DOMPET_DB_PATH = DOMPET_DIR / "shedapdompet.db"


def _get_conn() -> sqlite3.Connection:
    DOMPET_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DOMPET_DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def init_db() -> None:
    """Inisialisasi tabel SQLite transactions dan budgets jika belum ada."""
    DOMPET_DIR.mkdir(parents=True, exist_ok=True)
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
                amount INTEGER NOT NULL CHECK(amount > 0),
                category TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                tx_date TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, tx_date)"
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS budgets (
                user_id TEXT NOT NULL,
                month TEXT NOT NULL,
                monthly_limit INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (user_id, month)
            )
            """
        )
        conn.commit()


try:
    init_db()
except Exception as exc:
    logger.warning(f"Inisialisasi DB ShedapDompet tertunda: {exc}")


def normalize_user_id(user_id) -> str:
    """Normalisasi user_id menjadi string aman."""
    if user_id is None:
        return "default"
    s = str(user_id).strip()
    return s if s else "default"


def _validate_month(month: Optional[str]) -> str:
    if month and re.match(r"^\d{4}-\d{2}$", str(month).strip()):
        return str(month).strip()
    return datetime.now().strftime("%Y-%m")


def _validate_date(tx_date: Optional[str]) -> str:
    if tx_date and re.match(r"^\d{4}-\d{2}-\d{2}$", str(tx_date).strip()):
        return str(tx_date).strip()
    return datetime.now().strftime("%Y-%m-%d")


def _enrich_row(row: sqlite3.Row) -> Dict:
    d = dict(row)
    meta = get_category_meta(d.get("category", ""), d.get("type", "expense"))
    d["category_label"] = meta["label"]
    d["category_emoji"] = meta["emoji"]
    d["category_color"] = meta["color"]
    return d


def add_transaction(
    user_id,
    tx_type: str,
    amount: int,
    category: Optional[str] = None,
    note: str = "",
    tx_date: Optional[str] = None,
) -> Dict:
    """Menambahkan transaksi baru ke SQLite dan mengembalikan data yang diperkaya."""
    uid = normalize_user_id(user_id)
    if tx_type not in ("expense", "income"):
        raise ValueError("Tipe transaksi harus 'expense' atau 'income'.")

    amt = int(amount)
    if amt <= 0:
        raise ValueError("Nominal transaksi harus lebih dari 0.")

    clean_note = (note or "").strip()
    clean_date = _validate_date(tx_date)

    if category:
        cat_id = get_category_meta(str(category).strip(), tx_type)["id"]
    else:
        cat_id = detect_category(clean_note, tx_type)

    now_iso = datetime.now().isoformat(timespec="seconds")

    with _get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO transactions (user_id, type, amount, category, note, tx_date, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (uid, tx_type, amt, cat_id, clean_note, clean_date, now_iso),
        )
        new_id = cur.lastrowid
        conn.commit()
        row = conn.execute(
            "SELECT * FROM transactions WHERE id = ? AND user_id = ?",
            (new_id, uid),
        ).fetchone()

    return _enrich_row(row)


def update_transaction(
    user_id,
    tx_id: int,
    tx_type: Optional[str] = None,
    amount: Optional[int] = None,
    category: Optional[str] = None,
    note: Optional[str] = None,
    tx_date: Optional[str] = None,
) -> Optional[Dict]:
    """Memperbarui transaksi milik user_id berdasarkan id."""
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        existing = conn.execute(
            "SELECT * FROM transactions WHERE id = ? AND user_id = ?",
            (int(tx_id), uid),
        ).fetchone()
        if not existing:
            return None

        new_type = tx_type if tx_type in ("expense", "income") else existing["type"]
        new_amount = int(amount) if amount is not None else existing["amount"]
        if new_amount <= 0:
            raise ValueError("Nominal transaksi harus lebih dari 0.")

        new_note = note.strip() if note is not None else existing["note"]
        new_date = _validate_date(tx_date) if tx_date is not None else existing["tx_date"]

        raw_cat = category if category is not None else existing["category"]
        new_cat = get_category_meta(str(raw_cat).strip(), new_type)["id"]

        conn.execute(
            """
            UPDATE transactions
            SET type = ?, amount = ?, category = ?, note = ?, tx_date = ?
            WHERE id = ? AND user_id = ?
            """,
            (new_type, new_amount, new_cat, new_note, new_date, int(tx_id), uid),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM transactions WHERE id = ? AND user_id = ?",
            (int(tx_id), uid),
        ).fetchone()

    return _enrich_row(updated)


def delete_transaction(user_id, tx_id: int) -> bool:
    """Menghapus transaksi milik user_id. Mengembalikan True jika ada baris terhapus."""
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM transactions WHERE id = ? AND user_id = ?",
            (int(tx_id), uid),
        )
        conn.commit()
        return cur.rowcount > 0


def list_transactions(
    user_id,
    month: Optional[str] = None,
    tx_type: Optional[str] = None,
    category: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 300,
) -> List[Dict]:
    """Mengambil daftar transaksi terfilter urut dari tanggal & ID terbaru."""
    uid = normalize_user_id(user_id)
    clauses = ["user_id = ?"]
    params: List = [uid]

    if month and re.match(r"^\d{4}-\d{2}$", str(month).strip()):
        clauses.append("tx_date LIKE ?")
        params.append(f"{str(month).strip()}%")

    if tx_type in ("expense", "income"):
        clauses.append("type = ?")
        params.append(tx_type)

    if category and category != "all":
        clauses.append("category = ?")
        params.append(str(category).strip())

    if q and str(q).strip():
        like_q = f"%{str(q).strip()}%"
        clauses.append("(note LIKE ? OR category LIKE ?)")
        params.extend([like_q, like_q])

    where_sql = " AND ".join(clauses)
    params.append(max(1, min(int(limit), 1000)))

    with _get_conn() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM transactions
            WHERE {where_sql}
            ORDER BY tx_date DESC, id DESC
            LIMIT ?
            """,
            params,
        ).fetchall()

    return [_enrich_row(r) for r in rows]


def get_budget(user_id, month: Optional[str] = None) -> int:
    """Mengambil batas budget bulanan user (fallback ke default jika bulan spesifik belum diset)."""
    uid = normalize_user_id(user_id)
    target_month = _validate_month(month)
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT monthly_limit FROM budgets WHERE user_id = ? AND month = ?",
            (uid, target_month),
        ).fetchone()
        if row is not None:
            return int(row["monthly_limit"] or 0)

        fallback = conn.execute(
            "SELECT monthly_limit FROM budgets WHERE user_id = ? AND month = 'default'",
            (uid,),
        ).fetchone()
        if fallback is not None:
            return int(fallback["monthly_limit"] or 0)

    return 0


def set_budget(user_id, monthly_limit: int, month: Optional[str] = None) -> Dict:
    """Menyimpan batas budget untuk bulan target dan default bulan berikutnya."""
    uid = normalize_user_id(user_id)
    target_month = _validate_month(month)
    limit_val = max(0, int(monthly_limit))
    now_iso = datetime.now().isoformat(timespec="seconds")

    with _get_conn() as conn:
        for m_key in (target_month, "default"):
            conn.execute(
                """
                INSERT INTO budgets (user_id, month, monthly_limit, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id, month) DO UPDATE SET
                    monthly_limit = excluded.monthly_limit,
                    updated_at = excluded.updated_at
                """,
                (uid, m_key, limit_val, now_iso),
            )
        conn.commit()

    return {"month": target_month, "monthly_limit": limit_val}


def get_monthly_summary(user_id, month: Optional[str] = None) -> Dict:
    """Menghitung ringkasan keuangan bulanan lengkap, statistik harian, budget, dan breakdown kategori."""
    uid = normalize_user_id(user_id)
    target_month = _validate_month(month)
    now = datetime.now()
    today_str = now.strftime("%Y-%m-%d")
    current_month_str = now.strftime("%Y-%m")

    txs = list_transactions(uid, month=target_month, limit=1000)

    total_expense = 0
    total_income = 0
    today_expense = 0
    today_income = 0
    cat_totals: Dict[str, Dict] = {}

    for tx in txs:
        amt = int(tx["amount"])
        if tx["type"] == "expense":
            total_expense += amt
            if tx["tx_date"] == today_str:
                today_expense += amt
            cid = tx["category"]
            if cid not in cat_totals:
                cat_totals[cid] = {
                    "id": cid,
                    "label": tx["category_label"],
                    "emoji": tx["category_emoji"],
                    "color": tx["category_color"],
                    "total": 0,
                    "count": 0,
                }
            cat_totals[cid]["total"] += amt
            cat_totals[cid]["count"] += 1
        else:
            total_income += amt
            if tx["tx_date"] == today_str:
                today_income += amt

    # Hitung rata-rata pengeluaran harian
    if target_month == current_month_str:
        elapsed_days = max(1, now.day)
    else:
        yr, mo = map(int, target_month.split("-"))
        elapsed_days = max(1, calendar.monthrange(yr, mo)[1])

    avg_daily_expense = int(round(total_expense / elapsed_days)) if total_expense > 0 else 0

    monthly_budget = get_budget(uid, target_month)
    if monthly_budget > 0:
        budget_used_pct = round((total_expense / monthly_budget) * 100.0, 1)
        budget_remaining = monthly_budget - total_expense
    else:
        budget_used_pct = 0.0
        budget_remaining = 0

    # Breakdown kategori terurut dari pengeluaran terbesar
    breakdown = sorted(cat_totals.values(), key=lambda x: x["total"], reverse=True)
    for item in breakdown:
        item["pct"] = round((item["total"] / total_expense) * 100.0, 1) if total_expense > 0 else 0.0

    return {
        "month": target_month,
        "today": today_str,
        "total_expense": total_expense,
        "total_income": total_income,
        "net_balance": total_income - total_expense,
        "today_expense": today_expense,
        "today_income": today_income,
        "avg_daily_expense": avg_daily_expense,
        "tx_count": len(txs),
        "monthly_budget": monthly_budget,
        "budget_used_pct": budget_used_pct,
        "budget_remaining": budget_remaining,
        "categories_breakdown": breakdown,
        "recent_transactions": txs[:5],
    }


def generate_csv_export(user_id, month: Optional[str] = None) -> Tuple[str, bytes]:
    """Menghasilkan berkas CSV transaksi (UTF-8 BOM untuk Excel) beserta nama filenya."""
    uid = normalize_user_id(user_id)
    valid_month = month.strip() if (month and re.match(r"^\d{4}-\d{2}$", str(month).strip())) else None
    txs = list_transactions(uid, month=valid_month, limit=1000)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Tanggal", "Tipe", "Kategori", "Nominal (Rp)", "Catatan"])
    for tx in txs:
        tipe_label = "Pengeluaran" if tx["type"] == "expense" else "Pemasukan"
        writer.writerow([
            tx["tx_date"],
            tipe_label,
            tx["category_label"],
            tx["amount"],
            tx["note"],
        ])

    csv_bytes = ("\ufeff" + buf.getvalue()).encode("utf-8")
    suffix = valid_month if valid_month else "semua"
    filename = f"ShedapDompet_{suffix}.csv"
    return filename, csv_bytes
