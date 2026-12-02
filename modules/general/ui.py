"""
ShedapBot UI/UX Design System (v3.0 Production Edition)
Modern, High-End & Elegant Telegram Bot Interface Framework

Dibuat khusus untuk arsitektur Telegram Bot API (python-telegram-bot v21)
dengan parse_mode="HTML", typography tracking, card container blockquote,
chip badge monospace, dan pemisah estetis bergaya mobile native application.
"""

import time
import logging
import re
import html
from pathlib import Path
from typing import Tuple, Optional, List, Union
from telegram import InlineKeyboardMarkup, ReplyKeyboardMarkup, KeyboardButton, WebAppInfo
from telegram.error import BadRequest

logger = logging.getLogger(__name__)

# Waktu mulai bot untuk tracking uptime
BOT_START_TIME = time.time()

# ──────────────────────────────────────────────────────────────────────────────
# THEMATIC EMOJI COLOR CODING (VISUAL ANCHORS)
# ──────────────────────────────────────────────────────────────────────────────

# Kategori Fitur (Category Blocks)
EMOJI_MUSIC = "🟦"       # Studio Musik HQ
EMOJI_CONVERTER = "🟨"   # Multi File Converter
EMOJI_SYSTEM = "🟪"      # Utilitas / Sistem / Bantuan
EMOJI_DOWNLOADER = "🟧"  # Media Downloader
EMOJI_INFO = "🟩"        # Info / Berita

# Status Operasional (State Indicators)
STATUS_ONLINE = "🟢"     # Online / Normal / Berhasil
STATUS_PROCESSING = "🟠" # Memproses / Konversi / Loading
STATUS_ERROR = "🔴"      # Gagal / Error / Batas
STATUS_IDLE = "⚪"       # Idle / Standby



# ──────────────────────────────────────────────────────────────────────────────
# 1. SANITASI & FORMAT TEKS
# ──────────────────────────────────────────────────────────────────────────────

def clean_html(text: any) -> str:
    """
    Membersihkan karakter khusus HTML (&, <, >) agar 100% aman dari Telegram parse error.
    Wajib digunakan pada semua data dinamis dari pengguna atau API luar (nama, judul lagu, dll).
    """
    if text is None:
        return ""
    return html.escape(str(text), quote=False)


def clean_md(text: any) -> str:
    """
    Backward-compatible helper: Di v3.0 seluruh sistem beralih ke HTML.
    Fungsi ini dialihkan ke clean_html agar modul lama tidak memicu parse error akibat escape markdown.
    """
    return clean_html(text)


def format_tracked_header(title: str) -> str:
    """
    Menciptakan ilusi font 'luxury / modern tracked typography' dengan kapitalisasi
    dan jarak spasi horizontal proporsional antar huruf (letter-spacing simulation).
    Contoh: 'SHEDAP STUDIO' -> 'S H E D A P   S T U D I O'
    """
    if not title:
        return ""
    words = title.strip().upper().split()
    spaced_words = [" ".join(list(w)) for w in words]
    return "   ".join(spaced_words)


