"""
Konstanta ShedapBrankas (Second Brain), validator URL aman (anti javascript:/data:),
normalizer tag, dan sanitasi nama berkas unggahan.
"""

import os
import re
import urllib.parse
from typing import List, Tuple, Union

VAULT_KINDS = ("note", "link", "file")
MAX_FILE_BYTES = 25 * 1024 * 1024
MAX_ITEMS_PER_USER = 500
MAX_TAGS_PER_ITEM = 8

_DANGEROUS_SCHEMES = ("javascript:", "data:", "vbscript:", "file:", "blob:")


def validate_http_url(raw_url: str) -> Tuple[str, str]:
    """Memvalidasi tautan web aman (hanya http/https) dan mengembalikan (clean_url, domain)."""
    raw = str(raw_url or "").strip()
    if not raw:
        raise ValueError("URL tautan tidak boleh kosong.")
    low = raw.lower()
    if any(low.startswith(bad) for bad in _DANGEROUS_SCHEMES):
        raise ValueError("Skema tautan tidak diizinkan demi keamanan.")

    if "://" not in raw:
        if ":" in raw.split("/", 1)[0]:
            scheme_part = raw.split(":", 1)[0].lower()
            if scheme_part not in ("http", "https"):
                raise ValueError("Skema tautan tidak diizinkan. Gunakan http:// atau https://.")
        raw = f"https://{raw}"

    parsed = urllib.parse.urlsplit(raw)
    if parsed.scheme.lower() not in ("http", "https"):
        raise ValueError("Tautan hanya mendukung protokol http:// atau https://.")
    host = (parsed.hostname or "").strip().lower()
    if not host or ("." not in host and host != "localhost") or any(c.isspace() for c in raw):
        raise ValueError("Format domain tautan tidak valid.")

    clean_url = urllib.parse.urlunsplit((
        parsed.scheme.lower(),
        parsed.netloc,
        parsed.path or "",
        parsed.query or "",
        parsed.fragment or "",
    ))
    return clean_url, host


def normalize_tags(raw_tags: Union[str, List[str], None]) -> List[str]:
    """Menormalisasi string atau daftar tag menjadi list lowercase unik (maks 8 tag)."""
    if raw_tags is None:
        return []
    tokens: List[str] = []
    if isinstance(raw_tags, list):
        for item in raw_tags:
            tokens.extend(re.split(r"[,;\s]+", str(item or "")))
    else:
        tokens = re.split(r"[,;\s]+", str(raw_tags))

    out: List[str] = []
    seen = set()
    for tok in tokens:
        clean = re.sub(r"[^a-z0-9_-]+", "", tok.lstrip("#").strip().lower())[:24]
        if clean and clean not in seen:
            seen.add(clean)
            out.append(clean)
            if len(out) >= MAX_TAGS_PER_ITEM:
                break
    return out


def sanitize_upload_filename(name: str) -> str:
    """Membersihkan nama file dari karakter path traversal sambil menjaga ekstensinya."""
    base = os.path.basename(str(name or "").replace("\\", "/").strip())
    stem, ext = os.path.splitext(base)
    clean_stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", stem).strip("._-") or "Dokumen_Brankas"
    clean_ext = re.sub(r"[^a-zA-Z0-9.]+", "", ext)[:16]
    return f"{clean_stem[:72]}{clean_ext}"


def format_bytes(size: int) -> str:
    """Memformat ukuran byte menjadi string B, KB, atau MB."""
    val = max(0, int(size or 0))
    if val < 1024:
        return f"{val} B"
    if val < 1024 * 1024:
        return f"{val / 1024:.1f} KB"
    return f"{val / (1024 * 1024):.2f} MB"
