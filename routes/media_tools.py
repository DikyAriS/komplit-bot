"""
Media Tools Blueprint: Converter, Compressor, Universal Downloader, and File Serving.
"""
import re
import time
from pathlib import Path

from flask import Blueprint, jsonify, request, send_from_directory

from config import DOWNLOAD_DIR
from routes.common import get_logger, is_within_dir

bp = Blueprint("media_tools", __name__)
logger = get_logger()

CONVERTER_TEMP_DIR = DOWNLOAD_DIR / "converter_temp"
COMPRESSOR_TEMP_DIR = DOWNLOAD_DIR / "compressor_temp"
DOWNLOADER_DIR = DOWNLOAD_DIR / "downloader"


@bp.route("/api/convert", methods=["POST"])
def api_convert():
    """Universal File Transcoder endpoint."""
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "Field 'file' tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"status": "error", "message": "Tidak ada berkas yang dipilih."}), 400

    target_format = request.form.get("target_format", "").strip().lower().replace(".", "")
    if not target_format:
        return jsonify({"status": "error", "message": "Parameter 'target_format' wajib diisi."}), 400

    from modules.converter.service import cleanup_temp_files, perform_conversion_sync

    CONVERTER_TEMP_DIR.mkdir(parents=True, exist_ok=True)
    original_name = uploaded_file.filename
    raw_stem = Path(original_name).stem
    clean_stem = re.sub(r"[^\w\-.]", "_", raw_stem).strip("_")[:50] or "document"
    src_ext = Path(original_name).suffix.lower()
    timestamp = int(time.time() * 1000)

    temp_input_filename = f"{clean_stem}_{timestamp}{src_ext}"
    temp_input_path = CONVERTER_TEMP_DIR / temp_input_filename

    logger.info(f"Menerima upload berkas untuk konversi: '{original_name}' -> '.{target_format}'")

    try:
        uploaded_file.save(str(temp_input_path))

        if not temp_input_path.exists() or temp_input_path.stat().st_size == 0:
            return jsonify({"status": "error", "message": "Berkas yang diunggah kosong (0 bytes)."}), 400

        success, output_path, message = perform_conversion_sync(str(temp_input_path), target_format)
        if not success or not output_path or not Path(output_path).exists():
            return jsonify({"status": "error", "message": message or "Gagal mengonversi berkas."}), 500

        out_file = Path(output_path)
        logger.info(f"Konversi berhasil: {out_file.name} ({out_file.stat().st_size} bytes)")

        return jsonify({
            "status": "success",
            "message": "Konversi berhasil! Berkas siap diunduh.",
            "filename": out_file.name,
            "original_filename": original_name,
            "target_format": target_format,
            "file_url": f"/file/{out_file.name}",
            "size_bytes": out_file.stat().st_size,
            "size_mb": round(out_file.stat().st_size / (1024 * 1024), 2),
        })

    except Exception as e:
        logger.error(f"Error pada /api/convert: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan sistem saat konversi: {str(e)}"}), 500
    finally:
        try:
            if temp_input_path.exists():
                temp_input_path.unlink()
        except Exception:
            pass
        try:
            cleanup_temp_files(max_age_seconds=3600)
        except Exception:
            pass


@bp.route("/api/compress", methods=["POST"])
def api_compress():
    """Universal File Compressor endpoint."""
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "Field 'file' tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"status": "error", "message": "Tidak ada berkas yang dipilih."}), 400

    level = request.form.get("level", "medium").strip().lower()
    valid_levels = ["lossless", "low", "medium", "high", "extreme", "ultra_low", "light", "balanced", "strong", "ultra"]
    if level not in valid_levels:
        level = "medium"

    options = {
        "convert_webp": request.form.get("convert_webp", "").lower() in ["true", "1", "yes"],
        "mute_audio": request.form.get("mute_audio", "").lower() in ["true", "1", "yes"],
        "target_resolution": request.form.get("target_resolution", "").strip() or None,
        "target_bitrate": request.form.get("target_bitrate", "").strip() or None,
        "to_mono": request.form.get("to_mono", "").lower() in ["true", "1", "yes"],
    }

    from modules.compressor.service import perform_compression_sync as perform_compression_sync_backend

    COMPRESSOR_TEMP_DIR.mkdir(parents=True, exist_ok=True)
    original_name = uploaded_file.filename
    clean_stem = re.sub(r"[^\w\-.]", "_", Path(original_name).stem)[:60]
    src_ext = Path(original_name).suffix.lower()
    timestamp = int(time.time())

    temp_input_filename = f"{clean_stem}_{timestamp}{src_ext}"
    temp_input_path = COMPRESSOR_TEMP_DIR / temp_input_filename

    logger.info(f"Menerima upload berkas untuk kompresi: '{original_name}' (level={level}, options={options})")

    try:
        uploaded_file.save(str(temp_input_path))

        success, output_path, meta = perform_compression_sync_backend(
            str(temp_input_path), level, options=options, original_filename=original_name
        )
        if not success or not output_path or not Path(output_path).exists():
            return jsonify({"status": "error", "message": meta.get("message", "Gagal mengompresi berkas.")}), 500

        logger.info(f"Kompresi berhasil: {meta.get('filename')} (Hemat {meta.get('saved_percent')})")
        return jsonify(meta)

    except Exception as e:
        logger.error(f"Error pada /api/compress: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan sistem saat kompresi: {str(e)}"}), 500
    finally:
        try:
            if temp_input_path.exists():
                temp_input_path.unlink()
        except Exception:
            pass


