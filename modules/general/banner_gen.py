"""
ShedapBot Dynamic Color Banner Generator (v3.0 Production Edition)
Modul visual generator berbasis Pillow untuk menciptakan banner grafis modern,
estetik, bergradasi warna, dan sarat kedalaman visual (depth) untuk menu Telegram Bot.
"""

import os
import logging
from pathlib import Path
from typing import Optional, List, Tuple
from PIL import Image, ImageDraw, ImageFont, ImageFilter

from config import BASE_DIR

logger = logging.getLogger(__name__)

# Direktori cache penyimpanan banner
BANNER_CACHE_DIR = BASE_DIR / "cache" / "banners"
BANNER_CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Dimensi standar banner (1000 x 420 px, rasio ideal ~2.38:1 untuk Telegram Photo Caption)
BANNER_WIDTH = 1000
BANNER_HEIGHT = 420

# ──────────────────────────────────────────────────────────────────────────────
# 1. THEME PRESETS & PALET WARNA GRADIENT
# ──────────────────────────────────────────────────────────────────────────────

THEME_PRESETS = {
    "main": {
        "title": "SHEDAP BOT",
        "subtitle": "High Fidelity Audio & Universal Multi-Utility Suite",
        "badge": "✦ SHEDAP ECOSYSTEM v3.0",
        "tags": ["320 KBPS CBR", "30+ FORMATS", "AUTO-SYNC LRC", "HIGH SPEED"],
        # 4x4 mesh gradient palette (Midnight Slate -> Deep Royal Indigo -> Electric Violet -> Fuchsia)
        "mesh_colors": [
            (11, 15, 25), (30, 27, 75), (88, 28, 135), (109, 40, 217),
            (11, 15, 25), (49, 46, 129), (124, 58, 237), (147, 51, 234),
            (30, 27, 75), (67, 56, 202), (139, 92, 246), (168, 85, 247),
            (67, 56, 202), (99, 102, 241), (168, 85, 247), (217, 70, 239),
        ],
        "glow_1": {"box": (680, -60, 1050, 320), "color": (168, 85, 247, 75)},
        "glow_2": {"box": (-40, 180, 360, 520), "color": (56, 189, 248, 55)},
        "glow_3": {"box": (500, 200, 950, 480), "color": (124, 58, 237, 60)},
    },
    "music": {
        "title": "STUDIO PEMUTAR MUSIK",
        "subtitle": "High-Fidelity 320kbps Audio & Auto-Sync Lyrics Engine",
        "badge": "🎵 AUDIO MASTER STUDIO",
        "tags": ["320 KBPS CBR", "SYNCED .LRC", "HD ARTWORK", "LRCLIB ENGINE"],
        # Deep Night Indigo -> Cyber Magenta -> Electric Violet -> Neon Cyan
        "mesh_colors": [
            (10, 14, 26), (30, 27, 75), (88, 28, 135), (147, 51, 234),
            (15, 23, 42), (59, 7, 100), (124, 58, 237), (192, 38, 211),
            (30, 27, 75), (91, 33, 182), (147, 51, 234), (6, 182, 212),
            (88, 28, 135), (126, 34, 206), (2, 132, 199), (34, 211, 238),
        ],
        "glow_1": {"box": (640, -50, 1020, 310), "color": (232, 121, 249, 75)},
        "glow_2": {"box": (-50, 150, 380, 500), "color": (34, 211, 238, 65)},
        "glow_3": {"box": (520, 180, 920, 460), "color": (147, 51, 234, 60)},
    },
    "converter": {
        "title": "MULTI FILE CONVERTER",
        "subtitle": "Transcode Documents, Spreadsheets, Images, Audio & Video",
        "badge": "🔄 UNIVERSAL CONVERTER",
        "tags": ["DOCUMENTS", "SPREADSHEETS", "IMAGES", "AUDIO", "VIDEO"],
        # Dark Obsidian -> Deep Pine -> Emerald Green -> Vivid Mint
        "mesh_colors": [
            (6, 21, 17), (6, 78, 59), (4, 120, 87), (5, 150, 105),
            (6, 21, 17), (4, 120, 87), (5, 150, 105), (16, 185, 129),
            (6, 78, 59), (5, 150, 105), (16, 185, 129), (52, 211, 153),
            (4, 120, 87), (16, 185, 129), (52, 211, 153), (45, 212, 191),
        ],
        "glow_1": {"box": (660, -60, 1040, 300), "color": (52, 211, 153, 70)},
        "glow_2": {"box": (-40, 160, 360, 500), "color": (45, 212, 191, 60)},
        "glow_3": {"box": (480, 190, 900, 460), "color": (16, 185, 129, 55)},
    },
    "downloader": {
        "title": "MEDIA DOWNLOADER",
        "subtitle": "Official YouTube Audio 320k & High-Definition Media",
        "badge": "⚡ HIGH SPEED DOWNLOADER",
        "tags": ["AUDIO 320K", "HD VIDEO", "YT SHORTS", "ZERO WATERMARK"],
        # Midnight Abyss -> Crimson Maroon -> Electric Rose -> Sunset Orange
        "mesh_colors": [
            (18, 9, 26), (136, 19, 55), (190, 18, 60), (225, 29, 72),
            (18, 9, 26), (159, 18, 57), (225, 29, 72), (244, 63, 94),
            (136, 19, 55), (190, 18, 60), (244, 63, 94), (249, 115, 22),
            (159, 18, 57), (225, 29, 72), (249, 115, 22), (251, 146, 60),
        ],
        "glow_1": {"box": (670, -60, 1030, 310), "color": (251, 146, 60, 75)},
        "glow_2": {"box": (-40, 170, 360, 500), "color": (244, 63, 94, 65)},
        "glow_3": {"box": (490, 190, 910, 460), "color": (225, 29, 72, 60)},
    },
    "tools": {
        "title": "SYSTEM MONITOR",
        "subtitle": "Real-time Telemetry, Resource Metrics & Infrastructure Health",
        "badge": "⚡ TELEMETRY MONITOR",
        "tags": ["OPTIMAL STATUS", "LIVE UPTIME", "RAM & DISK", "HIGH PERF"],
        # Space Black -> Deep Cobalt -> Vivid Azure -> Electric Cyan
        "mesh_colors": [
            (3, 7, 18), (30, 58, 138), (29, 78, 216), (2, 132, 199),
            (3, 7, 18), (30, 64, 175), (2, 132, 199), (14, 165, 233),
            (30, 58, 138), (2, 132, 199), (14, 165, 233), (56, 189, 248),
            (29, 78, 216), (14, 165, 233), (56, 189, 248), (125, 211, 252),
        ],
        "glow_1": {"box": (660, -60, 1030, 310), "color": (96, 165, 250, 70)},
        "glow_2": {"box": (-40, 170, 360, 500), "color": (56, 189, 248, 60)},
        "glow_3": {"box": (500, 190, 920, 460), "color": (14, 165, 233, 55)},
    },
}


