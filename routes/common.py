"""
Shared lightweight utilities for ShedapBot Flask Blueprints.
"""
import io
import logging
from pathlib import Path
from typing import Optional

from flask import jsonify, make_response, request, send_file

from modules.common.telegram_sync import get_active_chat_id


def get_logger() -> logging.Logger:
    """Return the shared ShedapAPI logger."""
    return logging.getLogger("ShedapAPI")


def resolve_user_id(
    data: Optional[dict] = None,
    *,
    check_form: bool = False,
    check_header: bool = True,
    skip_default: bool = False,
    prefer_data: bool = False,
) -> str:
    """Resolve active user_id from request form/query/json/header or Telegram active chat."""
    raw = None
    if check_form:
        raw = request.form.get("user_id")
    if not raw and prefer_data and isinstance(data, dict):
        raw = data.get("user_id")
    if not raw:
        raw = request.args.get("user_id")
    if not raw and not prefer_data and isinstance(data, dict):
        raw = data.get("user_id")
    if not raw and check_header:
        raw = request.headers.get("X-User-Id")

    if raw is not None:
        cleaned = str(raw).strip()
        if cleaned and (not skip_default or cleaned != "default"):
            return cleaned

    active_cid = get_active_chat_id()
    if active_cid is not None and active_cid != "":
        return str(active_cid)
    return "default"


def json_no_cache(payload: dict, status_code: int = 200):
    """Build a JSON response with strict no-store cache headers."""
    resp = make_response(jsonify(payload), status_code)
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


def send_bytes_no_cache(
    raw_bytes: bytes,
    filename: str,
    mimetype: str,
    as_attachment: bool = False,
):
    """Send in-memory bytes as a Flask response with no-store cache headers."""
    resp = make_response(
        send_file(
            io.BytesIO(raw_bytes),
            as_attachment=as_attachment,
            download_name=filename,
            mimetype=mimetype,
        )
    )
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp.headers["Pragma"] = "no-cache"
    return resp


def is_within_dir(base_dir: Path, target: Path) -> bool:
    """Return True if resolved target path stays inside resolved base_dir."""
    try:
        return target.resolve().is_relative_to(base_dir.resolve())
    except Exception:
        return False
