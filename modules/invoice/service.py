"""
Service layer, SQLite storage, PDF generator (fpdf2) & PNG generator (Pillow)
untuk ShedapInvoice.
"""

import base64
import io
import json
import logging
import os
import re
import sqlite3
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple

from fpdf import FPDF
from PIL import Image, ImageDraw, ImageFont

from config import BASE_DIR
from .constants import (
    DOC_STATUSES,
    DOC_TYPES,
    PDF_THEMES,
    calculate_totals,
    format_rupiah,
    terbilang_id,
)

logger = logging.getLogger("InvoiceService")

INVOICE_DIR = BASE_DIR / "cache" / "invoice"
INVOICE_DB_PATH = INVOICE_DIR / "shedapinvoice.db"

FONT_REGULAR_PATHS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
]
FONT_BOLD_PATHS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
]


def _find_font_path(candidates: List[str]) -> Optional[str]:
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


def _get_conn() -> sqlite3.Connection:
    INVOICE_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(INVOICE_DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def init_db() -> None:
    """Inisialisasi tabel SQLite business_profiles dan invoices jika belum ada."""
    INVOICE_DIR.mkdir(parents=True, exist_ok=True)
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS business_profiles (
                user_id TEXT PRIMARY KEY,
                business_name TEXT NOT NULL DEFAULT '',
                tagline TEXT NOT NULL DEFAULT '',
                address TEXT NOT NULL DEFAULT '',
                phone TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL DEFAULT '',
                payment_info TEXT NOT NULL DEFAULT '',
                default_notes TEXT NOT NULL DEFAULT '',
                logo_data_url TEXT NOT NULL DEFAULT '',
                signature_data_url TEXT NOT NULL DEFAULT '',
                signer_name TEXT NOT NULL DEFAULT '',
                signer_role TEXT NOT NULL DEFAULT '',
                doc_prefix TEXT NOT NULL DEFAULT 'INV',
                default_theme TEXT NOT NULL DEFAULT 'forest',
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                doc_type TEXT NOT NULL DEFAULT 'invoice',
                doc_number TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'unpaid',
                issue_date TEXT NOT NULL,
                due_date TEXT NOT NULL DEFAULT '',
                client_name TEXT NOT NULL,
                client_phone TEXT NOT NULL DEFAULT '',
                client_email TEXT NOT NULL DEFAULT '',
                client_address TEXT NOT NULL DEFAULT '',
                items_json TEXT NOT NULL DEFAULT '[]',
                discount_type TEXT NOT NULL DEFAULT 'nominal',
                discount_val REAL NOT NULL DEFAULT 0,
                tax_pct REAL NOT NULL DEFAULT 0,
                dp_amount INTEGER NOT NULL DEFAULT 0,
                subtotal INTEGER NOT NULL DEFAULT 0,
                discount_amount INTEGER NOT NULL DEFAULT 0,
                tax_amount INTEGER NOT NULL DEFAULT 0,
                grand_total INTEGER NOT NULL DEFAULT 0,
                balance_due INTEGER NOT NULL DEFAULT 0,
                notes TEXT NOT NULL DEFAULT '',
                payment_info TEXT NOT NULL DEFAULT '',
                theme TEXT NOT NULL DEFAULT 'forest',
                signature_data_url TEXT NOT NULL DEFAULT '',
                signer_name TEXT NOT NULL DEFAULT '',
                signer_role TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_inv_user_updated ON invoices(user_id, updated_at DESC)"
        )
        conn.commit()


try:
    init_db()
except Exception as exc:
    logger.warning(f"Inisialisasi DB ShedapInvoice tertunda: {exc}")


def normalize_user_id(user_id) -> str:
    if user_id is None:
        return "default"
    s = str(user_id).strip()
    return s if s else "default"


def _default_profile(uid: str) -> Dict:
    return {
        "user_id": uid,
        "business_name": "",
        "tagline": "",
        "address": "",
        "phone": "",
        "email": "",
        "payment_info": "",
        "default_notes": "Terima kasih atas kepercayaan dan kerja samanya.",
        "logo_data_url": "",
        "signature_data_url": "",
        "signer_name": "",
        "signer_role": "",
        "doc_prefix": "INV",
        "default_theme": "forest",
        "updated_at": "",
    }


def get_profile(user_id: str) -> Dict:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM business_profiles WHERE user_id = ?",
            (uid,),
        ).fetchone()
    if not row:
        return _default_profile(uid)
    return dict(row)


