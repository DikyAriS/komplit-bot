"""
SHEDAPBACKGROUND (AI Background Remover Studio) Blueprint.
"""
import base64
import threading
import urllib.parse
import uuid
from pathlib import Path

from flask import Blueprint, jsonify, request, send_file

from config import BASE_DIR
from routes.common import get_logger

bp = Blueprint("shedapbackground", __name__)
logger = get_logger()

SHEDAPBACKGROUND_TEMP_DIR = BASE_DIR / "cache" / "shedapbackground_temp"


@bp.route("/api/shedapbackground/status", methods=["GET"])
def api_shedapbackground_status():
    """Mengembalikan status engine AI dan model yang tersedia."""
    try:
        from modules.shedapbackground import get_available_models_status as sdb_get_available_models_status

        models = sdb_get_available_models_status()
        return jsonify({"status": "ok", "models": models})
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error get status: {e}")
        return jsonify({"status": "error", "error": str(e)}), 500


@bp.route("/api/shedapbackground/remove", methods=["POST"])
def api_shedapbackground_remove():
    """Melakukan segmentasi objek via ONNX dan mengembalikan URL hasil PNG transparan."""
    if "file" not in request.files:
        return jsonify({"status": "error", "error": "Berkas gambar (file) tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file.filename:
        return jsonify({"status": "error", "error": "Nama berkas kosong."}), 400

    model_id = request.form.get("model", "u2netp")

    try:
        from modules.shedapbackground import (
            cleanup_temp_files as sdb_cleanup_temp_files,
            remove_background as sdb_remove_background,
            save_temp_result as sdb_save_temp_result,
            validate_image_file as sdb_validate_image_file,
        )

        threading.Thread(target=sdb_cleanup_temp_files, daemon=True).start()

        file_bytes = uploaded_file.read()
        img, _detected_fmt = sdb_validate_image_file(file_bytes, uploaded_file.filename)
        rgba_result, _mask_img, duration = sdb_remove_background(img, model_id=model_id)
        file_id, _saved_path = sdb_save_temp_result(rgba_result, prefix="cutout")

        return jsonify({
            "status": "success",
            "file_id": file_id,
            "image_url": f"/api/shedapbackground/result/{file_id}.png",
            "width": rgba_result.width,
            "height": rgba_result.height,
            "duration_seconds": round(duration, 3),
            "model_used": model_id,
        })
    except ValueError as val_err:
        return jsonify({"status": "error", "error": str(val_err)}), 400
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error saat memproses background: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal memproses gambar: {str(e)}"}), 500


@bp.route("/api/shedapbackground/result/<filename>", methods=["GET"])
def api_shedapbackground_get_result(filename):
    """Menyajikan berkas hasil gambar (PNG/JPG/WEBP) dengan proteksi Path Traversal."""
    from modules.shedapbackground import get_temp_file_path as sdb_get_temp_file_path

    file_path = sdb_get_temp_file_path(filename)
    if not file_path or not file_path.exists():
        return jsonify({"status": "error", "error": "Berkas hasil tidak ditemukan atau sudah kedaluwarsa."}), 404

    ext = file_path.suffix.lower()
    mime_map = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".bmp": "image/bmp",
    }
    mimetype = mime_map.get(ext, "image/png")
    as_attachment = request.args.get("download", "0") in ("1", "true", "yes")
    custom_name = request.args.get("name")
    download_name = custom_name.strip() if custom_name else file_path.name

    response = send_file(
        str(file_path),
        mimetype=mimetype,
        as_attachment=as_attachment,
        download_name=download_name,
    )
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response


@bp.route("/api/shedapbackground/save-download", methods=["POST"])
def api_shedapbackground_save_download():
    """Menyimpan gambar hasil komposit klien dan menghasilkan URL unduhan langsung."""
    if "file" not in request.files and "image_data" not in request.form:
        return jsonify({"status": "error", "error": "Tidak ada data berkas yang dikirim."}), 400

    filename = request.form.get("filename", "foto_photoroom_nobg.png")
    clean_filename = Path(filename).name
    ext = Path(clean_filename).suffix.lower() or ".png"
    if ext not in [".png", ".jpg", ".jpeg", ".webp"]:
        ext = ".png"

    file_id = f"sdb_dl_{uuid.uuid4().hex[:12]}{ext}"
    SHEDAPBACKGROUND_TEMP_DIR.mkdir(parents=True, exist_ok=True)
    save_path = SHEDAPBACKGROUND_TEMP_DIR / file_id

    try:
        if "file" in request.files:
            uploaded = request.files["file"]
            uploaded.save(str(save_path))
        elif "image_data" in request.form:
            data_url = request.form["image_data"]
            if "," in data_url:
                data_url = data_url.split(",", 1)[1]
            data_url += "=" * (-len(data_url) % 4)
            raw_bytes = base64.b64decode(data_url)
            with open(save_path, "wb") as f:
                f.write(raw_bytes)

        host_url = request.host_url.rstrip("/")
        encoded_name = urllib.parse.quote(clean_filename)
        download_url = f"/api/shedapbackground/result/{file_id}?download=1&name={encoded_name}"
        full_url = f"{host_url}{download_url}"

        return jsonify({
            "status": "success",
            "file_id": file_id,
            "filename": clean_filename,
            "download_url": download_url,
            "full_download_url": full_url,
        })
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error save-download: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal menyimpan berkas unduhan: {str(e)}"}), 500


@bp.route("/api/shedapbackground/composite", methods=["POST"])
def api_shedapbackground_composite():
    """Menghasilkan gambar komposit sisi server (warna solid atau gambar latar)."""
    file_id = request.form.get("file_id")
    if not file_id:
        return jsonify({"status": "error", "error": "file_id wajib disertakan."}), 400

    from modules.shedapbackground import (
        create_composite_image as sdb_create_composite_image,
        get_temp_file_path as sdb_get_temp_file_path,
        validate_image_file as sdb_validate_image_file,
    )

    file_path = sdb_get_temp_file_path(file_id)
    if not file_path or not file_path.exists():
        return jsonify({"status": "error", "error": "Berkas asal tidak ditemukan."}), 404

    bg_type = request.form.get("bg_type", "transparent")
    bg_color = request.form.get("bg_color", "#FFFFFF")
    output_format = request.form.get("format", "PNG").upper()

    try:
        from PIL import Image

        fg_img = Image.open(str(file_path))

        bg_img = None
        if bg_type == "image" and "bg_image" in request.files:
            bg_bytes = request.files["bg_image"].read()
            bg_img, _ = sdb_validate_image_file(bg_bytes)

        comp_bytes, mime = sdb_create_composite_image(
            fg_img,
            bg_type=bg_type,
            bg_color_hex=bg_color,
            bg_image=bg_img,
            output_format=output_format,
        )

        ext = "jpg" if output_format in ["JPG", "JPEG"] else output_format.lower()
        comp_file_id = f"sdb_comp_{uuid.uuid4().hex[:12]}"
        SHEDAPBACKGROUND_TEMP_DIR.mkdir(parents=True, exist_ok=True)
        comp_path = SHEDAPBACKGROUND_TEMP_DIR / f"{comp_file_id}.{ext}"
        with open(comp_path, "wb") as f:
            f.write(comp_bytes)

        return jsonify({
            "status": "success",
            "file_id": comp_file_id,
            "image_url": f"/api/shedapbackground/result/{comp_file_id}.{ext}",
            "mime_type": mime,
        })
    except Exception as e:
        logger.error(f"[SHEDAPBACKGROUND] Error composite: {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal membuat komposit: {str(e)}"}), 500
