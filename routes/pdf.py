"""
ShedapPDF Blueprint: Merge, Split, Reorder, Img2PDF, Watermark, Protect & Telegram Delivery.
"""
import html as html_lib
import io
import json
import os

import requests
from flask import Blueprint, make_response, request, send_file

from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id
from modules.pdf.constants import (
    format_bytes as pdf_format_bytes,
    sanitize_filename as pdf_sanitize_filename,
)
from routes.common import get_logger, json_no_cache, resolve_user_id, send_bytes_no_cache

bp = Blueprint("pdf", __name__)
logger = get_logger()


@bp.route("/api/pdf/history", methods=["GET"])
def api_pdf_history():
    """Mengambil riwayat berkas PDF terproses dan statistik pengguna."""
    try:
        from modules.pdf.service import get_stats as pdf_get_stats, list_history as pdf_list_history

        uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
        search = request.args.get("search")
        limit = int(request.args.get("limit") or 50)
        items = pdf_list_history(uid, search=search, limit=limit)
        stats = pdf_get_stats(uid)
        return json_no_cache({"status": "ok", "items": items, "stats": stats})
    except Exception as e:
        logger.error(f"[PDF] Error history: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/history/<int:item_id>", methods=["DELETE"])
def api_pdf_delete_history(item_id: int):
    """Menghapus berkas PDF dari riwayat pengguna."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    try:
        from modules.pdf.service import delete_history_item as pdf_delete_item, get_stats as pdf_get_stats

        deleted = pdf_delete_item(uid, item_id)
        if not deleted:
            return json_no_cache({"status": "error", "error": "Berkas PDF tidak ditemukan di riwayat."}, 404)
        stats = pdf_get_stats(uid)
        return json_no_cache({"status": "ok", "deleted_id": item_id, "stats": stats})
    except Exception as e:
        logger.error(f"[PDF] Error delete history: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/history/<int:item_id>/download", methods=["GET"])
def api_pdf_download_history(item_id: int):
    """Mengunduh berkas PDF hasil olahan dari riwayat."""
    from modules.pdf.service import get_history_file_bytes as pdf_get_file_bytes

    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    loaded = pdf_get_file_bytes(uid, item_id)
    if not loaded:
        return json_no_cache({"status": "error", "error": "Berkas PDF tidak ditemukan."}, 404)
    raw_bytes, item = loaded
    filename = pdf_sanitize_filename(item.get("filename") or "ShedapPDF_Result.pdf")
    return send_bytes_no_cache(raw_bytes, filename, "application/pdf", as_attachment=True)


@bp.route("/api/pdf/history/<int:item_id>/thumb", methods=["GET"])
def api_pdf_history_thumb(item_id: int):
    """Menyajikan thumbnail JPEG halaman pertama berkas PDF dari riwayat."""
    from modules.pdf.service import get_history_thumbnail_bytes as pdf_get_thumb_bytes

    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    jpg_bytes = pdf_get_thumb_bytes(uid, item_id)
    if not jpg_bytes:
        return make_response("", 404)
    resp = make_response(send_file(io.BytesIO(jpg_bytes), mimetype="image/jpeg"))
    resp.headers["Cache-Control"] = "private, max-age=3600"
    return resp


@bp.route("/api/pdf/inspect", methods=["POST"])
def api_pdf_inspect():
    """Memeriksa jumlah halaman, orientasi, status password, dan opsional thumbnail halaman PDF."""
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    password = request.form.get("password") or ""
    inc_raw = str(request.form.get("include_thumbs") or "").strip().lower()
    include_thumbs = inc_raw in ("1", "true", "yes", "on")
    try:
        max_thumbs = max(1, min(24, int(request.form.get("max_thumbs") or 20)))
    except (TypeError, ValueError):
        max_thumbs = 20
    try:
        scale_px = max(120, min(360, int(request.form.get("scale_px") or 240)))
    except (TypeError, ValueError):
        scale_px = 240
    try:
        from modules.pdf.service import inspect_pdf as pdf_inspect

        info = pdf_inspect(
            f.read(),
            password=password,
            include_thumbs=include_thumbs,
            max_thumbs=max_thumbs,
            scale_px=scale_px,
        )
        return json_no_cache({"status": "ok", "info": info})
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error inspect: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/merge", methods=["POST"])
def api_pdf_merge():
    """Menggabungkan banyak berkas PDF menjadi satu dokumen."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    uploads = request.files.getlist("files")
    if not uploads:
        return json_no_cache({"status": "error", "error": "Pilih minimal 2 file PDF untuk digabungkan."}, 400)
    out_name = request.form.get("output_name") or "Gabungan_ShedapPDF.pdf"
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_merge_pdfs as pdf_op_merge,
            save_result as pdf_save_result,
        )

        file_tuples = [(u.filename or f"doc_{i+1}.pdf", u.read()) for i, u in enumerate(uploads)]
        out_bytes, meta = pdf_op_merge(file_tuples)
        safe_name = pdf_sanitize_filename(out_name, default="Gabungan_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="merge",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error merge: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/split", methods=["POST"])
