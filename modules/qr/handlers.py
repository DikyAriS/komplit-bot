"""
Telegram Bot Handlers untuk Modul ShedapQR.
Menangani perintah /qr & /qrcode untuk membuat QR instan di chat atau membuka Studio WebApp.
"""

import io
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import ContextTypes

import config
from modules.general.ui import (
    app_header,
    card_box,
    divider,
    cta_prompt,
    clean_html,
)
from .constants import parse_qr_payload
from .service import create_item, get_stats, render_qr_png

logger = logging.getLogger("QrHandlers")


def _qr_webapp_button(label: str = "🔳  BUKA SHEDAPQR STUDIO") -> list:
    if config.WEBAPP_URL and not config.WEBAPP_URL.startswith("https://shedap-ui.domainmu"):
        return [InlineKeyboardButton(label, web_app=WebAppInfo(url=f"{config.WEBAPP_URL}?app=qr"))]
    return []


async def qr_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Membuat QR Code langsung dari teks/tautan atau menampilkan statistik ShedapQR."""
    msg = update.message or update.effective_message
    if not msg:
        return

    user_id = str(update.effective_user.id) if update.effective_user else "default"
    raw_text = " ".join(context.args).strip() if context.args else ""

    if not raw_text:
        stats = get_stats(user_id)
        header = app_header(
            title="SHEDAPQR",
            subtitle="QR Studio & Pemindai Pintar",
            breadcrumb="BERANDA › SHEDAPQR",
            badge_text="STUDIO",
        )
        summary_card = card_box(
            f"🔳 <b>QR Tersimpan:</b> <code>{stats['total']}</code> item\n"
            f"✨ <b>Dibuat:</b> <code>{stats['created_count']}</code> • "
            f"📷 <b>Dipindai:</b> <code>{stats['scanned_count']}</code>\n"
            f"📌 <b>Disematkan:</b> <code>{stats['pinned_count']}</code>"
        )
        tips_card = card_box(
            "⚡ <b>Buat QR Kilat dari Chat:</b>\n"
            "• <code>/qr https://shedap.id</code>\n"
            "• <code>/qr Halo semuanya!</code>\n\n"
            "💡 <i>Gunakan Mini App untuk kustom warna, pola titik, logo, bingkai, QR Wi-Fi, vCard, SVG, dan Kamera Scanner.</i>"
        )
        body = (
            f"{header}\n\n{summary_card}\n\n{tips_card}\n\n"
            f"{divider()}\n{cta_prompt('Desain QR custom atau scan dengan kamera:')}"
        )
        keyboard = []
        wa_btn = _qr_webapp_button()
        if wa_btn:
            keyboard.append(wa_btn)
        keyboard.append([InlineKeyboardButton("🏠 Menu Utama", callback_data="menu_main")])
        await msg.reply_text(
            body,
            reply_markup=InlineKeyboardMarkup(keyboard),
            parse_mode="HTML",
        )
        return

    try:
        parsed = parse_qr_payload(raw_text)
        style_cfg = {
            "fgColor": "#0F172A",
            "bgColor": "#FFFFFF",
            "dotStyle": "rounded",
            "eyeStyle": "rounded",
            "ecc": "M",
            "frameStyle": "card",
            "frameText": "SCAN ME",
        }
        png_bytes = render_qr_png(
            payload=raw_text,
            fg_color=style_cfg["fgColor"],
            bg_color=style_cfg["bgColor"],
            dot_style=style_cfg["dotStyle"],
            eye_style=style_cfg["eyeStyle"],
            ecc=style_cfg["ecc"],
            frame_style=style_cfg["frameStyle"],
            frame_text=style_cfg["frameText"],
            size_px=960,
        )
        saved = create_item(
            user_id=user_id,
            payload=raw_text,
            mode="created",
            qr_type=parsed["type"],
            title=parsed["suggested_title"],
            style=style_cfg,
        )

        safe_title = clean_html(saved.get("title") or parsed["suggested_title"])
        safe_type = clean_html(parsed["type_label"])
        safe_preview = clean_html(raw_text[:180] + ("..." if len(raw_text) > 180 else ""))

        caption = (
            f"🔳 <b>{safe_title}</b>\n"
            f"🏷️ <i>{safe_type}</i>\n\n"
            f"<code>{safe_preview}</code>\n\n"
            f"✨ <i>Tersimpan ke riwayat ShedapQR Anda.</i>"
        )
        keyboard = []
        wa_btn = _qr_webapp_button("🎨 Edit Warna & Logo di Studio")
        if wa_btn:
            keyboard.append(wa_btn)

        photo_buf = io.BytesIO(png_bytes)
        photo_buf.name = "shedapqr.png"
        await msg.reply_photo(
            photo=photo_buf,
            caption=caption,
            reply_markup=InlineKeyboardMarkup(keyboard) if keyboard else None,
            parse_mode="HTML",
        )
    except Exception as exc:
        logger.error(f"[QR] Gagal memproses /qr: {exc}", exc_info=True)
        await msg.reply_text(
            f"❌ <b>Gagal membuat QR Code</b>\n<i>{clean_html(str(exc))}</i>",
            parse_mode="HTML",
        )