@bp.route("/file/<filename>", methods=["GET"])
def serve_downloaded_file(filename):
    """Menyajikan file audio, hasil konversi, kompresi, atau unduhan dengan dukungan Byte-Range 206."""
    file_path = DOWNLOAD_DIR / filename
    if is_within_dir(DOWNLOAD_DIR, file_path) and file_path.exists() and file_path.is_file():
        force_download = request.args.get("download", "0") == "1"
        return send_from_directory(
            str(DOWNLOAD_DIR),
            filename,
            as_attachment=force_download,
            download_name=filename,
            conditional=True,
        )

    conv_file_path = CONVERTER_TEMP_DIR / filename
    if is_within_dir(CONVERTER_TEMP_DIR, conv_file_path) and conv_file_path.exists() and conv_file_path.is_file():
        return send_from_directory(
            str(CONVERTER_TEMP_DIR),
            filename,
            as_attachment=True,
            download_name=filename,
            conditional=True,
        )

    comp_file_path = COMPRESSOR_TEMP_DIR / filename
    if is_within_dir(COMPRESSOR_TEMP_DIR, comp_file_path) and comp_file_path.exists() and comp_file_path.is_file():
        return send_from_directory(
            str(COMPRESSOR_TEMP_DIR),
            filename,
            as_attachment=True,
            download_name=filename,
            conditional=True,
        )

    down_file_path = DOWNLOADER_DIR / filename
    if is_within_dir(DOWNLOADER_DIR, down_file_path) and down_file_path.exists() and down_file_path.is_file():
        is_stream = request.args.get("stream", "0") == "1"
        custom_name = request.args.get("name")
        download_name = custom_name.strip() if custom_name else filename
        return send_from_directory(
            str(DOWNLOADER_DIR),
            filename,
            as_attachment=not is_stream,
            download_name=download_name,
            conditional=True,
        )

    return jsonify({"status": "error", "message": "File tidak ditemukan di server."}), 404


@bp.route("/api/downloader/detect", methods=["POST"])
def api_downloader_detect():
    """Mendeteksi platform media sosial dari URL link."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400
    from modules.downloader.service import detect_platform as downloader_detect_platform

    info = downloader_detect_platform(url)
    return jsonify({"status": "success", "platform": info})


@bp.route("/api/downloader/info", methods=["POST"])
def api_downloader_info():
    """Menganalisis link media sosial dan mengembalikan metadata serta pilihan format."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400
    try:
        from modules.downloader.service import extract_media_info_sync as downloader_extract_info

        info = downloader_extract_info(url)
        return jsonify(info)
    except ValueError as ve:
        return jsonify({"status": "error", "message": str(ve)}), 400
    except Exception as e:
        logger.error(f"Error pada /api/downloader/info: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Terjadi kesalahan saat memeriksa tautan: {str(e)[:120]}"}), 500


@bp.route("/api/downloader/download", methods=["POST"])
def api_downloader_download():
    """Memulai proses pengunduhan media sosial di latar belakang."""
    data = request.get_json(silent=True) or request.form
    url = data.get("url", "").strip() if data else ""
    if not url:
        return jsonify({"status": "error", "message": "Parameter 'url' wajib diisi."}), 400

    format_type = data.get("format_type", "mp4").strip().lower()
    quality = data.get("quality", "720p" if format_type == "mp4" else "320k").strip().lower()

    if format_type not in ["mp4", "mp3"]:
        return jsonify({"status": "error", "message": "Format harus 'mp4' atau 'mp3'."}), 400

    try:
        from modules.downloader.service import start_download_task as downloader_start_task

        task_id = downloader_start_task(url, format_type, quality)
        return jsonify({
            "status": "processing",
            "task_id": task_id,
            "message": "Pengunduhan sedang diproses di latar belakang.",
        })
    except Exception as e:
        logger.error(f"Error pada /api/downloader/download: {e}", exc_info=True)
        return jsonify({"status": "error", "message": f"Gagal memulai unduhan: {str(e)[:120]}"}), 500


@bp.route("/api/downloader/status/<task_id>", methods=["GET"])
def api_downloader_status(task_id):
    """Mengecek progres atau hasil pengunduhan berdasarkan task_id."""
    from modules.downloader.service import get_task_status as downloader_get_task_status

    status_data = downloader_get_task_status(task_id)
    if not status_data:
        return jsonify({"status": "error", "message": "Task ID tidak ditemukan atau telah kedaluwarsa."}), 404
    return jsonify(status_data)