def api_pdf_split():
    """Mengekstrak rentang halaman tertentu dari file PDF."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    page_spec = request.form.get("page_spec") or ""
    password = request.form.get("password") or ""
    out_name = request.form.get("output_name") or f"Pisah_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_split_pdf as pdf_op_split,
            save_result as pdf_save_result,
        )

        out_bytes, meta = pdf_op_split(f.read(), page_spec=page_spec, password=password)
        safe_name = pdf_sanitize_filename(out_name, default="Pisah_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="split",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error split: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/reorder", methods=["POST"])
def api_pdf_reorder():
    """Mengatur ulang urutan, putaran 90 derajat, atau penghapusan halaman PDF."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    raw_plan = request.form.get("plan") or "[]"
    password = request.form.get("password") or ""
    out_name = request.form.get("output_name") or f"Susun_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        plan = json.loads(raw_plan)
    except Exception:
        return json_no_cache({"status": "error", "error": "Format rencana halaman tidak valid."}, 400)
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_reorder_pdf as pdf_op_reorder,
            save_result as pdf_save_result,
        )

        out_bytes, meta = pdf_op_reorder(f.read(), plan=plan, password=password)
        safe_name = pdf_sanitize_filename(out_name, default="Susun_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="reorder",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error reorder: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/img2pdf", methods=["POST"])
