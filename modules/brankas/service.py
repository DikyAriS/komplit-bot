"""
Layanan inti ShedapBrankas: penyimpanan Second Brain lokal di SQLite WAL + files/,
pencarian instan, manajemen tag & pin, serta validasi berkas aman.
"""

import sqlite3
import threading
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from .constants import (
    MAX_FILE_BYTES,
    MAX_ITEMS_PER_USER,
    format_bytes,
    normalize_tags,
    sanitize_upload_filename,
    validate_http_url,
)

BRANKAS_DIR = Path(__file__).resolve().parent.parent.parent / "cache" / "brankas"
BRANKAS_FILES_DIR = BRANKAS_DIR / "files"
BRANKAS_DB_PATH = BRANKAS_DIR / "shedapbrankas.db"

_DB_LOCK = threading.Lock()
_DB_READY = False


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _get_conn() -> sqlite3.Connection:
    BRANKAS_DIR.mkdir(parents=True, exist_ok=True)
    BRANKAS_FILES_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(BRANKAS_DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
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
                CREATE TABLE IF NOT EXISTS vault_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    kind TEXT NOT NULL CHECK (kind IN ('note', 'link', 'file')),
                    title TEXT NOT NULL,
                    content TEXT DEFAULT '',
                    url TEXT DEFAULT '',
                    domain TEXT DEFAULT '',
                    tags TEXT DEFAULT '',
                    pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
                    filename TEXT DEFAULT '',
                    stored_name TEXT DEFAULT '',
                    mime_type TEXT DEFAULT '',
                    file_size INTEGER NOT NULL DEFAULT 0 CHECK (file_size >= 0),
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_vault_user_pin_updated ON vault_items(user_id, pinned DESC, updated_at DESC)"
            )
            conn.execute("CREATE INDEX IF NOT EXISTS idx_vault_user_kind ON vault_items(user_id, kind)")
            conn.commit()
        _DB_READY = True


def _row_to_dict(row: sqlite3.Row) -> Dict:
    item = dict(row)
    item["pinned"] = bool(item.get("pinned"))
    raw_tags = str(item.get("tags") or "")
    item["tags_list"] = [t for t in raw_tags.split(",") if t]
    item["file_size_label"] = format_bytes(int(item.get("file_size") or 0))
    return item


def _trim_excess_items(conn: sqlite3.Connection, uid: str) -> None:
    old_rows = conn.execute(
        """
        SELECT id, stored_name FROM vault_items
        WHERE user_id = ? AND pinned = 0
        ORDER BY updated_at DESC, id DESC
        LIMIT -1 OFFSET ?
        """,
        (uid, MAX_ITEMS_PER_USER),
    ).fetchall()
    base_resolved = BRANKAS_FILES_DIR.resolve()
    for r in old_rows:
        sn = str(r["stored_name"] or "")
        if sn:
            p = (BRANKAS_FILES_DIR / sn).resolve()
            if p.parent == base_resolved and p.exists():
                try:
                    p.unlink()
                except OSError:
                    pass
        conn.execute("DELETE FROM vault_items WHERE id = ?", (int(r["id"]),))


