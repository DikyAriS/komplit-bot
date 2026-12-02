"""
Konstanta kategori, parser nominal Indonesia, dan auto-deteksi kategori untuk ShedapDompet.
"""

import re
from typing import Dict, List, Optional

EXPENSE_CATEGORIES: List[Dict] = [
    {
        "id": "makan",
        "label": "Makan & Minum",
        "emoji": "🍜",
        "color": "#F97316",
        "keywords": [
            "makan", "nasi", "ayam", "bakso", "mie", "warteg", "sarapan", "lunch",
            "dinner", "soto", "sate", "geprek", "resto", "gofood", "grabfood",
            "shopeefood", "lauk", "sayur", "buah", "padang", "pecel", "seblak",
        ],
    },
    {
        "id": "kopi",
        "label": "Kopi & Jajan",
        "emoji": "☕",
        "color": "#EAB308",
        "keywords": [
            "kopi", "coffee", "cafe", "boba", "teh", "jajan", "snack", "roti",
            "kue", "es", "minuman", "indomaret", "alfamart", "cemilan",
            "starbucks", "kenangan", "fore", "mixue", "matcha",
        ],
    },
    {
        "id": "transport",
        "label": "Transportasi",
        "emoji": "🛵",
        "color": "#3B82F6",
        "keywords": [
            "bensin", "pertalite", "pertamax", "ojol", "gojek", "grab", "maxim",
            "parkir", "tol", "kereta", "krl", "mrt", "bus", "transjakarta",
            "bbm", "servis", "oli", "tambal", "cuci motor", "grabcar", "gocar",
        ],
    },
    {
        "id": "belanja",
        "label": "Belanja",
        "emoji": "🛍️",
        "color": "#EC4899",
        "keywords": [
            "belanja", "shopee", "tokped", "tokopedia", "lazada", "tiktokshop",
            "baju", "celana", "sepatu", "skincare", "sabun", "shampoo",
            "kebutuhan", "supermarket", "pasar", "tas", "kado",
        ],
    },
    {
        "id": "tagihan",
        "label": "Tagihan & Pulsa",
        "emoji": "⚡",
        "color": "#8B5CF6",
        "keywords": [
            "listrik", "pln", "token", "wifi", "internet", "pulsa", "kuota",
            "paket data", "air", "pdam", "kos", "kontrakan", "sewa", "cicilan",
            "bpjs", "langganan", "netflix", "spotify", "youtube", "tagihan",
        ],
    },
    {
        "id": "hiburan",
        "label": "Hiburan",
        "emoji": "🎮",
        "color": "#06B6D4",
        "keywords": [
            "nonton", "bioskop", "game", "topup", "steam", "ml", "valorant",
            "karaoke", "nongkrong", "jalan", "liburan", "tiket", "konser", "film",
        ],
    },
    {
        "id": "kesehatan",
        "label": "Kesehatan",
        "emoji": "💊",
        "color": "#EF4444",
        "keywords": [
            "obat", "apotek", "dokter", "klinik", "rs", "rumah sakit",
            "vitamin", "gym", "olahraga", "periksa", "gigi",
        ],
    },
    {
        "id": "lainnya",
        "label": "Lainnya",
        "emoji": "📦",
        "color": "#64748B",
        "keywords": [],
    },
]

INCOME_CATEGORIES: List[Dict] = [
    {
        "id": "gaji",
        "label": "Gaji",
        "emoji": "💼",
        "color": "#10B981",
        "keywords": ["gaji", "salary", "upah", "bulanan"],
    },
    {
        "id": "freelance",
        "label": "Freelance / Proyek",
        "emoji": "💻",
        "color": "#14B8A6",
        "keywords": [
            "freelance", "proyek", "project", "jasa", "klien", "client",
            "desain", "coding", "jualan", "omset", "orderan",
        ],
    },
    {
        "id": "bonus",
        "label": "Bonus / THR",
        "emoji": "🎁",
        "color": "#22C55E",
        "keywords": ["bonus", "thr", "komisi", "insentif", "cashback", "dividen", "bunga"],
    },
    {
        "id": "hadiah",
        "label": "Transfer / Hadiah",
        "emoji": "🤝",
        "color": "#34D399",
        "keywords": ["hadiah", "dikasih", "transfer", "kiriman", "orang tua", "ortu", "refund", "patungan"],
    },
    {
        "id": "lainnya_masuk",
        "label": "Pemasukan Lain",
        "emoji": "💰",
        "color": "#059669",
        "keywords": [],
    },
]

CATEGORY_MAP: Dict[str, Dict] = {
    c["id"]: c for c in (EXPENSE_CATEGORIES + INCOME_CATEGORIES)
}
EXPENSE_CAT_IDS = {c["id"] for c in EXPENSE_CATEGORIES}
INCOME_CAT_IDS = {c["id"] for c in INCOME_CATEGORIES}


def get_category_meta(category_id: str, tx_type: str = "expense") -> Dict:
    """Mengambil metadata kategori yang valid sesuai tipe transaksi."""
    if tx_type == "income":
        if category_id in INCOME_CAT_IDS:
            return CATEGORY_MAP[category_id]
        return CATEGORY_MAP["lainnya_masuk"]
    if category_id in EXPENSE_CAT_IDS:
        return CATEGORY_MAP[category_id]
    return CATEGORY_MAP["lainnya"]