# ──────────────────────────────────────────────────────────────────────────────
# 2. SISTEM FONT LOADER (CROSS-PLATFORM DEBIAN / LINUX / TERMUX)
# ──────────────────────────────────────────────────────────────────────────────

def _get_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    """
    Memuat font TrueType dengan pencarian multi-jalur kompatibel Linux Debian,
    Ubuntu, Android Termux, dan fallback aman ke default Pillow.
    """
    candidates = []
    if bold:
        candidates = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
            "/system/fonts/Roboto-Bold.ttf",
            "/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
            os.path.expanduser("~/.termux/font.ttf"),
        ]
    else:
        candidates = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
            "/system/fonts/Roboto-Regular.ttf",
            "/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans.ttf",
            os.path.expanduser("~/.termux/font.ttf"),
        ]

    for p in candidates:
        if p and os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue

    # Fallback default pillow font
    try:
        return ImageFont.load_default(size=size)
    except Exception:
        return ImageFont.load_default()


# ──────────────────────────────────────────────────────────────────────────────
# 3. ELEMEN DEKORATIF GRAFIS (DEPTH & MODERN ACCENTS)
# ──────────────────────────────────────────────────────────────────────────────

def _draw_theme_decorations(draw: ImageDraw.Draw, theme_type: str, w: int, h: int):
    """Menggambar elemen visual tematik modern di sisi kanan kartu banner."""
    if theme_type == "main":
        # Lingkaran konsentris halus
        for i, rad in enumerate([190, 145, 100, 55]):
            alpha = 25 + i * 15
            draw.arc(
                (w - 290, 60, w - 290 + rad * 2, 60 + rad * 2),
                start=130,
                end=320,
                fill=(255, 255, 255, alpha),
                width=2,
            )
        # Visualizer bar equalizer
        eq = [25, 45, 80, 120, 95, 60, 130, 100, 70, 40, 85, 50]
        for idx, eh in enumerate(eq):
            bx = w - 260 + idx * 16
            draw.rounded_rectangle(
                (bx, 240 - eh // 2, bx + 7, 240 + eh // 2),
                radius=3,
                fill=(255, 255, 255, 60 + idx * 10),
            )

    elif theme_type == "music":
        # Dynamic soundwave equalizer
        eq = [30, 65, 115, 160, 135, 85, 175, 140, 95, 55, 125, 80, 45]
        for idx, eh in enumerate(eq):
            bx = w - 275 + idx * 16
            draw.rounded_rectangle(
                (bx, 215 - eh // 2, bx + 8, 215 + eh // 2),
                radius=4,
                fill=(34, 211, 238, 120 + idx * 8),
            )
        draw.arc(
            (w - 280, 40, w - 40, 280),
            start=180,
            end=360,
            fill=(232, 121, 249, 140),
            width=3,
        )

    elif theme_type == "converter":
        # Dual orbital rings & transfer nodes
        draw.ellipse((w - 240, 90, w - 80, 250), outline=(52, 211, 153, 140), width=3)
        draw.ellipse((w - 270, 60, w - 50, 280), outline=(45, 212, 191, 70), width=2)
        cx, cy = w - 160, 170
        draw.line([(cx - 30, cy - 15), (cx + 10, cy - 15)], fill=(255, 255, 255, 200), width=3)
        draw.line([(cx, cy - 25), (cx + 10, cy - 15), (cx, cy - 5)], fill=(255, 255, 255, 200), width=3)
        draw.line([(cx + 30, cy + 15), (cx - 10, cy + 15)], fill=(52, 211, 153, 220), width=3)
        draw.line([(cx, cy + 5), (cx - 10, cy + 15), (cx, cy + 25)], fill=(52, 211, 153, 220), width=3)

    elif theme_type == "downloader":
        # Downward speed arrow & circular radar pulse
        cx, cy = w - 160, 165
        for r in [85, 55, 30]:
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(251, 146, 60, 90), width=2)
        draw.line([(cx, cy - 40), (cx, cy + 25)], fill=(255, 255, 255, 240), width=4)
        draw.line([(cx - 20, cy + 5), (cx, cy + 25), (cx + 20, cy + 5)], fill=(255, 255, 255, 240), width=4)

    elif theme_type == "tools":
        # Telemetry oscilloscope line + radar ring
        draw.ellipse((w - 250, 75, w - 70, 255), outline=(56, 189, 248, 80), width=2)
        draw.ellipse((w - 210, 115, w - 110, 215), outline=(96, 165, 250, 130), width=2)
        pts = [
            (w - 270, 165), (w - 210, 165), (w - 195, 120), (w - 180, 210),
            (w - 165, 140), (w - 150, 180), (w - 135, 165), (w - 70, 165)
        ]
        draw.line(pts, fill=(56, 189, 248, 240), width=3)


# ──────────────────────────────────────────────────────────────────────────────
# 4. CORE BANNER BUILDER
# ──────────────────────────────────────────────────────────────────────────────

def generate_banner(
    title: str,
    subtitle: str,
    badge: str,
    tags: Optional[List[str]] = None,
    theme_type: str = "main",
    output_path: Optional[Path] = None,
) -> Path:
    """
    Men-generate gambar banner bergradasi modern dengan efek ambient lighting,
    glassmorphism frame, badge pill, dan tag chips menggunakan Pillow.
    """
    w, h = BANNER_WIDTH, BANNER_HEIGHT
    preset = THEME_PRESETS.get(theme_type, THEME_PRESETS["main"])

    # 1. Base Mesh Gradient (Bicubic smooth interpolation dari grid 4x4)
    mesh_colors = preset.get("mesh_colors", THEME_PRESETS["main"]["mesh_colors"])
    small_canvas = Image.new("RGB", (4, 4))
    small_canvas.putdata(mesh_colors)
    bg = small_canvas.resize((w, h), resample=Image.Resampling.BICUBIC).convert("RGBA")

    # 2. Ambient Lighting Glows (Soft circular alpha glows)
    glow_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)
    for g_key in ["glow_1", "glow_2", "glow_3"]:
        g_data = preset.get(g_key)
        if g_data:
            glow_draw.ellipse(g_data["box"], fill=g_data["color"])

    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=18))
    canvas = Image.alpha_composite(bg, glow_layer)

    # 3. Glassmorphic Card Panel Frame (Semi-transparent with rounded border)
    card_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    card_draw = ImageDraw.Draw(card_layer)
    card_box = (35, 30, w - 35, h - 30)
    card_draw.rounded_rectangle(
        card_box,
        radius=20,
        fill=(255, 255, 255, 14),
        outline=(255, 255, 255, 45),
        width=2,
    )

    # Gambar dekorasi visual tematik di dalam kartu
    _draw_theme_decorations(card_draw, theme_type, w, h)
    canvas = Image.alpha_composite(canvas, card_layer)

    # 4. Typography Rendering
    draw = ImageDraw.Draw(canvas)
    f_title = _get_font(44, bold=True)
    f_sub = _get_font(19, bold=False)
    f_badge = _get_font(13, bold=True)
    f_tag = _get_font(13, bold=True)

    # Top Pill Badge
    if badge:
        bbox = f_badge.getbbox(badge)
        bw = bbox[2] - bbox[0]
        bh = bbox[3] - bbox[1]
        pill_box = (65, 58, 65 + bw + 24, 58 + bh + 14)
        draw.rounded_rectangle(
            pill_box,
            radius=12,
            fill=(255, 255, 255, 28),
            outline=(255, 255, 255, 75),
            width=1,
        )
        draw.text((pill_box[0] + 12, pill_box[1] + 6), badge, fill=(255, 255, 255, 240), font=f_badge)

    # Main Title
    draw.text((65, 115), title, fill=(255, 255, 255, 255), font=f_title)

    # Subtitle
    draw.text((65, 185), subtitle, fill=(226, 232, 240, 230), font=f_sub)

    # Tag Chips Row
    if tags:
        tag_x = 65
        tag_y = 260
        for tag in tags:
            t_box = f_tag.getbbox(tag)
            tw = t_box[2] - t_box[0]
            th = t_box[3] - t_box[1]
            t_rect = (tag_x, tag_y, tag_x + tw + 20, tag_y + th + 14)
            # Pastikan tidak meluber ke area dekorasi kanan
            if t_rect[2] > w - 300:
                break
            draw.rounded_rectangle(
                t_rect,
                radius=8,
                fill=(0, 0, 0, 50),
                outline=(255, 255, 255, 50),
                width=1,
            )
            draw.text((tag_x + 10, tag_y + 6), tag, fill=(241, 245, 249, 230), font=f_tag)
            tag_x += tw + 30

    # 5. Simpan ke path tujuan
    if output_path is None:
        output_path = BANNER_CACHE_DIR / f"banner_{theme_type}.png"

    output_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(output_path, "PNG", optimize=True)
    logger.info(f"Dynamic banner generated at: {output_path}")
    return output_path