def clean_display_title(title: str) -> str:
    """
    Membersihkan judul lagu dari embel-embel YouTube seperti (Official Music Video), [HD], dll.,
    sehingga judul tampil bersih layaknya di katalog Apple Music / Spotify.
    """
    if not title:
        return ""

    def clean_paren(match):
        content = match.group(0)
        keywords = [
            "official", "video", "audio", "lyric", "lirik", "mv",
            "visualizer", "remaster", "hq", "hd", "4k", "live", "prod", "clip"
        ]
        if any(k in content.lower() for k in keywords):
            return ""
        return content

    cleaned = re.sub(r"[\(\[][^\(\)\[\]]*[\)\]]", clean_paren, title)
    cleaned = re.sub(r"\s*\|\s*.*$", "", cleaned)
    cleaned = re.sub(
        r"\s*(?:-\s*)?(?:official\s*(?:music\s*)?video|official\s*audio|music\s*video|lyric\s*video)$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned if cleaned else title


def short_button_title(title: str, max_len: int = 20) -> str:
    """
    Memotong judul secara proporsional agar muat sempurna di dalam tombol inline keyboard
    tanpa terpotong jelek oleh batasan lebar tombol Telegram.
    """
    cleaned = clean_display_title(title)
    if " - " in cleaned:
        t = cleaned.split(" - ", 1)[1].strip()
    else:
        t = cleaned
    if len(t) > max_len:
        t = t[:max_len - 1].rstrip() + "…"
    return t


# ──────────────────────────────────────────────────────────────────────────────
# 2. KOMPONEN VISUAL (TYPOGRAPHY, BADGES & CARDS)
# ──────────────────────────────────────────────────────────────────────────────

def badge(text: str) -> str:
    """Menghasilkan elemen 'chip / pill badge' monospace yang rapi dan elegan."""
    return f"<code> {clean_html(text).upper()} </code>"


def divider(style: str = "thin") -> str:
    """
    Pemisah estetis bernafas (clean look).
    Menggantikan garis tebal kuno dengan garis tipis unicode halus atau aksen minimalis.
    """
    if style == "accent":
        return "───  ✦  ───"
    elif style == "dots":
        return "·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·"
    elif style == "space":
        return ""
    # Style 'thin': Garis light box horizontal yang tipis dan modern
    return "────────────────────────────"


def app_header(title: str, subtitle: str = "", breadcrumb: str = "", badge_text: str = "") -> str:
    """
    Header modern bertema High-End Native Mobile App.
    Menggunakan typography tracking bold, breadcrumbs navigasi, dan subtitle beraksen italic.
    """
    lines = []
    if breadcrumb:
        lines.append(f"<code>{clean_html(breadcrumb)}</code>")

    tracked_title = format_tracked_header(title)
    if badge_text:
        lines.append(f"<b>{tracked_title}</b>  {badge(badge_text)}")
    else:
        lines.append(f"<b>{tracked_title}</b>")

    if subtitle:
        lines.append(f"<i>{clean_html(subtitle)}</i>")

    return "\n".join(lines)


def header_card(title: str, subtitle: str = "") -> str:
    """Alias untuk header aplikasi bergaya modern."""
    return app_header(title=title, subtitle=subtitle)


def card_box(content: str, expandable: bool = False) -> str:
    """
    Container blockquote untuk membuat 'Card / Floating Container'.
    Di Telegram, tag <blockquote> menghasilkan aksen bar vertikal di sisi kiri
    yang memberikan kontras visual bersih dan memisahkan konten penting dari teks biasa.
    """
    tag = "blockquote expandable" if expandable else "blockquote"
    return f"<{tag}>\n{content.strip()}\n</{tag}>"


def quote_card(content: str, expandable: bool = False) -> str:
    """Alias semantik untuk card_box / blockquote container Telegram."""
    return card_box(content, expandable=expandable)


def colored_bullet(category: str = "system") -> str:
    """Mengembalikan emoji blok warna sesuai penanda kategori atau status."""
    mapping = {
        "music": EMOJI_MUSIC,
        "converter": EMOJI_CONVERTER,
        "system": EMOJI_SYSTEM,
        "downloader": EMOJI_DOWNLOADER,
        "info": EMOJI_INFO,
        "online": STATUS_ONLINE,
        "processing": STATUS_PROCESSING,
        "error": STATUS_ERROR,
        "idle": STATUS_IDLE,
    }
    return mapping.get(str(category).lower(), "🔹")


def colored_metric_row(label: str, value: str, sub: str = "", category: str = "system") -> str:
    """
    Baris data spesifikasi/metrik dengan bullet point emoji warna tematik.
    Contoh: 🟦  Kualitas : 320 KBPS · HQ Master
    """
    icon = colored_bullet(category)
    res = f"{icon}  <b>{clean_html(label)}:</b> <code>{clean_html(value)}</code>"
    if sub:
        res += f"  ·  <i>{clean_html(sub)}</i>"
    return res


def alert_box(message: str, level: str = "info", title: str = "") -> str:
    """
    Menampilkan pesan pemberitahuan mirip Toast Notification atau Banner Card.
    Level: 'info', 'success', 'warning', 'error'.
    """
    icons = {
        "info": "💡",
        "success": "✅",
        "warning": "⚠️",
        "error": "❌",
    }
    icon = icons.get(level, "💡")
    header_part = f"<b>{icon}  {clean_html(title)}</b>\n" if title else f"<b>{icon}</b>  "
    return f"<blockquote>{header_part}{message.strip()}</blockquote>"


def section_title(title: str, icon: str = "◈", badge_text: str = "") -> str:
    """Judul bagian/seksi modular yang tegas namun elegan."""
    badge_part = f"  {badge(badge_text)}" if badge_text else ""
    return f"{icon}  <b>{clean_html(title).upper()}</b>{badge_part}"


def metric_row(label: str, value: str, sub: str = "", icon: str = "•") -> str:
    """
    Baris data spesifikasi/metrik dengan status badge monospace yang presisi.
    Contoh: •  Kualitas : <code>320 KBPS</code> · <i>HQ Master</i>
    """
    res = f"{icon}  <b>{clean_html(label)}</b> : <code>{clean_html(value)}</code>"
    if sub:
        res += f"  ·  <i>{clean_html(sub)}</i>"
    return res


def status_card(title: str, value: str, sub: str = "") -> str:
    """Kompatibilitas fungsi status card versi sebelumnya dengan format HTML modern."""
    return metric_row(label=title, value=value, sub=sub)


def card_container(title: str, rows: List[str], subtitle: str = "") -> str:
    """Container informasi modular bergaya card section aplikasi."""
    lines = [section_title(title)]
    if subtitle:
        lines.append(f"<i>{clean_html(subtitle)}</i>")
    for r in rows:
        lines.append(f"•  {r}")
    return "\n".join(lines)


def list_tile(
    index: int,
    title: str,
    subtitle: str = "",
    extra: str = "",
    badge_text: str = ""
) -> str:
    """
    Format item list bergaya tracklist modern Spotify & Apple Music.
    Menghasilkan tampilan bersih bernomor urut (01, 02) dengan hierarki teks yang mudah dipindai.
    """
    idx_str = f"{index:02d}" if 1 <= index <= 99 else f"{index}"
    badge_part = f"  {badge(badge_text)}" if badge_text else ""
    res = f"<b>{idx_str}.</b>  <b>{clean_html(title)}</b>{badge_part}"

    details = []
    if subtitle:
        details.append(f"<i>{clean_html(subtitle)}</i>")
    if extra:
        details.append(f"<code>{clean_html(extra)}</code>")

    if details:
        res += f"\n     └ {' · '.join(details)}"
    return res


def cta_prompt(text: str = "Pilih opsi di bawah untuk melanjutkan:") -> str:
    """Call to Action modern dan ramah untuk mengarahkan pengguna mengetuk tombol aksi."""
    return f"👇 <i>{clean_html(text)}</i>"


def progress_bar(percent: float, length: int = 10) -> str:
    """Membuat visual progress bar geometris modern dengan chip persentase."""
    percent = max(0.0, min(100.0, float(percent)))
    filled = int(round(length * percent / 100))
    bar = "▰" * filled + "▱" * (length - filled)
    return f"<code>[{bar}] {percent:.1f}%</code>"


def format_bytes(size_bytes: int) -> str:
    """Format ukuran bytes ke KB, MB, atau GB dengan rapi."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.2f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.2f} GB"


# ──────────────────────────────────────────────────────────────────────────────
# 3. SISTEM TELEMETRI & DIAGNOSTIK
# ──────────────────────────────────────────────────────────────────────────────

def get_ram_info() -> Tuple[float, float, float]:
    """Membaca RAM sistem dari /proc/meminfo (Termux & Linux/Debian). Mengembalikan (total_gb, used_gb, percent)."""
    try:
        with open("/proc/meminfo", "r") as f:
            lines = f.readlines()
        mem = {}
        for l in lines:
            parts = l.split(":")
            if len(parts) == 2:
                mem[parts[0].strip()] = parts[1].strip()
        total_kb = int(mem.get("MemTotal", "0").split()[0])
        avail_kb = int(mem.get("MemAvailable", mem.get("MemFree", "0")).split()[0])
        used_kb = total_kb - avail_kb
        percent = (used_kb / total_kb * 100) if total_kb > 0 else 0
        return total_kb / (1024**2), used_kb / (1024**2), percent
    except Exception:
        return 0.0, 0.0, 0.0


def get_uptime() -> str:
    """Menghitung waktu aktif bot sejak dijalankan dengan format ringkas."""
    diff = int(time.time() - BOT_START_TIME)
    days = diff // 86400
    hours = (diff % 86400) // 3600
    minutes = (diff % 3600) // 60
    seconds = diff % 60
    parts = []
    if days > 0:
        parts.append(f"{days}h")
    if hours > 0:
        parts.append(f"{hours}j")
    if minutes > 0:
        parts.append(f"{minutes}m")
    parts.append(f"{seconds}d")
    return " ".join(parts)


def get_main_keyboard() -> ReplyKeyboardMarkup:
    """
    Menghasilkan bilah navigasi persisten di bagian bawah keyboard Telegram.
    Tombol utama meluncurkan Telegram Web App (Shedap OS) secara langsung.
    """
    from config import WEBAPP_URL

    keyboard = [
        [KeyboardButton(text="🚀 BUKA SHEDAP OS", web_app=WebAppInfo(url=WEBAPP_URL))],
        [
            KeyboardButton(text="🎵 BUKA SHEDAP MUSIC", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=music")),
            KeyboardButton(text="🔄 BUKA SHEDAP CONVERT", web_app=WebAppInfo(url=f"{WEBAPP_URL}?app=converter")),
        ],
        ["📂 Koleksi Unduhan", "🛠️ Status Server", "📖 Panduan Bot"],
    ]
    return ReplyKeyboardMarkup(keyboard, resize_keyboard=True, is_persistent=True)


# ──────────────────────────────────────────────────────────────────────────────
# 4. DISPATCHER & SAFE MESSAGE SENDER
# ──────────────────────────────────────────────────────────────────────────────

async def safe_edit_message(
    query,
    text: str,
    reply_markup: Optional[InlineKeyboardMarkup] = None,
    parse_mode: str = "HTML",
    toast: Optional[str] = None,
    show_alert: bool = False
):
    """
    Mengedit pesan inline callback secara mulus dan memberikan haptic feedback / toast.
    - Menjawab callback query seketika agar tombol terasa responsif & tidak ada loading spinner macet.
    - Mengabaikan error 'Message is not modified' jika pengguna mengetuk tombol yang sama berulang kali.
    - Mendukung edit caption jika pesan sebelumnya berupa media (foto/audio).
    - Fallback otomatis mengirim pesan baru jika pesan sebelumnya tidak dapat diedit.
    - Default parse_mode beralih ke 'HTML' untuk mendukung tag <b>, <i>, <code>, <blockquote>, dll.
    """
    try:
        if toast:
            await query.answer(text=toast, show_alert=show_alert)
        else:
            await query.answer()
    except Exception:
        pass

    try:
        if query.message:
            if query.message.text:
                await query.message.edit_text(text, reply_markup=reply_markup, parse_mode=parse_mode)
            elif query.message.caption:
                if len(text) <= 1000:
                    await query.message.edit_caption(caption=text, reply_markup=reply_markup, parse_mode=parse_mode)
                else:
                    await query.message.reply_text(text, reply_markup=reply_markup, parse_mode=parse_mode)
            else:
                await query.message.edit_text(text, reply_markup=reply_markup, parse_mode=parse_mode)
    except BadRequest as e:
        err_str = str(e).lower()
        if "message is not modified" in err_str:
            return
        # Jika terjadi masalah parse HTML pada edit, fallback coba tanpa parse_mode atau kirim pesan baru
        try:
            await query.message.reply_text(text, reply_markup=reply_markup, parse_mode=parse_mode)
        except Exception:
            try:
                # Strip tag jika entity parse gagal total
                plain_text = re.sub(r"<[^>]+>", "", text)
                await query.message.reply_text(plain_text, reply_markup=reply_markup)
            except Exception as ex:
                logger.warning(f"Fallback reply_text gagal di safe_edit_message: {ex}")
    except Exception as e:
        try:
            await query.message.reply_text(text, reply_markup=reply_markup, parse_mode=parse_mode)
        except Exception as ex:
            logger.warning(f"Gagal mengedit atau mengirim pesan di safe_edit_message: {ex}")


async def safe_edit_or_send_banner(
    query,
    banner_path: Union[str, Path],
    caption: str,
    reply_markup: Optional[InlineKeyboardMarkup] = None,
    parse_mode: str = "HTML",
    toast: Optional[str] = None,
    show_alert: bool = False
):
    """
    Mengedit pesan dengan gambar banner berwarna & caption HTML modern.
    - Jika pesan callback sudah berupa foto, melakukan update in-place dengan edit_media (InputMediaPhoto).
    - Jika pesan sebelumnya adalah teks biasa atau edit_media gagal, hapus teks lama & kirim foto banner baru.
    - Menghindari flicker dan menjaga estetika visual bot tetap konsisten.
    """
    try:
        if toast:
            await query.answer(text=toast, show_alert=show_alert)
        else:
            await query.answer()
    except Exception:
        pass

    path = Path(banner_path)
    if not path.exists():
        return await safe_edit_message(query, caption, reply_markup=reply_markup, parse_mode=parse_mode)

    try:
        if query.message:
            # 1. Jika pesan saat ini adalah foto, lakukan edit_media in-place
            if query.message.photo:
                try:
                    with open(path, "rb") as pf:
                        from telegram import InputMediaPhoto
                        media = InputMediaPhoto(media=pf, caption=caption, parse_mode=parse_mode)
                        await query.message.edit_media(media=media, reply_markup=reply_markup)
                        return
                except BadRequest as ex:
                    err_msg = str(ex).lower()
                    if "message is not modified" in err_msg:
                        return
                    # Fallback ke edit caption jika media identik
                    try:
                        await query.message.edit_caption(caption=caption, reply_markup=reply_markup, parse_mode=parse_mode)
                        return
                    except Exception:
                        pass

            # 2. Jika pesan sebelumnya teks biasa atau edit_media tidak didukung
            try:
                await query.message.delete()
            except Exception:
                pass

            with open(path, "rb") as pf:
                await query.message.reply_photo(
                    photo=pf,
                    caption=caption,
                    reply_markup=reply_markup,
                    parse_mode=parse_mode
                )
    except Exception as e:
        logger.warning(f"Fallback safe_edit_or_send_banner: {e}")
        await safe_edit_message(query, caption, reply_markup=reply_markup, parse_mode=parse_mode)

