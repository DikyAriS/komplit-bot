"""
ShedapDompet Blueprint: Finance Tracker, Budgets & Telegram CSV Export.
"""
import io

import requests
from flask import Blueprint, jsonify, request, send_file

from modules.common.telegram_sync import get_active_chat_id as dompet_get_active_chat_id
from modules.dompet.constants import (
    EXPENSE_CATEGORIES as DOMPET_EXPENSE_CATEGORIES,
    INCOME_CATEGORIES as DOMPET_INCOME_CATEGORIES,
)
from modules.dompet.service import (
    add_transaction as dompet_add_transaction,
    delete_transaction as dompet_delete_transaction,
    generate_csv_export as dompet_generate_csv_export,
    get_monthly_summary as dompet_get_monthly_summary,
    list_transactions as dompet_list_transactions,
    set_budget as dompet_set_budget,
    update_transaction as dompet_update_transaction,
)
from routes.common import get_logger, json_no_cache, resolve_user_id

bp = Blueprint("dompet", __name__)
logger = get_logger()


@bp.route("/api/dompet/categories", methods=["GET"])
def api_dompet_categories():
    """Mengembalikan daftar kategori pengeluaran dan pemasukan ShedapDompet."""
    return json_no_cache({
        "status": "ok",
        "expense": DOMPET_EXPENSE_CATEGORIES,
        "income": DOMPET_INCOME_CATEGORIES,
    })


