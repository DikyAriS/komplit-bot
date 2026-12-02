"""
Konstanta desain, tipe QR, dan smart payload parser untuk ShedapQR.
"""

import re
from typing import Dict
from urllib.parse import parse_qs, unquote, urlparse

QR_TYPES = [
    {"id": "url", "label": "Tautan", "desc": "Website, link portofolio, atau toko online"},
    {"id": "wifi", "label": "Wi-Fi", "desc": "Bagikan akses Wi-Fi tanpa perlu ketik sandi"},
    {"id": "whatsapp", "label": "WhatsApp", "desc": "Langsung buka chat WhatsApp dengan pesan siap kirim"},
    {"id": "vcard", "label": "Kontak", "desc": "Kartu nama digital vCard (Nama, HP, Email)"},
    {"id": "text", "label": "Teks", "desc": "Catatan bebas, kode promo, atau pesan singkat"},
    {"id": "email", "label": "Email", "desc": "Buka email baru lengkap dengan subjek dan isi"},
    {"id": "phone", "label": "Telepon", "desc": "Nomor panggilan cepat sekali pindai"},
    {"id": "location", "label": "Lokasi", "desc": "Titik koordinat peta atau Google Maps"},
]

TYPE_LABELS: Dict[str, str] = {
    "url": "Tautan Web",
    "wifi": "Jaringan Wi-Fi",
    "whatsapp": "Chat WhatsApp",
    "vcard": "Kartu Kontak",
    "email": "Alamat Email",
    "phone": "Nomor Telepon",
    "location": "Titik Lokasi",
    "qris": "QRIS Pembayaran",
    "text": "Teks Bebas",
}

STYLE_PRESETS = [
    {
        "id": "obsidian",
        "name": "Obsidian Classic",
        "fg": "#0F172A",
        "bg": "#FFFFFF",
        "dot": "rounded",
        "eye": "rounded",
    },
    {
        "id": "royal",
        "name": "Royal Navy",
        "fg": "#1E3A8A",
        "bg": "#FFFFFF",
        "dot": "rounded",
        "eye": "rounded",
    },
    {
        "id": "emerald",
        "name": "Emerald Trust",
        "fg": "#047857",
        "bg": "#FFFFFF",
        "dot": "classy",
        "eye": "rounded",
    },
    {
        "id": "crimson",
        "name": "Crimson Brand",
        "fg": "#BE123C",
        "bg": "#FFFFFF",
        "dot": "dots",
        "eye": "circle",
    },
    {
        "id": "indigo",
        "name": "Indigo Studio",
        "fg": "#4338CA",
        "bg": "#F8FAFC",
        "dot": "classy",
        "eye": "circle",
    },
    {
        "id": "gold",
        "name": "Midnight Gold",
        "fg": "#FACC15",
        "bg": "#0F172A",
        "dot": "rounded",
        "eye": "rounded",
    },
]

DOT_STYLES = [
    {"id": "square", "label": "Klasik"},
    {"id": "rounded", "label": "Halus"},
    {"id": "dots", "label": "Titik"},
    {"id": "classy", "label": "Kapsul"},
]

EYE_STYLES = [
    {"id": "square", "label": "Kotak"},
    {"id": "rounded", "label": "Membulat"},
    {"id": "circle", "label": "Bulat"},
]

FRAME_STYLES = [
    {"id": "none", "label": "Tanpa Bingkai"},
    {"id": "card", "label": "Kartu Bersih"},
    {"id": "pill_bottom", "label": "Label Bawah"},
    {"id": "badge_top", "label": "Banner Atas"},
]

ECC_LEVELS = [
    {"id": "L", "label": "L (7%)", "desc": "Kepadatan minimal"},
    {"id": "M", "label": "M (15%)", "desc": "Standar seimbang"},
    {"id": "Q", "label": "Q (25%)", "desc": "Tahan gores sedang"},
    {"id": "H", "label": "H (30%)", "desc": "Wajib jika pakai logo"},
]


def _unescape_wifi_val(val: str) -> str:
    return (
        val.replace("\\\\", "\\")
        .replace("\\;", ";")
        .replace("\\:", ":")
        .replace("\\,", ",")
        .replace('\\"', '"')
    )