def api_pdf_img2pdf():
    """Mengonversi banyak foto JPG/PNG menjadi dokumen PDF."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    uploads = request.files.getlist("files")
    if not uploads:
        return json_no_cache({"status": "error", "error": "Pilih minimal 1 foto JPG/PNG terlebih dahulu."}, 400)
    page_size = request.form.get("page_size") or "a4"
    orientation = request.form.get("orientation") or "auto"
    try:
        margin_mm = int(request.form.get("margin_mm") if request.form.get("margin_mm") is not None else 10)
    except ValueError:
        margin_mm = 10
    out_name = request.form.get("output_name") or "Foto_ShedapPDF.pdf"
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_images_to_pdf as pdf_op_img2pdf,
            save_result as pdf_save_result,
        )

        img_tuples = [(u.filename or f"foto_{i+1}.jpg", u.read()) for i, u in enumerate(uploads)]
        out_bytes, meta = pdf_op_img2pdf(
            img_tuples,
            page_size=page_size,
            orientation=orientation,
            margin_mm=margin_mm,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Foto_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="img2pdf",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error img2pdf: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/watermark", methods=["POST"])
def api_pdf_watermark():
    """Menempelkan watermark teks ke setiap halaman dokumen PDF."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    text = request.form.get("text") or ""
    position = request.form.get("position") or "diagonal"
    color = request.form.get("color") or "#C8232C"
    password = request.form.get("password") or ""
    try:
        opacity = float(request.form.get("opacity") or 0.22)
    except ValueError:
        opacity = 0.22
    try:
        font_size = int(request.form.get("font_size") or 40)
    except ValueError:
        font_size = 40
    out_name = request.form.get("output_name") or f"Watermark_{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_watermark_pdf as pdf_op_watermark,
            save_result as pdf_save_result,
        )

        out_bytes, meta = pdf_op_watermark(
            f.read(),
            text=text,
            opacity=opacity,
            color_hex=color,
            font_size=font_size,
            position=position,
            password=password,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Watermark_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="watermark",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error watermark: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/protect", methods=["POST"])
def api_pdf_protect():
    """Mengunci atau membuka password dokumen PDF."""
    uid = resolve_user_id(check_form=True, check_header=False, skip_default=True)
    f = request.files.get("file")
    if not f:
        return json_no_cache({"status": "error", "error": "Pilih file PDF terlebih dahulu."}, 400)
    mode = request.form.get("mode") or "lock"
    password = request.form.get("password") or ""
    current_password = request.form.get("current_password") or ""
    prefix = "Terkunci_" if mode == "lock" else "Terbuka_"
    out_name = request.form.get("output_name") or f"{prefix}{os.path.splitext(f.filename or 'Dokumen')[0]}.pdf"
    try:
        from modules.pdf.service import (
            get_stats as pdf_get_stats,
            op_protect_pdf as pdf_op_protect,
            save_result as pdf_save_result,
        )

        out_bytes, meta = pdf_op_protect(
            f.read(),
            mode=mode,
            password=password,
            current_password=current_password,
        )
        safe_name = pdf_sanitize_filename(out_name, default="Proteksi_ShedapPDF")
        item = pdf_save_result(
            uid,
            tool="protect",
            title=safe_name[:-4],
            filename=safe_name,
            pdf_bytes=out_bytes,
            page_count=meta["page_count"],
            summary=meta["summary"],
        )
        return json_no_cache({"status": "ok", "item": item, "stats": pdf_get_stats(uid)}, 201)
    except ValueError as ve:
        return json_no_cache({"status": "error", "error": str(ve)}, 400)
    except Exception as e:
        logger.error(f"[PDF] Error protect: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/pdf/send-telegram", methods=["POST"])
def api_pdf_send_telegram():
    """Mengirim berkas PDF hasil olahan langsung ke chat Telegram pengguna."""
    from modules.pdf.service import get_history_file_bytes as pdf_get_file_bytes

    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_form=True, check_header=False, skip_default=True)
    item_id = data.get("item_id")
    if not item_id:
        return json_no_cache({"status": "error", "error": "ID dokumen tidak ditemukan."}, 400)

    loaded = pdf_get_file_bytes(uid, int(item_id))
    if not loaded:
        return json_no_cache({"status": "error", "error": "Berkas PDF tidak ditemukan di arsip."}, 404)

    raw_bytes, item = loaded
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

        fname = pdf_sanitize_filename(item.get("filename") or "ShedapPDF_Result.pdf")
        caption = (
            f"📕 <b>{html_lib.escape(str(item.get('title') or fname))}</b>\n"
            f"🛠️ <b>Alat:</b> {html_lib.escape(str(item.get('tool_label') or 'PDF'))}\n"
            f"📑 <b>Halaman:</b> <code>{int(item.get('page_count') or 0)}</code> hal "
            f"({html_lib.escape(pdf_format_bytes(int(item.get('file_size') or len(raw_bytes))))})\n"
            f"<i>{html_lib.escape(str(item.get('summary') or 'Diproses dengan ShedapPDF'))}</i>"
        )
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
            files={"document": (fname, raw_bytes, "application/pdf")},
            timeout=40,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return json_no_cache({"status": "ok", "filename": fname})
        return json_no_cache({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}, 500)
    except Exception as e:
        logger.error(f"[PDF] Error send-telegram: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)
