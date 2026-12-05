"""
ShedapPasFoto Blueprint: Studio Pas Foto 300 DPI, AI Background & Lembar Cetak 4R/A4.
"""
import html as html_lib

import requests
from flask import Blueprint, request

from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id
from modules.pasfoto.constants import (
    BG_PRESETS,
    PASFOTO_SIZES,
    SHEET_PRESETS,
    format_bytes as pf_format_bytes,
)
from routes.common import get_logger, json_no_cache, resolve_user_id, send_bytes_no_cache

bp = Blueprint("pasfoto", __name__)
logger = get_logger()


@bp.route("/api/pasfoto/items", methods=["GET"])
def api_pasfoto_list_items():
    """Mengambil riwayat pas foto, statistik, serta preset ukuran, latar & kertas."""
    try:
        from modules.pasfoto.service import get_stats as pf_get_stats, list_items as pf_list_items

        uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
        limit = int(request.args.get("limit") or 40)
        items = pf_list_items(uid, limit=limit)
        stats = pf_get_stats(uid)
        return json_no_cache({
            "status": "ok",
            "items": items,
            "stats": stats,
            "sizes": list(PASFOTO_SIZES.values()),
            "backgrounds": list(BG_PRESETS.values()),
            "sheets": list(SHEET_PRESETS.values()),
        })
    except Exception as e:
        logger.error(f"[PasFoto] Error list items: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pasfoto/generate", methods=["POST"])
def api_pasfoto_generate():
    """Memproses foto sumber menjadi pas foto 300 DPI satuan + lembar cetak 4R/A4."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Unggah foto terlebih dahulu."}, 400)

    try:
        from modules.pasfoto.service import (
            get_stats as pf_get_stats,
            process_pasfoto as pf_process,
            save_pasfoto_item as pf_save_item,
        )

        size_key = request.form.get("size_key") or "3x4"
        bg_key = request.form.get("bg_key") or "red"
        custom_bg_hex = request.form.get("custom_bg_hex") or ""
        zoom = float(request.form.get("zoom") or 1.0)
        offset_x = float(request.form.get("offset_x") or 0.0)
        offset_y = float(request.form.get("offset_y") or 0.0)
        brightness = float(request.form.get("brightness") or 1.0)
        contrast = float(request.form.get("contrast") or 1.0)
        sheet_key = request.form.get("sheet_key") or "4r"
        copies = int(request.form.get("copies") or 0)
        cut_raw = str(request.form.get("add_cut_lines") or "1").strip().lower()
        add_cut_lines = cut_raw in ("1", "true", "yes", "on")
        title = request.form.get("title") or ""

        res = pf_process(
            f.read(),
            size_key=size_key,
            bg_key=bg_key,
            custom_bg_hex=custom_bg_hex,
            zoom=zoom,
            offset_x=offset_x,
            offset_y=offset_y,
            brightness=brightness,
            contrast=contrast,
            sheet_key=sheet_key,
            copies=copies,
            add_cut_lines=add_cut_lines,
        )
        item = pf_save_item(uid, title=title, result=res)
        stats = pf_get_stats(uid)
        return json_no_cache({"status": "ok", "item": item, "stats": stats}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PasFoto] Error generate: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pasfoto/items/<int:item_id>/file/<variant>", methods=["GET"])
def api_pasfoto_get_file(item_id: int, variant: str):
    """Menyajikan gambar pas foto satuan, lembar cetak 4R/A4, atau PDF siap cetak."""
    from modules.pasfoto.service import get_file_bytes as pf_get_file_bytes

    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    loaded = pf_get_file_bytes(uid, item_id, variant=variant)
    if not loaded:
        return json_no_cache({"status": "error", "error": "Berkas pas foto tidak ditemukan."}, 404)
    raw_bytes, filename, mime, _item = loaded
    dl = str(request.args.get("download") or "").strip() in ("1", "true")
    return send_bytes_no_cache(raw_bytes, filename, mime, as_attachment=dl)


@bp.route("/api/pasfoto/items/<int:item_id>", methods=["DELETE"])
def api_pasfoto_delete_item(item_id: int):
    """Menghapus proyek pas foto beserta file gambar di disk."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    try:
        from modules.pasfoto.service import delete_item as pf_delete_item, get_stats as pf_get_stats

        deleted = pf_delete_item(uid, item_id)
        if not deleted:
            return json_no_cache({"status": "error", "error": "Data pas foto tidak ditemukan."}, 404)
        stats = pf_get_stats(uid)
        return json_no_cache({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[PasFoto] Error delete: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pasfoto/send-telegram", methods=["POST"])
def api_pasfoto_send_telegram():
    """Mengirim pas foto (satuan, lembar 4R/A4, atau PDF cetak) sebagai dokumen tanpa kompresi."""
    from modules.pasfoto.service import get_file_bytes as pf_get_file_bytes

    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=True, check_header=False, skip_default=True)
    item_id = data.get("item_id")
    variant = str(data.get("variant") or "sheet").strip().lower()
    if variant not in ("single", "sheet", "pdf"):
        variant = "sheet"
    if not item_id:
        return json_no_cache({"status": "error", "error": "ID item pas foto wajib dikirim."}, 400)

    loaded = pf_get_file_bytes(uid, int(item_id), variant=variant)
    if not loaded:
        return json_no_cache({"status": "error", "error": "Berkas pas foto tidak ditemukan."}, 404)

    raw_bytes, filename, mime, item = loaded
    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return json_no_cache({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }, 400)

    try:
        from config import BOT_TOKEN

        var_label = "Lembar Cetak PDF" if variant == "pdf" else ("Lembar Cetak" if variant == "sheet" else "Pas Foto Satuan")
        caption = (
            f"🪪 <b>{html_lib.escape(str(item.get('title') or 'Pas Foto'))}</b>\n"
            f"📐 <b>Ukuran:</b> <code>{html_lib.escape(str(item.get('size_label') or '-'))}</code> "
            f"({int(item.get('width_px') or 0)}x{int(item.get('height_px') or 0)} px, 300 DPI)\n"
            f"📄 <b>Format:</b> {html_lib.escape(var_label)} ({html_lib.escape(pf_format_bytes(len(raw_bytes)))})\n"
            f"<i>Dikirim tanpa kompresi oleh ShedapPasFoto</i>"
        )
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files={"document": (filename, raw_bytes, mime)},
            timeout=40,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return json_no_cache({"status": "ok", "filename": filename})
        return json_no_cache({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[PasFoto] Error send-telegram: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)