def list_items(
    user_id: str,
    kind: str = "all",
    tag: str = "",
    q: str = "",
    limit: int = 100,
) -> List[Dict]:
    """Mengambil daftar item Brankas berdasarkan filter jenis, tag tepat, dan kueri teks."""
    _ensure_db()
    uid = str(user_id or "default")
    lim = max(1, min(200, int(limit or 100)))
    k = str(kind or "all").strip().lower()
    t = str(tag or "").strip().lstrip("#").lower()
    query = str(q or "").strip()

    clauses = ["user_id = ?"]
    params: List = [uid]

    if k == "pinned":
        clauses.append("pinned = 1")
    elif k in ("note", "link", "file"):
        clauses.append("kind = ?")
        params.append(k)

    if t:
        clauses.append("(',' || tags || ',') LIKE ?")
        params.append(f"%,{t},%")

    if query:
        like = f"%{query}%"
        clauses.append(
            "(title LIKE ? OR content LIKE ? OR url LIKE ? OR domain LIKE ? OR tags LIKE ? OR filename LIKE ?)"
        )
        params.extend([like, like, like, like, like, like])

    where_sql = " AND ".join(clauses)
    params.append(lim)

    with _get_conn() as conn:
        rows = conn.execute(
            f"SELECT * FROM vault_items WHERE {where_sql} ORDER BY pinned DESC, updated_at DESC, id DESC LIMIT ?",
            params,
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_item(user_id: str, item_id: int) -> Optional[Dict]:
    """Mengambil 1 item milik pengguna."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM vault_items WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
    return _row_to_dict(row) if row else None


def get_stats_and_tags(user_id: str) -> Tuple[Dict, List[Dict]]:
    """Mengembalikan ringkasan jumlah item per tipe, ukuran total, serta frekuensi tag."""
    _ensure_db()
    uid = str(user_id or "default")
    with _get_conn() as conn:
        agg = conn.execute(
            """
            SELECT
                COUNT(*) AS total_count,
                COALESCE(SUM(CASE WHEN kind = 'note' THEN 1 ELSE 0 END), 0) AS note_count,
                COALESCE(SUM(CASE WHEN kind = 'link' THEN 1 ELSE 0 END), 0) AS link_count,
                COALESCE(SUM(CASE WHEN kind = 'file' THEN 1 ELSE 0 END), 0) AS file_count,
                COALESCE(SUM(CASE WHEN pinned = 1 THEN 1 ELSE 0 END), 0) AS pinned_count,
                COALESCE(SUM(file_size), 0) AS total_bytes
            FROM vault_items
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()
        tag_rows = conn.execute(
            "SELECT tags FROM vault_items WHERE user_id = ? AND tags != ''",
            (uid,),
        ).fetchall()

    counts: Dict[str, int] = {}
    for tr in tag_rows:
        for tg in str(tr["tags"] or "").split(","):
            if tg:
                counts[tg] = counts.get(tg, 0) + 1

    tags_list = [{"tag": k, "count": v} for k, v in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]
    total_bytes = int(agg["total_bytes"] or 0)
    stats = {
        "total_count": int(agg["total_count"] or 0),
        "note_count": int(agg["note_count"] or 0),
        "link_count": int(agg["link_count"] or 0),
        "file_count": int(agg["file_count"] or 0),
        "pinned_count": int(agg["pinned_count"] or 0),
        "total_bytes": total_bytes,
        "total_size_label": format_bytes(total_bytes),
    }
    return stats, tags_list


def create_note_or_link(user_id: str, data: Dict) -> Dict:
    """Menyimpan catatan teks atau bookmark tautan web tervalidasi."""
    _ensure_db()
    uid = str(user_id or "default")
    d = data or {}
    kind = str(d.get("kind") or "note").strip().lower()
    if kind not in ("note", "link"):
        raise ValueError("Jenis item harus 'note' atau 'link'.")

    content = str(d.get("content") or "").strip()[:15000]
    title = str(d.get("title") or "").strip()[:160]
    url = ""
    domain = ""

    if kind == "link":
        url, domain = validate_http_url(d.get("url") or "")
        if not title:
            title = domain
    else:
        if not title and not content:
            raise ValueError("Isi judul atau catatan terlebih dahulu.")
        if not title:
            first_line = content.splitlines()[0].strip()
            title = (first_line[:60] + ("..." if len(first_line) > 60 else "")) or "Catatan Baru"

    tags_str = ",".join(normalize_tags(d.get("tags")))
    pinned = 1 if d.get("pinned") else 0
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO vault_items
                (user_id, kind, title, content, url, domain, tags, pinned, filename, stored_name, mime_type, file_size, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', '', 0, ?, ?)
                """,
                (uid, kind, title, content, url, domain, tags_str, pinned, now, now),
            )
            new_id = int(cur.lastrowid)
            _trim_excess_items(conn, uid)
            conn.commit()
    return get_item(uid, new_id)


def create_file_item(
    user_id: str,
    filename: str,
    raw_bytes: bytes,
    mime_type: str = "",
    title: str = "",
    content: str = "",
    tags="",
    pinned: bool = False,
) -> Dict:
    """Menyimpan berkas dokumen/gambar ke cache lokal dan mencatatnya ke SQLite."""
    _ensure_db()
    if not raw_bytes:
        raise ValueError("Berkas yang diunggah kosong.")
    if len(raw_bytes) > MAX_FILE_BYTES:
        raise ValueError(f"Ukuran berkas melebihi batas maksimum ({format_bytes(MAX_FILE_BYTES)}).")

    uid = str(user_id or "default")
    safe_name = sanitize_upload_filename(filename)
    stored_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"
    BRANKAS_FILES_DIR.mkdir(parents=True, exist_ok=True)
    (BRANKAS_FILES_DIR / stored_name).write_bytes(raw_bytes)

    clean_title = (str(title or "").strip() or safe_name)[:160]
    clean_content = str(content or "").strip()[:5000]
    tags_str = ",".join(normalize_tags(tags))
    pin_int = 1 if pinned else 0
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO vault_items
                (user_id, kind, title, content, url, domain, tags, pinned, filename, stored_name, mime_type, file_size, created_at, updated_at)
                VALUES (?, 'file', ?, ?, '', '', ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid,
                    clean_title,
                    clean_content,
                    tags_str,
                    pin_int,
                    safe_name,
                    stored_name,
                    str(mime_type or "application/octet-stream")[:120],
                    len(raw_bytes),
                    now,
                    now,
                ),
            )
            new_id = int(cur.lastrowid)
            _trim_excess_items(conn, uid)
            conn.commit()
    return get_item(uid, new_id)


def update_item(user_id: str, item_id: int, data: Dict) -> Optional[Dict]:
    """Memperbarui judul, catatan, URL, tag, atau pin item Brankas."""
    _ensure_db()
    uid = str(user_id or "default")
    existing = get_item(uid, item_id)
    if not existing:
        return None
    d = data or {}
    kind = existing["kind"]

    title = str(d.get("title") if d.get("title") is not None else existing["title"]).strip()[:160]
    content = str(d.get("content") if d.get("content") is not None else existing["content"]).strip()[:15000]
    url = existing["url"]
    domain = existing["domain"]

    if kind == "link" and "url" in d and d.get("url") is not None:
        url, domain = validate_http_url(d.get("url") or "")
        if not title:
            title = domain
    elif not title:
        raise ValueError("Judul tidak boleh kosong.")

    tags_str = ",".join(normalize_tags(d.get("tags"))) if "tags" in d else existing["tags"]
    pin_int = 1 if (d.get("pinned") if "pinned" in d else existing["pinned"]) else 0
    now = _now_str()

    with _DB_LOCK:
        with _get_conn() as conn:
            conn.execute(
                """
                UPDATE vault_items
                SET title = ?, content = ?, url = ?, domain = ?, tags = ?, pinned = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (title, content, url, domain, tags_str, pin_int, now, int(item_id), uid),
            )
            conn.commit()
    return get_item(uid, item_id)


def toggle_pin(user_id: str, item_id: int) -> Optional[Dict]:
    """Membalik status pin (sematkan/lepas sematan) pada item."""
    _ensure_db()
    uid = str(user_id or "default")
    now = _now_str()
    with _DB_LOCK:
        with _get_conn() as conn:
            row = conn.execute(
                "SELECT pinned FROM vault_items WHERE id = ? AND user_id = ?",
                (int(item_id), uid),
            ).fetchone()
            if not row:
                return None
            new_pin = 0 if int(row["pinned"]) == 1 else 1
            conn.execute(
                "UPDATE vault_items SET pinned = ?, updated_at = ? WHERE id = ? AND user_id = ?",
                (new_pin, now, int(item_id), uid),
            )
            conn.commit()
    return get_item(uid, item_id)


def get_file_bytes(user_id: str, item_id: int) -> Optional[Tuple[bytes, Dict]]:
    """Membaca biner berkas tersimpan secara aman (verifikasi path tidak keluar folder Brankas)."""
    item = get_item(user_id, item_id)
    if not item or not item.get("stored_name"):
        return None
    target = (BRANKAS_FILES_DIR / str(item["stored_name"])).resolve()
    if target.parent != BRANKAS_FILES_DIR.resolve() or not target.exists():
        return None
    return target.read_bytes(), item


def delete_item(user_id: str, item_id: int) -> bool:
    """Menghapus item dari SQLite dan file fisiknya (jika tipe file)."""
    _ensure_db()
    uid = str(user_id or "default")
    with _DB_LOCK:
        with _get_conn() as conn:
            row = conn.execute(
                "SELECT id, stored_name FROM vault_items WHERE id = ? AND user_id = ?",
                (int(item_id), uid),
            ).fetchone()
            if not row:
                return False
            sn = str(row["stored_name"] or "")
            if sn:
                target = (BRANKAS_FILES_DIR / sn).resolve()
                if target.parent == BRANKAS_FILES_DIR.resolve() and target.exists():
                    try:
                        target.unlink()
                    except OSError:
                        pass
            cur = conn.execute("DELETE FROM vault_items WHERE id = ? AND user_id = ?", (int(item_id), uid))
            conn.commit()
            return cur.rowcount > 0