def detect_category(note: str, tx_type: str = "expense") -> str:
    """Mendeteksi kategori otomatis dari kata kunci pada catatan."""
    text = (note or "").lower().strip()
    categories = INCOME_CATEGORIES if tx_type == "income" else EXPENSE_CATEGORIES
    default_id = "lainnya_masuk" if tx_type == "income" else "lainnya"
    if not text:
        return default_id

    for cat in categories:
        for kw in cat.get("keywords", []):
            if re.search(rf"\b{re.escape(kw)}\b", text):
                return cat["id"]

    # Fallback substring match jika tidak kena word boundary (misal 'kopikenangan')
    for cat in categories:
        for kw in cat.get("keywords", []):
            if len(kw) >= 4 and kw in text:
                return cat["id"]

    return default_id


def parse_amount_token(token: str) -> Optional[int]:
    """
    Mem-parsing nominal bahasa Indonesia menjadi integer positif Rupiah.
    Mendukung: 25000, 25.000, 25,000, Rp25rb, 25k, 25ribu, 1.5jt, 2,5juta, +50rb.
    """
    if not token:
        return None

    s = token.strip().lower()
    s = s.lstrip("+-")
    if s.startswith("rp"):
        s = s[2:].strip()
    s = s.rstrip(".,;")
    if not s:
        return None

    multiplier = 1
    suffix_match = re.match(r"^([0-9][0-9.,]*)\s*(juta|jt|ribu|rb|k)$", s)
    if suffix_match:
        num_str = suffix_match.group(1)
        unit = suffix_match.group(2)
        if unit in ("jt", "juta"):
            multiplier = 1_000_000
        else:
            multiplier = 1_000

        # Jika format seperti 25.000rb atau 1.500k (jarang tapi bisa) vs 1.5jt
        if re.match(r"^\d{1,3}([.,]\d{3})+$", num_str):
            num_val = float(num_str.replace(".", "").replace(",", ""))
        else:
            # Ganti koma desimal Indonesia menjadi titik
            if "," in num_str and "." not in num_str:
                num_str = num_str.replace(",", ".")
            elif "," in num_str and "." in num_str:
                num_str = num_str.replace(".", "").replace(",", ".")
            try:
                num_val = float(num_str)
            except ValueError:
                return None

        val = int(round(num_val * multiplier))
        return val if val > 0 else None

    # Angka murni tanpa suffix (boleh pemisah ribuan titik atau koma)
    if re.match(r"^\d{1,3}([.,]\d{3})+$", s):
        cleaned = s.replace(".", "").replace(",", "")
        val = int(cleaned)
        return val if val > 0 else None

    if re.match(r"^\d+$", s):
        val = int(s)
        return val if val > 0 else None

    return None


def parse_quick_input(raw_text: str) -> Optional[Dict]:
    """
    Mem-parsing teks cepat seperti:
    - 'kopi kenangan 25rb' -> expense, 25000, kopi kenangan, kopi
    - '+gaji 5jt' -> income, 5000000, gaji, gaji
    - '+ 350rb freelance desain' -> income, 350000, freelance desain, freelance
    - '50k bensin pertalite' -> expense, 50000, bensin pertalite, transport
    """
    text = (raw_text or "").strip()
    if not text:
        return None

    tokens = text.split()
    if not tokens:
        return None

    tx_type = "expense"
    if text.startswith("+"):
        tx_type = "income"

    # Cari token nominal: prioritaskan token terakhir dulu, lalu token pertama, lalu scan dari belakang
    amount_idx = None
    amount_val = None

    # Cek jika salah satu token diawali '+' (misal "gaji +5jt")
    for tok in tokens:
        if tok.startswith("+") and len(tok) > 1 and parse_amount_token(tok) is not None:
            tx_type = "income"
            break

    # Gabungkan kasus "Rp 25.000" atau "+ 350rb"
    normalized_tokens = []
    i = 0
    while i < len(tokens):
        cur = tokens[i]
        if cur.lower() in ("rp", "rp.", "+", "-") and i + 1 < len(tokens):
            if cur == "+":
                tx_type = "income"
                i += 1
                continue
            elif cur == "-":
                i += 1
                continue
            else:
                normalized_tokens.append(tokens[i + 1])
                i += 2
                continue
        normalized_tokens.append(cur)
        i += 1

    if not normalized_tokens:
        return None

    # Cek token terakhir, lalu token pertama, lalu lainnya dari belakang
    candidate_indices = [len(normalized_tokens) - 1]
    if len(normalized_tokens) > 1:
        candidate_indices.append(0)
        for idx in range(len(normalized_tokens) - 2, 0, -1):
            candidate_indices.append(idx)

    for idx in candidate_indices:
        parsed = parse_amount_token(normalized_tokens[idx])
        if parsed is not None:
            amount_idx = idx
            amount_val = parsed
            if normalized_tokens[idx].startswith("+"):
                tx_type = "income"
            break

    if amount_val is None or amount_idx is None:
        return None

    note_tokens = [
        tok for idx, tok in enumerate(normalized_tokens) if idx != amount_idx
    ]
    note = " ".join(note_tokens).lstrip("+-").strip()
    category = detect_category(note, tx_type)

    if not note:
        category_meta = get_category_meta(category, tx_type)
        note = category_meta["label"]

    return {
        "type": tx_type,
        "amount": amount_val,
        "note": note,
        "category": category,
    }


def format_rupiah(amount: int) -> str:
    """Memformat integer menjadi string Rupiah rapi (mis. Rp 25.000)."""
    try:
        val = int(round(amount))
    except (TypeError, ValueError):
        val = 0
    sign = "-" if val < 0 else ""
    formatted = f"{abs(val):,}".replace(",", ".")
    return f"{sign}Rp {formatted}"