def save_profile(user_id: str, data: Dict) -> Dict:
    uid = normalize_user_id(user_id)
    cur = get_profile(uid)
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    def _pick(key: str, max_len: int = 400, default: str = "") -> str:
        if key in data and data[key] is not None:
            return str(data[key]).strip()[:max_len]
        return str(cur.get(key) or default)

    business_name = _pick("business_name", 120)
    tagline = _pick("tagline", 160)
    address = _pick("address", 300)
    phone = _pick("phone", 60)
    email = _pick("email", 120)
    payment_info = _pick("payment_info", 400)
    default_notes = _pick("default_notes", 400)
    signer_name = _pick("signer_name", 100)
    signer_role = _pick("signer_role", 100)
    doc_prefix = re.sub(r"[^A-Za-z0-9_-]", "", _pick("doc_prefix", 12, "INV")).upper() or "INV"
    default_theme = _pick("default_theme", 20, "forest")
    if default_theme not in PDF_THEMES:
        default_theme = "forest"

    logo_data_url = cur.get("logo_data_url") or ""
    if "logo_data_url" in data:
        raw_logo = str(data.get("logo_data_url") or "").strip()
        if len(raw_logo) <= 600_000:
            logo_data_url = raw_logo

    signature_data_url = cur.get("signature_data_url") or ""
    if "signature_data_url" in data:
        raw_sig = str(data.get("signature_data_url") or "").strip()
        if len(raw_sig) <= 600_000:
            signature_data_url = raw_sig

    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO business_profiles (
                user_id, business_name, tagline, address, phone, email,
                payment_info, default_notes, logo_data_url, signature_data_url,
                signer_name, signer_role, doc_prefix, default_theme, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                business_name = excluded.business_name,
                tagline = excluded.tagline,
                address = excluded.address,
                phone = excluded.phone,
                email = excluded.email,
                payment_info = excluded.payment_info,
                default_notes = excluded.default_notes,
                logo_data_url = excluded.logo_data_url,
                signature_data_url = excluded.signature_data_url,
                signer_name = excluded.signer_name,
                signer_role = excluded.signer_role,
                doc_prefix = excluded.doc_prefix,
                default_theme = excluded.default_theme,
                updated_at = excluded.updated_at
            """,
            (
                uid,
                business_name,
                tagline,
                address,
                phone,
                email,
                payment_info,
                default_notes,
                logo_data_url,
                signature_data_url,
                signer_name,
                signer_role,
                doc_prefix,
                default_theme,
                now_iso,
            ),
        )
        conn.commit()
    return get_profile(uid)


def generate_next_doc_number(user_id: str, doc_type: str = "invoice") -> str:
    uid = normalize_user_id(user_id)
    profile = get_profile(uid)
    base_prefix = profile.get("doc_prefix") or "INV"
    if doc_type == "kwitansi":
        prefix = "KWT"
    elif doc_type == "nota":
        prefix = "NTA"
    else:
        prefix = base_prefix

    ym = datetime.now().strftime("%Y%m")
    pattern = f"{prefix}-{ym}-%"
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM invoices WHERE user_id = ? AND doc_number LIKE ?",
            (uid, pattern),
        ).fetchone()
    seq = int((row["cnt"] or 0)) + 1
    return f"{prefix}-{ym}-{seq:03d}"


def _row_to_invoice(row: sqlite3.Row) -> Dict:
    d = dict(row)
    items_raw = d.pop("items_json", "[]") or "[]"
    try:
        d["items"] = json.loads(items_raw)
        if not isinstance(d["items"], list):
            d["items"] = []
    except Exception:
        d["items"] = []

    type_meta = DOC_TYPES.get(d.get("doc_type", "invoice"), DOC_TYPES["invoice"])
    status_meta = DOC_STATUSES.get(d.get("status", "unpaid"), DOC_STATUSES["unpaid"])
    d["doc_type_label"] = type_meta["label"]
    d["status_label"] = status_meta["label"]
    d["terbilang"] = terbilang_id(int(d.get("grand_total") or 0))
    return d


def get_summary(user_id: str) -> Dict:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_count,
                SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
                SUM(CASE WHEN status != 'paid' THEN 1 ELSE 0 END) AS pending_count,
                SUM(CASE WHEN status = 'paid' THEN grand_total ELSE dp_amount END) AS paid_total,
                SUM(CASE WHEN status != 'paid' THEN balance_due ELSE 0 END) AS pending_total
            FROM invoices
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()

    return {
        "total_count": int(row["total_count"] or 0),
        "paid_count": int(row["paid_count"] or 0),
        "pending_count": int(row["pending_count"] or 0),
        "paid_total": int(row["paid_total"] or 0),
        "pending_total": int(row["pending_total"] or 0),
    }


def list_invoices(
    user_id: str,
    status: Optional[str] = None,
    doc_type: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 120,
) -> List[Dict]:
    uid = normalize_user_id(user_id)
    clauses = ["user_id = ?"]
    params: List = [uid]

    if status in DOC_STATUSES:
        clauses.append("status = ?")
        params.append(status)

    if doc_type in DOC_TYPES:
        clauses.append("doc_type = ?")
        params.append(doc_type)

    if search and search.strip():
        q = f"%{search.strip()}%"
        clauses.append("(doc_number LIKE ? OR client_name LIKE ? OR notes LIKE ?)")
        params.extend([q, q, q])

    safe_limit = max(1, min(int(limit or 120), 250))
    where_sql = " AND ".join(clauses)
    params.append(safe_limit)

    with _get_conn() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM invoices
            WHERE {where_sql}
            ORDER BY updated_at DESC, id DESC
            LIMIT ?
            """,
            params,
        ).fetchall()

    return [_row_to_invoice(r) for r in rows]


def get_invoice(user_id: str, item_id: int) -> Optional[Dict]:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM invoices WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
    return _row_to_invoice(row) if row else None