def _split_wifi_fields(raw: str) -> Dict[str, str]:
    body = raw[5:]
    fields: Dict[str, str] = {}
    token = []
    escaped = False
    for ch in body:
        if escaped:
            token.append("\\" + ch)
            escaped = False
            continue
        if ch == "\\":
            escaped = True
            continue
        if ch == ";":
            part = "".join(token)
            token = []
            if ":" in part:
                k, v = part.split(":", 1)
                fields[k.upper()] = _unescape_wifi_val(v)
        else:
            token.append(ch)
    if token:
        part = "".join(token)
        if ":" in part:
            k, v = part.split(":", 1)
            fields[k.upper()] = _unescape_wifi_val(v)
    return fields


def _parse_qris_tlv(raw: str) -> Dict[str, str]:
    """Mencoba membaca nama merchant (tag 59) dan kota (tag 60) dari string EMVCo QRIS."""
    idx = 0
    tags: Dict[str, str] = {}
    n = len(raw)
    while idx + 4 <= n:
        tag = raw[idx : idx + 2]
        len_str = raw[idx + 2 : idx + 4]
        if not len_str.isdigit():
            break
        length = int(len_str)
        val_start = idx + 4
        val_end = val_start + length
        if val_end > n:
            break
        tags[tag] = raw[val_start:val_end]
        idx = val_end
    return tags


