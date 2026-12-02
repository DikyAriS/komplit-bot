"""
Konstanta dokumen, tema eksekutif, format Rupiah, Terbilang Indonesia,
dan kalkulator total untuk ShedapInvoice.
"""

from typing import Dict, List

DOC_TYPES: Dict[str, Dict] = {
    "invoice": {"id": "invoice", "label": "Invoice", "title_upper": "INVOICE", "client_heading": "Ditagihkan Kepada"},
    "kwitansi": {"id": "kwitansi", "label": "Kwitansi", "title_upper": "KWITANSI", "client_heading": "Telah Diterima Dari"},
    "nota": {"id": "nota", "label": "Nota Penjualan", "title_upper": "NOTA PENJUALAN", "client_heading": "Kepada Yth."},
}

DOC_STATUSES: Dict[str, Dict] = {
    "unpaid": {"id": "unpaid", "label": "Belum Lunas", "stamp": "BELUM LUNAS", "color": "#C25E3A"},
    "dp": {"id": "dp", "label": "DP / Sebagian", "stamp": "PEMBAYARAN DP", "color": "#B45309"},
    "paid": {"id": "paid", "label": "Lunas", "stamp": "LUNAS", "color": "#15803D"},
    "overdue": {"id": "overdue", "label": "Jatuh Tempo", "stamp": "JATUH TEMPO", "color": "#BE123C"},
}

PDF_THEMES: Dict[str, Dict] = {
    "forest": {"id": "forest", "label": "Pine Ink", "hex": "#0D3B2E", "rgb": (13, 59, 46), "soft_rgb": (240, 245, 242)},
    "navy": {"id": "navy", "label": "Swiss Navy", "hex": "#1E3A5F", "rgb": (30, 58, 95), "soft_rgb": (241, 245, 249)},
    "charcoal": {"id": "charcoal", "label": "Obsidian", "hex": "#18181B", "rgb": (24, 24, 27), "soft_rgb": (244, 244, 245)},
    "terracotta": {"id": "terracotta", "label": "Copper", "hex": "#9A3412", "rgb": (154, 52, 18), "soft_rgb": (253, 244, 240)},
}


def format_rupiah(amount: int) -> str:
    """Memformat bilangan bulat menjadi format mata uang Rp dengan titik ribuan."""
    val = int(round(amount or 0))
    sign = "-" if val < 0 else ""
    abs_str = f"{abs(val):,}".replace(",", ".")
    return f"{sign}Rp {abs_str}"


_ANGKA_KATA = [
    "",
    "Satu",
    "Dua",
    "Tiga",
    "Empat",
    "Lima",
    "Enam",
    "Tujuh",
    "Delapan",
    "Sembilan",
    "Sepuluh",
    "Sebelas",
]


def _terbilang_core(n: int) -> str:
    if n == 0:
        return ""
    if n < 12:
        return _ANGKA_KATA[n]
    if n < 20:
        return f"{_terbilang_core(n - 10)} Belas"
    if n < 100:
        puluh = _terbilang_core(n // 10)
        sisa = _terbilang_core(n % 10)
        return f"{puluh} Puluh {sisa}".strip()
    if n < 200:
        return f"Seratus {_terbilang_core(n - 100)}".strip()
    if n < 1000:
        ratus = _terbilang_core(n // 100)
        sisa = _terbilang_core(n % 100)
        return f"{ratus} Ratus {sisa}".strip()
    if n < 2000:
        return f"Seribu {_terbilang_core(n - 1000)}".strip()
    if n < 1_000_000:
        ribu = _terbilang_core(n // 1000)
        sisa = _terbilang_core(n % 1000)
        return f"{ribu} Ribu {sisa}".strip()
    if n < 1_000_000_000:
        juta = _terbilang_core(n // 1_000_000)
        sisa = _terbilang_core(n % 1_000_000)
        return f"{juta} Juta {sisa}".strip()
    if n < 1_000_000_000_000:
        miliar = _terbilang_core(n // 1_000_000_000)
        sisa = _terbilang_core(n % 1_000_000_000)
        return f"{miliar} Miliar {sisa}".strip()
    triliun = _terbilang_core(n // 1_000_000_000_000)
    sisa = _terbilang_core(n % 1_000_000_000_000)
    return f"{triliun} Triliun {sisa}".strip()


def terbilang_id(amount: int) -> str:
    """Mengubah nominal angka menjadi teks Terbilang Bahasa Indonesia resmi."""
    val = int(round(amount or 0))
    if val == 0:
        return "Nol Rupiah"
    prefix = "Minus " if val < 0 else ""
    words = " ".join(_terbilang_core(abs(val)).split())
    return f"{prefix}{words} Rupiah"


def normalize_items(items: List[Dict]) -> List[Dict]:
    """Menormalisasi daftar item jasa/barang beserta total tiap barisnya."""
    cleaned: List[Dict] = []
    if not isinstance(items, list):
        return cleaned
    for raw in items:
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("name") or "").strip()
        try:
            qty = float(raw.get("qty") if raw.get("qty") is not None else 1)
        except Exception:
            qty = 1.0
        qty = max(0.0, qty)
        unit = str(raw.get("unit") or "pcs").strip()[:16] or "pcs"
        try:
            unit_price = int(round(float(raw.get("unit_price") or 0)))
        except Exception:
            unit_price = 0
        unit_price = max(0, unit_price)
        if not name and unit_price == 0:
            continue
        line_total = int(round(qty * unit_price))
        cleaned.append(
            {
                "name": name or "Item / Jasa",
                "qty": int(qty) if qty.is_integer() else round(qty, 2),
                "unit": unit,
                "unit_price": unit_price,
                "line_total": line_total,
            }
        )
    return cleaned


def calculate_totals(
    items: List[Dict],
    discount_type: str = "nominal",
    discount_val: float = 0,
    tax_pct: float = 0,
    dp_amount: int = 0,
) -> Dict:
    """Menghitung subtotal, diskon, pajak PPN, grand total, sisa tagihan, dan terbilang."""
    norm_items = normalize_items(items)
    subtotal = sum(it["line_total"] for it in norm_items)

    d_type = "percent" if str(discount_type or "").lower() == "percent" else "nominal"
    try:
        d_val = max(0.0, float(discount_val or 0))
    except Exception:
        d_val = 0.0

    if d_type == "percent":
        d_val = min(100.0, d_val)
        discount_amount = int(round(subtotal * (d_val / 100.0)))
    else:
        discount_amount = min(subtotal, int(round(d_val)))

    after_discount = max(0, subtotal - discount_amount)

    try:
        t_pct = max(0.0, min(100.0, float(tax_pct or 0)))
    except Exception:
        t_pct = 0.0
    tax_amount = int(round(after_discount * (t_pct / 100.0)))

    grand_total = after_discount + tax_amount

    try:
        dp_val = max(0, min(grand_total, int(round(float(dp_amount or 0)))))
    except Exception:
        dp_val = 0

    balance_due = max(0, grand_total - dp_val)

    return {
        "items": norm_items,
        "subtotal": subtotal,
        "discount_type": d_type,
        "discount_val": d_val,
        "discount_amount": discount_amount,
        "tax_pct": t_pct,
        "tax_amount": tax_amount,
        "grand_total": grand_total,
        "dp_amount": dp_val,
        "balance_due": balance_due,
        "terbilang": terbilang_id(grand_total),
    }