def _sanitize_invoice_payload(uid: str, data: Dict, existing: Optional[Dict] = None) -> Dict:
    doc_type = str(data.get("doc_type") or (existing["doc_type"] if existing else "invoice")).strip().lower()
    if doc_type not in DOC_TYPES:
        doc_type = "invoice"

    status = str(data.get("status") or (existing["status"] if existing else "unpaid")).strip().lower()
    if status not in DOC_STATUSES:
        status = "unpaid"

    theme = str(data.get("theme") or (existing["theme"] if existing else "forest")).strip().lower()
    if theme not in PDF_THEMES:
        theme = "forest"

    client_name = str(
        data.get("client_name") if "client_name" in data else (existing["client_name"] if existing else "")
    ).strip()[:120]
    if not client_name:
        raise ValueError("Nama klien / penerima wajib diisi.")

    raw_items = data.get("items") if "items" in data else (existing["items"] if existing else [])
    discount_type = str(
        data.get("discount_type") if "discount_type" in data else (existing["discount_type"] if existing else "nominal")
    )
    discount_val = data.get("discount_val") if "discount_val" in data else (existing["discount_val"] if existing else 0)
    tax_pct = data.get("tax_pct") if "tax_pct" in data else (existing["tax_pct"] if existing else 0)
    dp_amount = data.get("dp_amount") if "dp_amount" in data else (existing["dp_amount"] if existing else 0)

    calc = calculate_totals(raw_items, discount_type=discount_type, discount_val=discount_val, tax_pct=tax_pct, dp_amount=dp_amount)
    if not calc["items"]:
        raise ValueError("Minimal harus ada 1 baris item / jasa.")

    # Auto sync status/balance when paid
    if status == "paid":
        calc["dp_amount"] = calc["grand_total"]
        calc["balance_due"] = 0

    today_str = datetime.now().strftime("%Y-%m-%d")
    due_default = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")

    doc_number = str(
        data.get("doc_number") if "doc_number" in data else (existing["doc_number"] if existing else "")
    ).strip()[:48]
    if not doc_number:
        doc_number = generate_next_doc_number(uid, doc_type)

    issue_date = str(
        data.get("issue_date") if "issue_date" in data else (existing["issue_date"] if existing else today_str)
    ).strip()[:20] or today_str
    due_date = str(
        data.get("due_date") if "due_date" in data else (existing["due_date"] if existing else due_default)
    ).strip()[:20]

    sig_url = existing["signature_data_url"] if existing else ""
    if "signature_data_url" in data:
        raw_sig = str(data.get("signature_data_url") or "").strip()
        if len(raw_sig) <= 600_000:
            sig_url = raw_sig

    return {
        "doc_type": doc_type,
        "doc_number": doc_number,
        "status": status,
        "issue_date": issue_date,
        "due_date": due_date,
        "client_name": client_name,
        "client_phone": str(data.get("client_phone") if "client_phone" in data else (existing["client_phone"] if existing else "")).strip()[:60],
        "client_email": str(data.get("client_email") if "client_email" in data else (existing["client_email"] if existing else "")).strip()[:120],
        "client_address": str(data.get("client_address") if "client_address" in data else (existing["client_address"] if existing else "")).strip()[:300],
        "items": calc["items"],
        "discount_type": calc["discount_type"],
        "discount_val": calc["discount_val"],
        "tax_pct": calc["tax_pct"],
        "dp_amount": calc["dp_amount"],
        "subtotal": calc["subtotal"],
        "discount_amount": calc["discount_amount"],
        "tax_amount": calc["tax_amount"],
        "grand_total": calc["grand_total"],
        "balance_due": calc["balance_due"],
        "notes": str(data.get("notes") if "notes" in data else (existing["notes"] if existing else "")).strip()[:500],
        "payment_info": str(data.get("payment_info") if "payment_info" in data else (existing["payment_info"] if existing else "")).strip()[:400],
        "theme": theme,
        "signature_data_url": sig_url,
        "signer_name": str(data.get("signer_name") if "signer_name" in data else (existing["signer_name"] if existing else "")).strip()[:100],
        "signer_role": str(data.get("signer_role") if "signer_role" in data else (existing["signer_role"] if existing else "")).strip()[:100],
    }


def create_invoice(user_id: str, data: Dict) -> Dict:
    uid = normalize_user_id(user_id)
    cleaned = _sanitize_invoice_payload(uid, data, existing=None)
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with _get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO invoices (
                user_id, doc_type, doc_number, status, issue_date, due_date,
                client_name, client_phone, client_email, client_address, items_json,
                discount_type, discount_val, tax_pct, dp_amount,
                subtotal, discount_amount, tax_amount, grand_total, balance_due,
                notes, payment_info, theme, signature_data_url, signer_name, signer_role,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid,
                cleaned["doc_type"],
                cleaned["doc_number"],
                cleaned["status"],
                cleaned["issue_date"],
                cleaned["due_date"],
                cleaned["client_name"],
                cleaned["client_phone"],
                cleaned["client_email"],
                cleaned["client_address"],
                json.dumps(cleaned["items"], ensure_ascii=False),
                cleaned["discount_type"],
                cleaned["discount_val"],
                cleaned["tax_pct"],
                cleaned["dp_amount"],
                cleaned["subtotal"],
                cleaned["discount_amount"],
                cleaned["tax_amount"],
                cleaned["grand_total"],
                cleaned["balance_due"],
                cleaned["notes"],
                cleaned["payment_info"],
                cleaned["theme"],
                cleaned["signature_data_url"],
                cleaned["signer_name"],
                cleaned["signer_role"],
                now_iso,
                now_iso,
            ),
        )
        new_id = cur.lastrowid
        row = conn.execute("SELECT * FROM invoices WHERE id = ?", (new_id,)).fetchone()
        conn.commit()
    return _row_to_invoice(row)