def parse_qr_payload(raw_text: str) -> Dict:
    """Mendeteksi tipe konten QR secara otomatis dan mengekstrak field terstruktur."""
    raw = (raw_text or "").strip()
    if not raw:
        return {
            "type": "text",
            "type_label": TYPE_LABELS["text"],
            "raw": "",
            "fields": {},
            "suggested_title": "QR Kosong",
        }

    upper = raw.upper()
    lower = raw.lower()

    # 1. Wi-Fi (WIFI:T:WPA;S:Nama;P:Sandi;H:false;;)
    if upper.startswith("WIFI:"):
        wf = _split_wifi_fields(raw)
        ssid = wf.get("S", "")
        password = wf.get("P", "")
        security = wf.get("T", "WPA") or "nopass"
        hidden = wf.get("H", "").lower() == "true"
        return {
            "type": "wifi",
            "type_label": TYPE_LABELS["wifi"],
            "raw": raw,
            "fields": {
                "ssid": ssid,
                "password": password,
                "security": security,
                "hidden": hidden,
            },
            "suggested_title": f"Wi-Fi {ssid}" if ssid else "Wi-Fi",
        }

    # 2. vCard
    if "BEGIN:VCARD" in upper:
        fields: Dict[str, str] = {}
        for line in raw.splitlines():
            line_s = line.strip()
            if ":" not in line_s:
                continue
            key_part, val = line_s.split(":", 1)
            key = key_part.split(";")[0].upper()
            val = val.strip()
            if key == "FN" and not fields.get("name"):
                fields["name"] = val
            elif key == "N" and not fields.get("name"):
                parts = [p for p in val.split(";") if p.strip()]
                if parts:
                    fields["name"] = " ".join(reversed(parts[:2])) if len(parts) >= 2 else parts[0]
            elif key == "TEL" and not fields.get("phone"):
                fields["phone"] = val
            elif key == "EMAIL" and not fields.get("email"):
                fields["email"] = val
            elif key == "ORG" and not fields.get("org"):
                fields["org"] = val.replace(";", " ").strip()
            elif key == "TITLE" and not fields.get("job_title"):
                fields["job_title"] = val
            elif key == "URL" and not fields.get("url"):
                fields["url"] = val
        name = fields.get("name") or fields.get("org") or "Kontak"
        return {
            "type": "vcard",
            "type_label": TYPE_LABELS["vcard"],
            "raw": raw,
            "fields": fields,
            "suggested_title": f"Kontak {name}",
        }

    # 3. QRIS EMVCo Indonesia
    if raw.startswith("000201") and ("QRIS" in upper or "5802ID" in upper):
        tags = _parse_qris_tlv(raw)
        merchant = tags.get("59", "").strip()
        city = tags.get("60", "").strip()
        return {
            "type": "qris",
            "type_label": TYPE_LABELS["qris"],
            "raw": raw,
            "fields": {
                "merchant": merchant,
                "city": city,
            },
            "suggested_title": f"QRIS {merchant}" if merchant else "QRIS Pembayaran",
        }

    # 4. WhatsApp link
    if (
        lower.startswith("https://wa.me/")
        or lower.startswith("http://wa.me/")
        or "api.whatsapp.com/send" in lower
        or lower.startswith("whatsapp://")
    ):
        parsed = urlparse(raw)
        qs = parse_qs(parsed.query)
        phone = ""
        if "wa.me" in parsed.netloc.lower():
            phone = parsed.path.strip("/").split("/")[0]
        elif qs.get("phone"):
            phone = qs["phone"][0]
        message = unquote(qs["text"][0]) if qs.get("text") else ""
        return {
            "type": "whatsapp",
            "type_label": TYPE_LABELS["whatsapp"],
            "raw": raw,
            "fields": {"phone": phone, "message": message},
            "suggested_title": f"WhatsApp +{phone}" if phone else "Chat WhatsApp",
        }

    # 5. Location (geo:lat,lng or Google Maps)
    if lower.startswith("geo:"):
        coord_part = raw[4:].split("?", 1)[0]
        parts = coord_part.split(",")
        lat = parts[0].strip() if len(parts) >= 1 else ""
        lng = parts[1].strip() if len(parts) >= 2 else ""
        return {
            "type": "location",
            "type_label": TYPE_LABELS["location"],
            "raw": raw,
            "fields": {"lat": lat, "lng": lng},
            "suggested_title": f"Lokasi {lat}, {lng}" if lat and lng else "Titik Lokasi",
        }

    if (
        "maps.google." in lower
        or "google.com/maps" in lower
        or "maps.app.goo.gl" in lower
    ):
        parsed = urlparse(raw)
        qs = parse_qs(parsed.query)
        q_val = qs.get("q", [""])[0] or qs.get("query", [""])[0]
        lat, lng = "", ""
        m = re.search(r"(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)", q_val or raw)
        if m:
            lat, lng = m.group(1), m.group(2)
        return {
            "type": "location",
            "type_label": TYPE_LABELS["location"],
            "raw": raw,
            "fields": {"lat": lat, "lng": lng, "url": raw},
            "suggested_title": f"Lokasi {lat}, {lng}" if lat and lng else "Google Maps",
        }

    # 6. Email (mailto: or MATMSG: or plain email)
    if lower.startswith("mailto:"):
        parsed = urlparse(raw)
        qs = parse_qs(parsed.query)
        email_addr = parsed.path.strip()
        subject = unquote(qs.get("subject", [""])[0])
        body = unquote(qs.get("body", [""])[0])
        return {
            "type": "email",
            "type_label": TYPE_LABELS["email"],
            "raw": raw,
            "fields": {"email": email_addr, "subject": subject, "body": body},
            "suggested_title": f"Email {email_addr}" if email_addr else "Email",
        }

    if re.match(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$", raw):
        return {
            "type": "email",
            "type_label": TYPE_LABELS["email"],
            "raw": raw,
            "fields": {"email": raw, "subject": "", "body": ""},
            "suggested_title": f"Email {raw}",
        }

    # 7. Phone (tel: or plain phone number)
    if lower.startswith("tel:"):
        phone_val = raw[4:].strip()
        return {
            "type": "phone",
            "type_label": TYPE_LABELS["phone"],
            "raw": raw,
            "fields": {"phone": phone_val},
            "suggested_title": f"Telepon {phone_val}",
        }

    if re.match(r"^\+?[0-9][0-9\s\-]{6,18}$", raw):
        return {
            "type": "phone",
            "type_label": TYPE_LABELS["phone"],
            "raw": raw,
            "fields": {"phone": raw},
            "suggested_title": f"Telepon {raw}",
        }

    # 8. URL
    if re.match(r"^https?://", lower) or re.match(
        r"^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$", lower
    ):
        normalized_url = raw if re.match(r"^https?://", lower) else f"https://{raw}"
        parsed = urlparse(normalized_url)
        host = (parsed.netloc or "").replace("www.", "")
        return {
            "type": "url",
            "type_label": TYPE_LABELS["url"],
            "raw": raw,
            "fields": {"url": normalized_url, "host": host},
            "suggested_title": host or "Tautan Web",
        }

    # 9. Fallback: Text
    snippet = raw.replace("\n", " ").strip()
    if len(snippet) > 36:
        snippet = snippet[:33] + "..."
    return {
        "type": "text",
        "type_label": TYPE_LABELS["text"],
        "raw": raw,
        "fields": {"text": raw},
        "suggested_title": snippet or "Teks QR",
    }
