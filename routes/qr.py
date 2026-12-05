"""
ShedapQR Blueprint: QR Studio, Matrix Fallback, History & Telegram Delivery.
"""
import base64
import html as html_lib
import re

import requests
from flask import Blueprint, request

from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id
from modules.qr.constants import parse_qr_payload as qr_parse_payload
from modules.qr.service import (
    create_item as qr_create_item,
    delete_item as qr_delete_item,
    generate_matrix as qr_generate_matrix,
    get_stats as qr_get_stats,
    list_items as qr_list_items,
    render_qr_png as qr_render_png,
    update_item as qr_update_item,
)
from routes.common import get_logger, json_no_cache, resolve_user_id, send_bytes_no_cache

bp = Blueprint("qr", __name__)
logger = get_logger()


@bp.route("/api/qr/matrix", methods=["POST"])
def api_qr_matrix():
    """Menghasilkan matrix boolean QR code."""
    data = request.get_json(silent=True) or {}
    payload = str(data.get("payload") or "").strip()
    ecc = str(data.get("ecc") or "M").strip().upper()
    if not payload:
        return json_no_cache({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)
    if len(payload.encode("utf-8")) > 2953:
        return json_no_cache({"status": "error", "error": "Konten QR melebihi batas maksimal 2953 byte."}, 400)

    try:
        res = qr_generate_matrix(payload, ecc=ecc)
        return json_no_cache({"status": "ok", **res})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error matrix: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/render", methods=["POST"])
def api_qr_render():
    """Merender QR Code PNG resolusi tinggi beserta gaya modul dan bingkai."""
    data = request.get_json(silent=True) or {}
    payload = str(data.get("payload") or "").strip()
    if not payload:
        return json_no_cache({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)

    fg_color = data.get("fg_color") or data.get("fgColor") or "#0F172A"
    bg_color = data.get("bg_color") or data.get("bgColor") or "#FFFFFF"
    dot_style = data.get("dot_style") or data.get("dotStyle") or "rounded"
    eye_style = data.get("eye_style") or data.get("eyeStyle") or "rounded"
    ecc = data.get("ecc") or "M"
    frame_style = data.get("frame_style") or data.get("frameStyle") or "none"
    frame_text = data.get("frame_text") or data.get("frameText") or "SCAN ME"
    size_px = data.get("size_px") or data.get("sizePx") or 960

    try:
        png_bytes = qr_render_png(
            payload=payload,
            fg_color=str(fg_color),
            bg_color=str(bg_color),
            dot_style=str(dot_style),
            eye_style=str(eye_style),
            ecc=str(ecc),
            frame_style=str(frame_style),
            frame_text=str(frame_text),
            size_px=int(size_px),
        )
        return send_bytes_no_cache(png_bytes, "shedapqr.png", "image/png", as_attachment=False)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error render PNG: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/items", methods=["GET"])
def api_qr_list_items():
    """Mengambil riwayat QR yang dibuat atau dipindai pengguna."""
    try:
        uid = resolve_user_id(check_header=True)
        mode = request.args.get("mode")
        search = request.args.get("search")
        pinned_only = request.args.get("pinned") in ("1", "true", "yes")
        limit = int(request.args.get("limit") or 100)
        items = qr_list_items(uid, mode=mode, search=search, pinned_only=pinned_only, limit=limit)
        stats = qr_get_stats(uid)
        return json_no_cache({"status": "ok", "items": items, "stats": stats})
    except Exception as e:
        logger.error(f"[QR] Error list items: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/items", methods=["POST"])
def api_qr_create_item():
    """Menyimpan item QR baru ke riwayat SQLite."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    payload = str(data.get("payload") or "").strip()
    mode = str(data.get("mode") or "created").strip()
    qr_type = data.get("qr_type")
    title = data.get("title")
    style = data.get("style") if isinstance(data.get("style"), dict) else {}
    is_pinned = bool(data.get("is_pinned", False))

    if not payload:
        return json_no_cache({"status": "error", "error": "Konten QR tidak boleh kosong."}, 400)

    try:
        item = qr_create_item(
            user_id=uid,
            payload=payload,
            mode=mode,
            qr_type=qr_type,
            title=title,
            style=style,
            is_pinned=is_pinned,
        )
        stats = qr_get_stats(uid)
        return json_no_cache({"status": "ok", "item": item, "stats": stats}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error create item: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/items/<int:item_id>", methods=["PUT"])
def api_qr_update_item(item_id: int):
    """Memperbarui judul, pin, konten, atau gaya item QR."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    try:
        updated = qr_update_item(
            user_id=uid,
            item_id=item_id,
            title=data.get("title"),
            is_pinned=data.get("is_pinned") if "is_pinned" in data else None,
            payload=data.get("payload"),
            qr_type=data.get("qr_type"),
            style=data.get("style") if isinstance(data.get("style"), dict) else None,
        )
        if not updated:
            return json_no_cache({"status": "error", "error": "Item QR tidak ditemukan."}, 404)
        stats = qr_get_stats(uid)
        return json_no_cache({"status": "ok", "item": updated, "stats": stats})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[QR] Error update item: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/items/<int:item_id>", methods=["DELETE"])
def api_qr_delete_item(item_id: int):
    """Menghapus item QR dari riwayat pengguna."""
    uid = resolve_user_id(check_header=True)
    try:
        deleted = qr_delete_item(uid, item_id)
        if not deleted:
            return json_no_cache({"status": "error", "error": "Item QR tidak ditemukan."}, 404)
        stats = qr_get_stats(uid)
        return json_no_cache({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[QR] Error delete item: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/qr/send-telegram", methods=["POST"])
def api_qr_send_telegram():
    """Mengirim hasil QR Code ke chat Telegram."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    payload = str(data.get("payload") or "").strip()
    title = str(data.get("title") or "").strip()
    image_b64 = data.get("image_base64")
    as_document = bool(data.get("as_document", False))
    style = data.get("style") if isinstance(data.get("style"), dict) else {}

    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return json_no_cache({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    png_bytes = None
    if isinstance(image_b64, str) and image_b64.strip():
        raw_b64 = image_b64.strip()
        if "," in raw_b64 and raw_b64.startswith("data:"):
            raw_b64 = raw_b64.split(",", 1)[1]
        try:
            decoded = base64.b64decode(raw_b64, validate=True)
        except Exception:
            return json_no_cache({"status": "error", "error": "Format gambar base64 tidak valid."}, 400)
        if len(decoded) > 5 * 1024 * 1024:
            return json_no_cache({"status": "error", "error": "Ukuran gambar melebihi batas maksimal 5MB."}, 400)
        png_bytes = decoded
    elif payload:
        try:
            png_bytes = qr_render_png(
                payload=payload,
                fg_color=str(style.get("fgColor") or "#0F172A"),
                bg_color=str(style.get("bgColor") or "#FFFFFF"),
                dot_style=str(style.get("dotStyle") or "rounded"),
                eye_style=str(style.get("eyeStyle") or "rounded"),
                ecc=str(style.get("ecc") or "M"),
                frame_style=str(style.get("frameStyle") or "none"),
                frame_text=str(style.get("frameText") or "SCAN ME"),
                size_px=960,
            )
        except ValueError as ve:
            return json_no_cache({"status": "error", "error": str(ve)}, 400)
    else:
        return json_no_cache({"status": "error", "error": "Konten atau gambar QR harus disertakan."}, 400)

    try:
        from config import BOT_TOKEN

        parsed_meta = qr_parse_payload(payload) if payload else {"type_label": "QR Studio", "suggested_title": "ShedapQR"}
        safe_title = html_lib.escape(title or parsed_meta["suggested_title"])
        safe_type = html_lib.escape(parsed_meta["type_label"])
        snippet = payload[:180] + ("..." if len(payload) > 180 else "")
        safe_payload = html_lib.escape(snippet) if snippet else "-"

        caption = (
            f"🔳 <b>{safe_title}</b>\n"
            f"🏷️ <i>{safe_type}</i>\n"
            f"<code>{safe_payload}</code>\n\n"
            f"<i>Dibuat dengan ShedapQR Studio</i>"
        )

        safe_slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", (title or "shedapqr")).strip("_")[:40] or "shedapqr"
        filename = f"{safe_slug}.png"
        endpoint = "sendDocument" if as_document else "sendPhoto"
        field_name = "document" if as_document else "photo"
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/{endpoint}"

        resp = requests.post(
            url,
            data={
                "chat_id": chat_id,
                "caption": caption,
                "parse_mode": "HTML",
            },
            files={field_name: (filename, png_bytes, "image/png")},
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return json_no_cache({"status": "ok", "filename": filename})
        return json_no_cache({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[QR] Error send-telegram: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)