def update_invoice(user_id: str, item_id: int, data: Dict) -> Optional[Dict]:
    uid = normalize_user_id(user_id)
    existing = get_invoice(uid, item_id)
    if not existing:
        return None
    cleaned = _sanitize_invoice_payload(uid, data, existing=existing)
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with _get_conn() as conn:
        conn.execute(
            """
            UPDATE invoices SET
                doc_type = ?, doc_number = ?, status = ?, issue_date = ?, due_date = ?,
                client_name = ?, client_phone = ?, client_email = ?, client_address = ?, items_json = ?,
                discount_type = ?, discount_val = ?, tax_pct = ?, dp_amount = ?,
                subtotal = ?, discount_amount = ?, tax_amount = ?, grand_total = ?, balance_due = ?,
                notes = ?, payment_info = ?, theme = ?, signature_data_url = ?, signer_name = ?, signer_role = ?,
                updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                cleaned["doc_type"],
                cleaned["doc_number"],
                cleaned["status"],
                cleaned["issue_date"],
                cleaned["due_date"],
                cleaned["client_name"],
                cleaned["client_phone"],
                cleaned["client_email"],
                cleaned["client_address"],
                json.dumps(cleaned["items"], ensure_ascii=False),
                cleaned["discount_type"],
                cleaned["discount_val"],
                cleaned["tax_pct"],
                cleaned["dp_amount"],
                cleaned["subtotal"],
                cleaned["discount_amount"],
                cleaned["tax_amount"],
                cleaned["grand_total"],
                cleaned["balance_due"],
                cleaned["notes"],
                cleaned["payment_info"],
                cleaned["theme"],
                cleaned["signature_data_url"],
                cleaned["signer_name"],
                cleaned["signer_role"],
                now_iso,
                int(item_id),
                uid,
            ),
        )
        row = conn.execute("SELECT * FROM invoices WHERE id = ?", (int(item_id),)).fetchone()
        conn.commit()
    return _row_to_invoice(row) if row else None


def delete_invoice(user_id: str, item_id: int) -> bool:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM invoices WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        )
        conn.commit()
        return cur.rowcount > 0


# ==============================================================================
# IMAGE DECODING HELPER (LOGO & DIGITAL SIGNATURE)
# ==============================================================================

def _decode_data_url_image(data_url: Optional[str], flatten_bg: Optional[Tuple[int, int, int]] = (255, 255, 255)) -> Optional[Image.Image]:
    if not data_url or not isinstance(data_url, str) or "base64," not in data_url:
        return None
    try:
        raw_b64 = data_url.split("base64,", 1)[1].strip()
        raw_bytes = base64.b64decode(raw_b64, validate=False)
        if len(raw_bytes) > 2 * 1024 * 1024:
            return None
        img = Image.open(io.BytesIO(raw_bytes))
        if flatten_bg is not None and img.mode in ("RGBA", "LA", "P"):
            rgba = img.convert("RGBA")
            canvas = Image.new("RGB", rgba.size, flatten_bg)
            canvas.paste(rgba, mask=rgba.split()[3])
            return canvas
        return img.convert("RGBA") if img.mode != "RGB" and flatten_bg is None else img.convert("RGB")
    except Exception:
        return None


def _build_draft_render_payload(data: Dict, profile: Dict) -> Dict:
    """Menggabungkan draft payload tanpa harus menyimpannya ke DB dulu."""
    items_raw = data.get("items") or []
    calc = calculate_totals(
        items_raw,
        discount_type=str(data.get("discount_type") or "nominal"),
        discount_val=float(data.get("discount_val") or 0),
        tax_pct=float(data.get("tax_pct") or 0),
        dp_amount=int(round(float(data.get("dp_amount") or 0))),
    )
    status = str(data.get("status") or "unpaid").lower()
    if status not in DOC_STATUSES:
        status = "unpaid"
    if status == "paid":
        calc["dp_amount"] = calc["grand_total"]
        calc["balance_due"] = 0
    doc_type = str(data.get("doc_type") or "invoice").lower()
    if doc_type not in DOC_TYPES:
        doc_type = "invoice"
    theme = str(data.get("theme") or profile.get("default_theme") or "forest").lower()
    if theme not in PDF_THEMES:
        theme = "forest"

    return {
        "doc_type": doc_type,
        "doc_number": str(data.get("doc_number") or "DRAFT-001").strip(),
        "status": status,
        "issue_date": str(data.get("issue_date") or datetime.now().strftime("%Y-%m-%d")).strip(),
        "due_date": str(data.get("due_date") or "").strip(),
        "client_name": str(data.get("client_name") or "Pelanggan").strip(),
        "client_phone": str(data.get("client_phone") or "").strip(),
        "client_email": str(data.get("client_email") or "").strip(),
        "client_address": str(data.get("client_address") or "").strip(),
        "items": calc["items"],
        "discount_type": calc["discount_type"],
        "discount_val": calc["discount_val"],
        "tax_pct": calc["tax_pct"],
        "dp_amount": calc["dp_amount"],
        "subtotal": calc["subtotal"],
        "discount_amount": calc["discount_amount"],
        "tax_amount": calc["tax_amount"],
        "grand_total": calc["grand_total"],
        "balance_due": calc["balance_due"],
        "terbilang": calc["terbilang"],
        "notes": str(data.get("notes") if "notes" in data else (profile.get("default_notes") or "")).strip(),
        "payment_info": str(data.get("payment_info") if "payment_info" in data else (profile.get("payment_info") or "")).strip(),
        "theme": theme,
        "signature_data_url": str(data.get("signature_data_url") if "signature_data_url" in data else (profile.get("signature_data_url") or "")).strip(),
        "signer_name": str(data.get("signer_name") if "signer_name" in data else (profile.get("signer_name") or "")).strip(),
        "signer_role": str(data.get("signer_role") if "signer_role" in data else (profile.get("signer_role") or "")).strip(),
    }


# ==============================================================================
# PDF A4 GENERATOR (fpdf2)
# ==============================================================================

def _hex_to_rgb(hex_str: str) -> Tuple[int, int, int]:
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def render_invoice_pdf(invoice: Dict, profile: Optional[Dict] = None) -> bytes:
    """Merender dokumen Invoice / Nota / Kwitansi A4 berstandar eksekutif."""
    prof = profile or {}
    theme_meta = PDF_THEMES.get(invoice.get("theme", "forest"), PDF_THEMES["forest"])
    type_meta = DOC_TYPES.get(invoice.get("doc_type", "invoice"), DOC_TYPES["invoice"])
    status_meta = DOC_STATUSES.get(invoice.get("status", "unpaid"), DOC_STATUSES["unpaid"])

    accent_rgb = theme_meta["rgb"]
    soft_rgb = theme_meta["soft_rgb"]
    status_rgb = _hex_to_rgb(status_meta["color"])

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()

    reg_path = _find_font_path(FONT_REGULAR_PATHS)
    bold_path = _find_font_path(FONT_BOLD_PATHS)
    if reg_path and bold_path:
        pdf.add_font("Sans", "", reg_path)
        pdf.add_font("Sans", "B", bold_path)
        font_family = "Sans"
    else:
        font_family = "Helvetica"

    # Top executive ribbon bar
    pdf.set_fill_color(*accent_rgb)
    pdf.rect(0, 0, 210, 8, style="F")

    # Header Left: Logo & Business Identity
    left_x = 15
    cur_y = 16
    logo_img = _decode_data_url_image(prof.get("logo_data_url"), flatten_bg=(255, 255, 255))
    text_x = left_x
    if logo_img is not None:
        logo_buf = io.BytesIO()
        logo_img.save(logo_buf, format="PNG")
        logo_buf.seek(0)
        aspect = logo_img.width / max(1, logo_img.height)
        draw_h = 16.0
        draw_w = min(32.0, draw_h * aspect)
        pdf.image(logo_buf, x=left_x, y=cur_y, w=draw_w, h=draw_h)
        text_x = left_x + draw_w + 5

    biz_name = (prof.get("business_name") or "Shedap Studio").strip()
    biz_tagline = (prof.get("tagline") or "").strip()
    biz_meta_parts = [p for p in [prof.get("address"), prof.get("phone"), prof.get("email")] if p and p.strip()]

    pdf.set_xy(text_x, cur_y)
    pdf.set_font(font_family, "B", 14)
    pdf.set_text_color(23, 22, 20)
    pdf.cell(92, 6, biz_name, new_x="LMARGIN", new_y="NEXT")

    if biz_tagline:
        pdf.set_x(text_x)
        pdf.set_font(font_family, "", 8.5)
        pdf.set_text_color(100, 100, 96)
        pdf.cell(92, 4.2, biz_tagline, new_x="LMARGIN", new_y="NEXT")

    if biz_meta_parts:
        pdf.set_x(text_x)
        pdf.set_font(font_family, "", 8)
        pdf.set_text_color(110, 110, 106)
        pdf.multi_cell(90, 3.8, "\n".join(biz_meta_parts))

    header_bottom_left = max(cur_y + 18, pdf.get_y() + 2)

    # Header Right: Document Title, Number, Date, Status Stamp
    pdf.set_xy(120, cur_y - 1)
    pdf.set_font(font_family, "B", 20)
    pdf.set_text_color(*accent_rgb)
    pdf.cell(75, 8, type_meta["title_upper"], align="R", new_x="LMARGIN", new_y="NEXT")

    pdf.set_x(120)
    pdf.set_font(font_family, "B", 9.5)
    pdf.set_text_color(40, 40, 38)
    pdf.cell(75, 5, f"No. {invoice.get('doc_number', '-')}", align="R", new_x="LMARGIN", new_y="NEXT")

    pdf.set_x(120)
    pdf.set_font(font_family, "", 8.5)
    pdf.set_text_color(95, 95, 92)
    date_line = f"Tanggal: {invoice.get('issue_date', '-')}"
    if invoice.get("due_date"):
        date_line += f"  |  Jatuh Tempo: {invoice['due_date']}"
    pdf.cell(75, 4.5, date_line, align="R", new_x="LMARGIN", new_y="NEXT")

    # Status stamp pill
    stamp_text = status_meta["stamp"]
    stamp_w = max(28, len(stamp_text) * 2.5 + 8)
    stamp_x = 195 - stamp_w
    stamp_y = pdf.get_y() + 2
    pdf.set_draw_color(*status_rgb)
    pdf.set_line_width(0.45)
    pdf.rect(stamp_x, stamp_y, stamp_w, 6.2)
    pdf.set_xy(stamp_x, stamp_y + 0.6)
    pdf.set_font(font_family, "B", 8)
    pdf.set_text_color(*status_rgb)
    pdf.cell(stamp_w, 5, stamp_text, align="C")

    y_after_header = max(header_bottom_left, stamp_y + 10)
    pdf.set_draw_color(214, 224, 218)
    pdf.set_line_width(0.35)
    pdf.line(15, y_after_header, 195, y_after_header)

    # Client Block
    y_client = y_after_header + 5
    pdf.set_xy(15, y_client)
    pdf.set_font(font_family, "B", 8)
    pdf.set_text_color(*accent_rgb)
    pdf.cell(95, 4.5, type_meta["client_heading"].upper(), new_x="LMARGIN", new_y="NEXT")

    pdf.set_x(15)
    pdf.set_font(font_family, "B", 11)
    pdf.set_text_color(20, 20, 20)
    pdf.cell(100, 5.5, str(invoice.get("client_name") or "-"), new_x="LMARGIN", new_y="NEXT")

    client_sub = [p for p in [invoice.get("client_phone"), invoice.get("client_email"), invoice.get("client_address")] if p and str(p).strip()]
    if client_sub:
        pdf.set_x(15)
        pdf.set_font(font_family, "", 8.5)
        pdf.set_text_color(85, 85, 82)
        pdf.multi_cell(105, 4.2, "\n".join(str(x) for x in client_sub))

    # Terbilang Box (Highlighted especially for Kwitansi or all documents)
    y_after_client = max(pdf.get_y() + 3, y_client + 18)
    terbilang_str = invoice.get("terbilang") or terbilang_id(int(invoice.get("grand_total") or 0))
    pdf.set_fill_color(*soft_rgb)
    pdf.set_draw_color(*accent_rgb)
    pdf.set_line_width(0.25)
    pdf.rect(15, y_after_client, 180, 10, style="FD")
    pdf.set_xy(18, y_after_client + 2.3)
    pdf.set_font(font_family, "B", 8)
    pdf.set_text_color(*accent_rgb)
    pdf.cell(20, 5, "Terbilang:")
    pdf.set_font(font_family, "B", 8.5)
    pdf.set_text_color(25, 25, 25)
    pdf.cell(154, 5, terbilang_str)

    # Items Table
    y_table = y_after_client + 15
    pdf.set_xy(15, y_table)
    col_widths = [10, 82, 24, 30, 34]  # Total = 180mm

    pdf.set_fill_color(*accent_rgb)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font(font_family, "B", 8.5)
    headers = ["No", "Deskripsi Item / Jasa", "Qty", "Harga Satuan", "Jumlah"]
    aligns = ["C", "L", "C", "R", "R"]
    for i, h in enumerate(headers):
        pdf.cell(col_widths[i], 8, h, border=0, align=aligns[i], fill=True)
    pdf.ln(8)

    items = invoice.get("items") or []
    pdf.set_font(font_family, "", 8.5)
    for idx, it in enumerate(items, start=1):
        if pdf.get_y() > 245:
            pdf.add_page()
        bg_row = (250, 251, 250) if idx % 2 == 1 else (243, 246, 244)
        pdf.set_fill_color(*bg_row)
        pdf.set_text_color(25, 25, 25)

        qty_str = f"{it.get('qty', 1)} {it.get('unit', 'pcs')}".strip()
        price_str = format_rupiah(int(it.get("unit_price") or 0))
        total_str = format_rupiah(int(it.get("line_total") or 0))
        name_str = str(it.get("name") or "Item")
        if len(name_str) > 54:
            name_str = name_str[:51] + "..."

        row_h = 7.2
        pdf.set_x(15)
        pdf.cell(col_widths[0], row_h, str(idx), align="C", fill=True)
        pdf.cell(col_widths[1], row_h, name_str, align="L", fill=True)
        pdf.cell(col_widths[2], row_h, qty_str, align="C", fill=True)
        pdf.cell(col_widths[3], row_h, price_str, align="R", fill=True)
        pdf.set_font(font_family, "B", 8.5)
        pdf.cell(col_widths[4], row_h, total_str, align="R", fill=True)
        pdf.set_font(font_family, "", 8.5)
        pdf.ln(row_h)

    pdf.set_draw_color(214, 224, 218)
    pdf.line(15, pdf.get_y(), 195, pdf.get_y())

    # Totals & Bottom Two-Column Section
    y_bottom = pdf.get_y() + 6
    if y_bottom > 225:
        pdf.add_page()
        y_bottom = 20

    # Right side: Financial Totals
    sum_x = 118
    pdf.set_xy(sum_x, y_bottom)

    def _draw_sum_line(label: str, val_str: str, bold: bool = False, highlight: bool = False):
        pdf.set_x(sum_x)
        if highlight:
            pdf.set_fill_color(*accent_rgb)
            pdf.set_text_color(255, 255, 255)
            pdf.set_font(font_family, "B", 9.5)
            pdf.cell(38, 7.5, f" {label}", fill=True)
            pdf.cell(39, 7.5, f"{val_str} ", align="R", fill=True, new_x="LMARGIN", new_y="NEXT")
        else:
            pdf.set_text_color(55, 55, 55)
            pdf.set_font(font_family, "B" if bold else "", 8.5)
            pdf.cell(38, 5.5, label)
            pdf.set_text_color(20, 20, 20)
            pdf.cell(39, 5.5, val_str, align="R", new_x="LMARGIN", new_y="NEXT")

    _draw_sum_line("Subtotal", format_rupiah(int(invoice.get("subtotal") or 0)))
    if int(invoice.get("discount_amount") or 0) > 0:
        _draw_sum_line("Diskon", f"-{format_rupiah(int(invoice['discount_amount']))}")
    if float(invoice.get("tax_pct") or 0) > 0:
        pct = invoice["tax_pct"]
        pct_lbl = int(pct) if float(pct).is_integer() else pct
        _draw_sum_line(f"Pajak PPN ({pct_lbl}%)", format_rupiah(int(invoice.get("tax_amount") or 0)))

    pdf.ln(1)
    _draw_sum_line("TOTAL", format_rupiah(int(invoice.get("grand_total") or 0)), bold=True, highlight=True)

    if int(invoice.get("dp_amount") or 0) > 0:
        pdf.ln(1)
        _draw_sum_line("Sudah Dibayar / DP", format_rupiah(int(invoice["dp_amount"])))
        _draw_sum_line("Sisa Tagihan", format_rupiah(int(invoice.get("balance_due") or 0)), bold=True)

    y_right_end = pdf.get_y()

    # Left side: Payment Info & Notes
    pdf.set_xy(15, y_bottom)
    pay_info = (invoice.get("payment_info") or prof.get("payment_info") or "").strip()
    notes_txt = (invoice.get("notes") or prof.get("default_notes") or "").strip()

    if pay_info:
        pdf.set_font(font_family, "B", 8)
        pdf.set_text_color(*accent_rgb)
        pdf.cell(95, 4.5, "METODE PEMBAYARAN", new_x="LMARGIN", new_y="NEXT")
        pdf.set_x(15)
        pdf.set_font(font_family, "", 8.2)
        pdf.set_text_color(45, 45, 45)
        pdf.multi_cell(94, 4.1, pay_info)
        pdf.ln(3)

    if notes_txt:
        pdf.set_x(15)
        pdf.set_font(font_family, "B", 8)
        pdf.set_text_color(*accent_rgb)
        pdf.cell(95, 4.5, "CATATAN", new_x="LMARGIN", new_y="NEXT")
        pdf.set_x(15)
        pdf.set_font(font_family, "", 8)
        pdf.set_text_color(85, 85, 82)
        pdf.multi_cell(94, 4, notes_txt)

    # Signature Block on Bottom Right
    y_sig_top = max(y_right_end + 8, pdf.get_y() + 6)
    if y_sig_top > 248:
        pdf.add_page()
        y_sig_top = 24

    sig_x = 136
    pdf.set_xy(sig_x, y_sig_top)
    pdf.set_font(font_family, "", 8.2)
    pdf.set_text_color(90, 90, 88)
    pdf.cell(58, 4.5, "Hormat kami,", align="C", new_x="LMARGIN", new_y="NEXT")

    sig_img = _decode_data_url_image(invoice.get("signature_data_url") or prof.get("signature_data_url"), flatten_bg=(255, 255, 255))
    if sig_img is not None:
        sig_buf = io.BytesIO()
        sig_img.save(sig_buf, format="PNG")
        sig_buf.seek(0)
        aspect = sig_img.width / max(1, sig_img.height)
        sh = 18.0
        sw = min(46.0, sh * aspect)
        pdf.image(sig_buf, x=sig_x + (58 - sw) / 2, y=y_sig_top + 5, w=sw, h=sh)
        y_name = y_sig_top + 24
    else:
        y_name = y_sig_top + 21

    pdf.set_draw_color(180, 185, 182)
    pdf.line(sig_x + 6, y_name, sig_x + 52, y_name)
    signer_name = (invoice.get("signer_name") or prof.get("signer_name") or biz_name).strip()
    signer_role = (invoice.get("signer_role") or prof.get("signer_role") or "").strip()

    pdf.set_xy(sig_x, y_name + 1.5)
    pdf.set_font(font_family, "B", 8.8)
    pdf.set_text_color(20, 20, 20)
    pdf.cell(58, 4.5, signer_name, align="C", new_x="LMARGIN", new_y="NEXT")
    if signer_role:
        pdf.set_x(sig_x)
        pdf.set_font(font_family, "", 7.8)
        pdf.set_text_color(105, 105, 102)
        pdf.cell(58, 4, signer_role, align="C")

    # Footer line
    pdf.set_xy(15, 282)
    pdf.set_font(font_family, "", 7.2)
    pdf.set_text_color(145, 145, 142)
    pdf.cell(180, 4, "Dokumen dibuat dengan ShedapInvoice", align="C")

    out = pdf.output()
    return bytes(out)


# ==============================================================================
# PNG HD GENERATOR (Pillow, 1200px wide ready for WhatsApp / Telegram)
# ==============================================================================

def _load_pil_font(bold: bool, size: int) -> ImageFont.ImageFont:
    path = _find_font_path(FONT_BOLD_PATHS if bold else FONT_REGULAR_PATHS)
    if path:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            pass
    return ImageFont.load_default()


def render_invoice_png(invoice: Dict, profile: Optional[Dict] = None) -> bytes:
    """Merender dokumen Invoice / Nota / Kwitansi menjadi gambar PNG 1200px siap kirim."""
    prof = profile or {}
    theme_meta = PDF_THEMES.get(invoice.get("theme", "forest"), PDF_THEMES["forest"])
    type_meta = DOC_TYPES.get(invoice.get("doc_type", "invoice"), DOC_TYPES["invoice"])
    status_meta = DOC_STATUSES.get(invoice.get("status", "unpaid"), DOC_STATUSES["unpaid"])

    accent = theme_meta["rgb"]
    soft_bg = theme_meta["soft_rgb"]
    status_rgb = _hex_to_rgb(status_meta["color"])

    W = 1200
    items = invoice.get("items") or []
    extra_lines = max(0, len(items) - 1)
    H = max(1450, 1180 + extra_lines * 74)

    img = Image.new("RGB", (W, H), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    f_title = _load_pil_font(True, 46)
    f_h2 = _load_pil_font(True, 30)
    f_bold = _load_pil_font(True, 22)
    f_reg = _load_pil_font(False, 21)
    f_sm_b = _load_pil_font(True, 18)
    f_sm = _load_pil_font(False, 18)

    # Top ribbon
    draw.rectangle([0, 0, W, 24], fill=accent)

    # Business Header
    pad = 72
    text_x = pad
    y = 66
    logo_img = _decode_data_url_image(prof.get("logo_data_url"), flatten_bg=(255, 255, 255))
    if logo_img is not None:
        lh = 92
        lw = min(180, int(lh * (logo_img.width / max(1, logo_img.height))))
        logo_resized = logo_img.resize((lw, lh), Image.Resampling.LANCZOS)
        img.paste(logo_resized, (pad, y))
        text_x = pad + lw + 26

    biz_name = (prof.get("business_name") or "Shedap Studio").strip()
    draw.text((text_x, y), biz_name, fill=(23, 22, 20), font=f_h2)
    y_left = y + 40
    if prof.get("tagline"):
        draw.text((text_x, y_left), str(prof["tagline"])[:55], fill=(105, 105, 100), font=f_sm)
        y_left += 26
    for part in [prof.get("phone"), prof.get("email"), prof.get("address")]:
        if part and str(part).strip():
            draw.text((text_x, y_left), str(part).strip()[:62], fill=(105, 105, 100), font=f_sm)
            y_left += 25

    # Right Document Title & Meta
    title_str = type_meta["title_upper"]
    tb = draw.textbbox((0, 0), title_str, font=f_title)
    draw.text((W - pad - (tb[2] - tb[0]), 62), title_str, fill=accent, font=f_title)

    no_str = f"No. {invoice.get('doc_number', '-')}"
    nb = draw.textbbox((0, 0), no_str, font=f_bold)
    draw.text((W - pad - (nb[2] - nb[0]), 120), no_str, fill=(35, 35, 35), font=f_bold)

    dt_str = f"Tanggal: {invoice.get('issue_date', '-')}"
    db = draw.textbbox((0, 0), dt_str, font=f_sm)
    draw.text((W - pad - (db[2] - db[0]), 152), dt_str, fill=(100, 100, 96), font=f_sm)

    # Stamp box
    stamp_str = status_meta["stamp"]
    sb = draw.textbbox((0, 0), stamp_str, font=f_sm_b)
    sw = (sb[2] - sb[0]) + 32
    sx = W - pad - sw
    sy = 186
    draw.rounded_rectangle([sx, sy, sx + sw, sy + 36], radius=8, outline=status_rgb, width=3)
    draw.text((sx + 16, sy + 7), stamp_str, fill=status_rgb, font=f_sm_b)

    y = max(y_left + 20, 248)
    draw.line([(pad, y), (W - pad, y)], fill=(214, 224, 218), width=2)
    y += 28

    # Client Block
    draw.text((pad, y), type_meta["client_heading"].upper(), fill=accent, font=f_sm_b)
    y += 28
    draw.text((pad, y), str(invoice.get("client_name") or "-"), fill=(20, 20, 20), font=f_h2)
    y += 40
    for cinfo in [invoice.get("client_phone"), invoice.get("client_email"), invoice.get("client_address")]:
        if cinfo and str(cinfo).strip():
            draw.text((pad, y), str(cinfo).strip()[:82], fill=(90, 90, 88), font=f_sm)
            y += 26

    # Terbilang Bar
    y += 16
    terb = invoice.get("terbilang") or terbilang_id(int(invoice.get("grand_total") or 0))
    draw.rounded_rectangle([pad, y, W - pad, y + 54], radius=12, fill=soft_bg, outline=accent, width=2)
    draw.text((pad + 20, y + 15), f"Terbilang: {terb}"[:88], fill=(23, 22, 20), font=f_sm_b)
    y += 78

    # Table Header
    draw.rounded_rectangle([pad, y, W - pad, y + 54], radius=10, fill=accent)
    draw.text((pad + 20, y + 15), "Deskripsi Item / Jasa", fill=(255, 255, 255), font=f_sm_b)
    draw.text((pad + 560, y + 15), "Qty", fill=(255, 255, 255), font=f_sm_b)
    draw.text((pad + 700, y + 15), "Harga", fill=(255, 255, 255), font=f_sm_b)
    jb = draw.textbbox((0, 0), "Jumlah", font=f_sm_b)
    draw.text((W - pad - 20 - (jb[2] - jb[0]), y + 15), "Jumlah", fill=(255, 255, 255), font=f_sm_b)
    y += 62

    for idx, it in enumerate(items):
        row_bg = (249, 251, 249) if idx % 2 == 0 else (241, 245, 243)
        draw.rectangle([pad, y, W - pad, y + 62], fill=row_bg)
        nm = str(it.get("name") or "Item")[:38]
        qty_s = f"{it.get('qty', 1)} {it.get('unit', 'pcs')}"[:12]
        pr_s = format_rupiah(int(it.get("unit_price") or 0))
        tot_s = format_rupiah(int(it.get("line_total") or 0))

        draw.text((pad + 20, y + 18), nm, fill=(23, 22, 20), font=f_reg)
        draw.text((pad + 560, y + 18), qty_s, fill=(75, 75, 72), font=f_reg)
        draw.text((pad + 700, y + 18), pr_s, fill=(75, 75, 72), font=f_reg)
        tb2 = draw.textbbox((0, 0), tot_s, font=f_bold)
        draw.text((W - pad - 20 - (tb2[2] - tb2[0]), y + 18), tot_s, fill=(23, 22, 20), font=f_bold)
        y += 66

    y += 18
    draw.line([(pad, y), (W - pad, y)], fill=(214, 224, 218), width=2)
    y += 28

    # Totals Right Column
    y_left_bottom = y
    tx_lbl = 670

    def _draw_png_sum(lbl: str, val_s: str, big: bool = False):
        nonlocal y
        if big:
            draw.rounded_rectangle([tx_lbl - 16, y - 6, W - pad, y + 48], radius=10, fill=accent)
            draw.text((tx_lbl, y + 6), lbl, fill=(255, 255, 255), font=f_bold)
            vb = draw.textbbox((0, 0), val_s, font=f_bold)
            draw.text((W - pad - 16 - (vb[2] - vb[0]), y + 6), val_s, fill=(255, 255, 255), font=f_bold)
            y += 60
        else:
            draw.text((tx_lbl, y), lbl, fill=(95, 95, 92), font=f_reg)
            vb = draw.textbbox((0, 0), val_s, font=f_bold)
            draw.text((W - pad - (vb[2] - vb[0]), y), val_s, fill=(23, 22, 20), font=f_bold)
            y += 34

    _draw_png_sum("Subtotal", format_rupiah(int(invoice.get("subtotal") or 0)))
    if int(invoice.get("discount_amount") or 0) > 0:
        _draw_png_sum("Diskon", f"-{format_rupiah(int(invoice['discount_amount']))}")
    if float(invoice.get("tax_pct") or 0) > 0:
        pct = invoice["tax_pct"]
        pct_lbl = int(pct) if float(pct).is_integer() else pct
        _draw_png_sum(f"PPN ({pct_lbl}%)", format_rupiah(int(invoice.get("tax_amount") or 0)))

    y += 6
    _draw_png_sum("TOTAL", format_rupiah(int(invoice.get("grand_total") or 0)), big=True)
    if int(invoice.get("dp_amount") or 0) > 0:
        _draw_png_sum("DP / Terbayar", format_rupiah(int(invoice["dp_amount"])))
        _draw_png_sum("Sisa Tagihan", format_rupiah(int(invoice.get("balance_due") or 0)))

    # Left Column Payment Info & Notes
    pay_txt = (invoice.get("payment_info") or prof.get("payment_info") or "").strip()
    note_txt = (invoice.get("notes") or prof.get("default_notes") or "").strip()
    yl = y_left_bottom
    if pay_txt:
        draw.text((pad, yl), "METODE PEMBAYARAN", fill=accent, font=f_sm_b)
        yl += 28
        for line in pay_txt.splitlines()[:4]:
            draw.text((pad, yl), line[:44], fill=(45, 45, 42), font=f_sm)
            yl += 24
        yl += 16
    if note_txt:
        draw.text((pad, yl), "CATATAN", fill=accent, font=f_sm_b)
        yl += 28
        for line in note_txt.splitlines()[:3]:
            draw.text((pad, yl), line[:44], fill=(95, 95, 92), font=f_sm)
            yl += 24

    # Signature Right Bottom
    y_sig = max(y + 32, yl + 28)
    sig_cx = W - pad - 140
    draw.text((sig_cx - 56, y_sig), "Hormat kami,", fill=(100, 100, 96), font=f_sm)
    sig_img = _decode_data_url_image(invoice.get("signature_data_url") or prof.get("signature_data_url"), flatten_bg=(255, 255, 255))
    if sig_img is not None:
        sh = 100
        sw = min(240, int(sh * (sig_img.width / max(1, sig_img.height))))
        sig_res = sig_img.resize((sw, sh), Image.Resampling.LANCZOS)
        img.paste(sig_res, (sig_cx - sw // 2, y_sig + 30))

    line_y = y_sig + 142
    draw.line([(sig_cx - 120, line_y), (sig_cx + 120, line_y)], fill=(180, 188, 184), width=2)
    sname = (invoice.get("signer_name") or prof.get("signer_name") or biz_name).strip()
    srole = (invoice.get("signer_role") or prof.get("signer_role") or "").strip()
    snb = draw.textbbox((0, 0), sname, font=f_bold)
    draw.text((sig_cx - (snb[2] - snb[0]) // 2, line_y + 10), sname, fill=(23, 22, 20), font=f_bold)
    if srole:
        srb = draw.textbbox((0, 0), srole, font=f_sm)
        draw.text((sig_cx - (srb[2] - srb[0]) // 2, line_y + 38), srole, fill=(105, 105, 100), font=f_sm)

    # Crop tight cleanly so no excess white space
    final_h = min(H, max(line_y + 105, 900))
    if final_h < H:
        img = img.crop((0, 0, W, final_h))

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()