# ──────────────────────────────────────────────────────────────────────────────
# 5. GETTER & PRESET HELPERS (WITH ZERO-LATENCY CACHE)
# ──────────────────────────────────────────────────────────────────────────────

def get_banner(menu_type: str = "main", force_regenerate: bool = False) -> Path:
    """
    Mengambil file gambar banner untuk jenis menu tertentu.
    Jika sudah ada di cache dan valid, langsung kembalikan path (zero latency).
    Jika belum ada atau force_regenerate=True, banner di-render secara instan.
    """
    safe_type = menu_type.lower().strip()
    if safe_type not in THEME_PRESETS:
        safe_type = "main"

    cache_file = BANNER_CACHE_DIR / f"banner_{safe_type}.png"

    # Cek apakah cache valid dan tidak kosong
    if cache_file.exists() and cache_file.stat().st_size > 1024 and not force_regenerate:
        return cache_file

    preset = THEME_PRESETS[safe_type]
    return generate_banner(
        title=preset["title"],
        subtitle=preset["subtitle"],
        badge=preset["badge"],
        tags=preset.get("tags"),
        theme_type=safe_type,
        output_path=cache_file,
    )


def get_main_banner(force_regenerate: bool = False) -> Path:
    """Banner Beranda Utama (/start)."""
    return get_banner("main", force_regenerate=force_regenerate)


def get_music_banner(force_regenerate: bool = False) -> Path:
    """Banner Studio Pemutar Musik."""
    return get_banner("music", force_regenerate=force_regenerate)


def get_converter_banner(force_regenerate: bool = False) -> Path:
    """Banner Multi File Converter."""
    return get_banner("converter", force_regenerate=force_regenerate)


def get_downloader_banner(force_regenerate: bool = False) -> Path:
    """Banner Media Downloader."""
    return get_banner("downloader", force_regenerate=force_regenerate)


def get_tools_banner(force_regenerate: bool = False) -> Path:
    """Banner Status Server / Telemetri."""
    return get_banner("tools", force_regenerate=force_regenerate)


def generate_all_preset_banners(force_regenerate: bool = False) -> dict:
    """Pra-generate seluruh banner agar siap digunakan seketika saat bot aktif."""
    results = {}
    for theme_key in THEME_PRESETS.keys():
        results[theme_key] = get_banner(theme_key, force_regenerate=force_regenerate)
    return results