@bp.route("/api/dompet/summary", methods=["GET"])
def api_dompet_summary():
    """Mengembalikan ringkasan keuangan bulanan, budget, dan breakdown kategori."""
    try:
        uid = resolve_user_id(check_header=True)
        month = request.args.get("month")
        summary = dompet_get_monthly_summary(uid, month=month)
        return json_no_cache({"status": "ok", "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error summary: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/transactions", methods=["GET"])
def api_dompet_list_transactions():
    """Mengambil daftar transaksi ShedapDompet sesuai filter."""
    try:
        uid = resolve_user_id(check_header=True)
        month = request.args.get("month")
        tx_type = request.args.get("type")
        category = request.args.get("category")
        q = request.args.get("q")
        txs = dompet_list_transactions(uid, month=month, tx_type=tx_type, category=category, q=q)
        return json_no_cache({"status": "ok", "transactions": txs})
    except Exception as e:
        logger.error(f"[DOMPET] Error list transactions: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/transactions", methods=["POST"])
def api_dompet_create_transaction():
    """Menambahkan transaksi baru ShedapDompet."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    tx_type = data.get("type", "expense")
    amount = data.get("amount")
    category = data.get("category")
    note = data.get("note", "")
    tx_date = data.get("tx_date")

    if tx_type not in ("expense", "income"):
        return json_no_cache({"status": "error", "error": "Tipe transaksi tidak valid."}, 400)
    try:
        amt_int = int(amount)
    except (TypeError, ValueError):
        return json_no_cache({"status": "error", "error": "Nominal transaksi harus berupa angka."}, 400)
    if amt_int <= 0:
        return json_no_cache({"status": "error", "error": "Nominal harus lebih besar dari 0."}, 400)

    try:
        tx = dompet_add_transaction(
            user_id=uid,
            tx_type=tx_type,
            amount=amt_int,
            category=category,
            note=note,
            tx_date=tx_date,
        )
        tx_month = (tx.get("tx_date") or "")[:7] or None
        summary = dompet_get_monthly_summary(uid, month=tx_month)
        return json_no_cache({"status": "ok", "transaction": tx, "summary": summary}, 201)
    except Exception as e:
        logger.error(f"[DOMPET] Error create transaction: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/transactions/<int:tx_id>", methods=["PUT"])
def api_dompet_update_transaction(tx_id):
    """Memperbarui transaksi ShedapDompet berdasarkan ID."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)

    amount_val = None
    if "amount" in data and data["amount"] is not None:
        try:
            amount_val = int(data["amount"])
            if amount_val <= 0:
                return json_no_cache({"status": "error", "error": "Nominal harus lebih besar dari 0."}, 400)
        except (TypeError, ValueError):
            return json_no_cache({"status": "error", "error": "Nominal tidak valid."}, 400)

    try:
        updated = dompet_update_transaction(
            user_id=uid,
            tx_id=tx_id,
            tx_type=data.get("type"),
            amount=amount_val,
            category=data.get("category"),
            note=data.get("note"),
            tx_date=data.get("tx_date"),
        )
        if not updated:
            return json_no_cache({"status": "error", "error": "Transaksi tidak ditemukan."}, 404)
        tx_month = (updated.get("tx_date") or "")[:7] or None
        summary = dompet_get_monthly_summary(uid, month=tx_month)
        return json_no_cache({"status": "ok", "transaction": updated, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error update transaction: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/transactions/<int:tx_id>", methods=["DELETE"])
def api_dompet_delete_transaction(tx_id):
    """Menghapus transaksi ShedapDompet berdasarkan ID."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    month = request.args.get("month") or data.get("month")
    try:
        ok = dompet_delete_transaction(uid, tx_id)
        if not ok:
            return json_no_cache({"status": "error", "error": "Transaksi tidak ditemukan."}, 404)
        summary = dompet_get_monthly_summary(uid, month=month)
        return json_no_cache({"status": "ok", "deleted_id": tx_id, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error delete transaction: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/budget", methods=["POST"])
def api_dompet_set_budget():
    """Menyimpan batas budget bulanan ShedapDompet."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    month = data.get("month")
    try:
        limit_val = int(data.get("monthly_limit", 0))
    except (TypeError, ValueError):
        return json_no_cache({"status": "error", "error": "Batas budget harus berupa angka."}, 400)
    if limit_val < 0:
        return json_no_cache({"status": "error", "error": "Batas budget tidak boleh negatif."}, 400)

    try:
        result = dompet_set_budget(uid, limit_val, month=month)
        summary = dompet_get_monthly_summary(uid, month=result.get("month") or month)
        return json_no_cache({"status": "ok", "budget": result, "summary": summary})
    except Exception as e:
        logger.error(f"[DOMPET] Error set budget: {e}", exc_info=True)
        return json_no_cache({"status": "error", "error": str(e)}, 500)


@bp.route("/api/dompet/export", methods=["GET"])
def api_dompet_export_csv():
    """Mengunduh laporan transaksi ShedapDompet dalam format CSV."""
    try:
        uid = resolve_user_id(check_header=True)
        month = request.args.get("month")
        filename, csv_bytes = dompet_generate_csv_export(uid, month=month)
        return send_file(
            io.BytesIO(csv_bytes),
            as_attachment=True,
            download_name=filename,
            mimetype="text/csv; charset=utf-8",
        )
    except Exception as e:
        logger.error(f"[DOMPET] Error export CSV: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500


@bp.route("/api/dompet/export-telegram", methods=["POST"])
def api_dompet_export_telegram():
    """Mengirimkan laporan CSV transaksi ShedapDompet langsung ke chat Telegram pengguna."""
    data = request.get_json(silent=True) or {}
    uid = resolve_user_id(data, check_header=True)
    month = data.get("month")

    if uid.lstrip("-").isdigit():
        chat_id = int(uid)
    else:
        chat_id = dompet_get_active_chat_id()

    if not chat_id:
        return jsonify({
            "status": "error",
            "error": "Chat Telegram belum terdeteksi. Ketik /start dulu di bot Telegram Anda.",
        }), 400

    try:
        from config import BOT_TOKEN

        filename, csv_bytes = dompet_generate_csv_export(uid, month=month)
        url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendDocument"
        resp = requests.post(
            url,
            data={
                "chat_id": chat_id,
                "caption": f"📊 <b>Laporan ShedapDompet</b> ({month or 'Semua'})\n<i>Diekspor otomatis dari Mini App</i>",
                "parse_mode": "HTML",
            },
            files={"document": (filename, csv_bytes, "text/csv")},
            timeout=30,
        )
        res_json = resp.json()
        if res_json.get("ok"):
            return jsonify({"status": "ok", "filename": filename})
        return jsonify({"status": "error", "error": res_json.get("description", "Gagal mengirim ke Telegram.")}), 500
    except Exception as e:
        logger.error(f"[DOMPET] Error export-telegram: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500
