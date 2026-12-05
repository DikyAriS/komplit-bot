"""
Shedap Transkrip Blueprint: Editorial Audio Studio & Whisper STT REST Endpoints.
"""
import io
import os
import re
import threading
import urllib.parse
import uuid
from pathlib import Path
from typing import Optional

from flask import Blueprint, jsonify, request, send_file, send_from_directory

from modules.transcribe.constants import (
    SUPPORTED_EXTENSIONS,
    SUPPORTED_LANGUAGES,
    TRANSCRIBE_TEMP_DIR,
    WHISPER_MODE_CONFIG,
)
from routes.common import get_logger, is_within_dir

bp = Blueprint("transcribe", __name__)
logger = get_logger()


@bp.route("/api/transcribe/job/<job_id>", methods=["GET"])
def api_transcribe_job_status(job_id):
    """Mengecek status dan kemajuan proses transkripsi async."""
    from modules.transcribe.service import get_transcribe_job

    job = get_transcribe_job(job_id)
    if not job:
        return jsonify({"status": "error", "error": "Job transkripsi tidak ditemukan atau sudah kedaluwarsa."}), 404
    return jsonify(job)


@bp.route("/api/transcribe/upload", methods=["POST"])
def api_transcribe_upload():
    """Unggah berkas audio/video, ekstrak audio via FFmpeg, dan transkripsi via faster-whisper."""
    if "file" not in request.files:
        return jsonify({"status": "error", "error": "Berkas media (file) tidak ditemukan dalam request."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file.filename:
        return jsonify({"status": "error", "error": "Nama berkas kosong."}), 400

    from modules.transcribe.service import (
        cleanup_transcribe_temp,
        create_transcribe_job,
        extract_audio_with_ffmpeg,
        perform_transcription,
        run_async_transcribe_upload_job,
    )

    cleanup_transcribe_temp()

    filename = uploaded_file.filename
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        supported_str = ", ".join(sorted(e.replace(".", "").upper() for e in SUPPORTED_EXTENSIONS))
        return jsonify({
            "status": "error",
            "error": f"Format berkas '{ext}' tidak didukung. Format didukung: {supported_str}.",
        }), 400

    uploaded_file.seek(0, os.SEEK_END)
    file_length = uploaded_file.tell()
    uploaded_file.seek(0)

    if file_length == 0:
        return jsonify({"status": "error", "error": "Berkas yang diunggah kosong (0 bytes)."}), 400
    if file_length > 150 * 1024 * 1024:
        return jsonify({"status": "error", "error": "Ukuran berkas melebihi batas maksimal 150 MB."}), 400

    lang = request.form.get("language", "auto")
    include_tc_raw = request.form.get("timecode", "true").lower()
    include_timecode = include_tc_raw in ["true", "1", "yes"]
    mode = request.form.get("mode", "cepat").lower()
    enhance = request.form.get("enhance", "false").lower() in ["true", "1", "yes"]
    translate = request.form.get("translate", "false").lower() in ["true", "1", "yes"]
    diarize = request.form.get("diarize", "false").lower() in ["true", "1", "yes"]
    is_async = request.form.get("async", "").lower() in ["true", "1", "yes"]

    TRANSCRIBE_TEMP_DIR.mkdir(parents=True, exist_ok=True)
    temp_input_path = TRANSCRIBE_TEMP_DIR / f"upload_{uuid.uuid4().hex[:10]}{ext}"
    try:
        uploaded_file.save(str(temp_input_path))
    except Exception as save_err:
        return jsonify({"status": "error", "error": f"Gagal menyimpan berkas di server: {save_err}"}), 500

    if is_async:
        job_id = create_transcribe_job("Menyimpan berkas media...", "Mempersiapkan ekstraksi audio...")
        t = threading.Thread(
            target=run_async_transcribe_upload_job,
            args=(job_id, temp_input_path, filename, lang, include_timecode, mode, enhance, translate, diarize),
            daemon=True,
        )
        t.start()
        return jsonify({
            "status": "processing",
            "job_id": job_id,
            "progress": 5,
            "stage": "Berkas diterima, memulai proses transkripsi...",
        })

    extracted_audio_path: Optional[Path] = None
    try:
        extracted_audio_path = extract_audio_with_ffmpeg(temp_input_path, enhance=enhance)
        result = perform_transcription(
            audio_path=extracted_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
        )
        result["media_title"] = Path(filename).stem
        if extracted_audio_path and extracted_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{extracted_audio_path.name}"

        return jsonify(result)
    except ValueError as ve:
        return jsonify({"status": "error", "error": str(ve)}), 400
    except Exception as e:
        logger.error(f"Gagal saat proses /api/transcribe/upload: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500
    finally:
        if temp_input_path.exists():
            temp_input_path.unlink(missing_ok=True)


@bp.route("/api/transcribe/link", methods=["POST"])
def api_transcribe_link():
    """Unduh audio dari tautan universal via yt-dlp dan transkripsi via faster-whisper."""
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"status": "error", "error": "URL tautan media wajib diisi."}), 400

    match = re.search(r"https?://[^\s]+", url)
    if match:
        url = match.group(0).rstrip(").,]>\"'")
    elif not (url.startswith("http://") or url.startswith("https://")):
        url = f"https://{url}"

    lang = data.get("language", "auto")
    include_timecode = bool(data.get("timecode", True))
    mode = (data.get("mode") or "cepat").lower()
    enhance = bool(data.get("enhance", False))
    translate = bool(data.get("translate", False))
    diarize = bool(data.get("diarize", False))
    is_async = bool(data.get("async", False)) or request.form.get("async", "").lower() in ["true", "1", "yes"]

    from modules.transcribe.service import (
        create_transcribe_job,
        download_audio_from_url,
        perform_transcription,
        run_async_transcribe_link_job,
    )

    if is_async:
        job_id = create_transcribe_job("Mengunduh media...", "Mengambil audio dari tautan...")
        t = threading.Thread(
            target=run_async_transcribe_link_job,
            args=(job_id, url, lang, include_timecode, mode, enhance, translate, diarize),
            daemon=True,
        )
        t.start()
        return jsonify({
            "status": "processing",
            "job_id": job_id,
            "progress": 5,
            "stage": "Tautan diterima, memulai unduhan audio...",
        })

    downloaded_audio_path: Optional[Path] = None
    try:
        downloaded_audio_path, metadata = download_audio_from_url(url, enhance=enhance)
        result = perform_transcription(
            audio_path=downloaded_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
        )
        if metadata:
            result["media_title"] = metadata.get("title", "")
            result["media_platform"] = metadata.get("platform", "")

        if downloaded_audio_path and downloaded_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{downloaded_audio_path.name}"

        return jsonify(result)
    except ValueError as ve:
        return jsonify({"status": "error", "error": str(ve)}), 400
    except Exception as e:
        logger.error(f"Gagal saat proses /api/transcribe/link: {e}", exc_info=True)
        return jsonify({"status": "error", "error": str(e)}), 500


@bp.route("/api/transcribe/audio/<filename>", methods=["GET"])
def api_transcribe_audio(filename):
    """Menyajikan streaming audio hasil transkrip dengan byte-range (HTTP 206)."""
    clean_name = os.path.basename(filename)
    target = TRANSCRIBE_TEMP_DIR / clean_name
    if is_within_dir(TRANSCRIBE_TEMP_DIR, target) and target.exists() and target.is_file():
        return send_from_directory(
            str(TRANSCRIBE_TEMP_DIR),
            clean_name,
            conditional=True,
            mimetype="audio/mpeg",
        )
    return jsonify({"status": "error", "error": "Berkas audio tidak ditemukan."}), 404


@bp.route("/api/transcribe/languages", methods=["GET"])
def api_transcribe_languages():
    """Mengembalikan daftar bahasa yang didukung oleh Shedap Transcribe."""
    return jsonify({
        "status": "ok",
        "languages": SUPPORTED_LANGUAGES,
    })


@bp.route("/api/transcribe/status", methods=["GET"])
def api_transcribe_status():
    """Mengembalikan status kesiapan engine transkripsi dan konfigurasi ketiga mode."""
    return jsonify({
        "status": "ok",
        "engine": "faster-whisper",
        "device": "cpu",
        "compute_type": "int8",
        "modes": {
            k: {
                "model_name": v["model_name"],
                "model_label": v["model_label"],
                "label": v["label"],
                "badge": v["badge"],
                "description": v["description"],
            }
            for k, v in WHISPER_MODE_CONFIG.items()
        },
    })


@bp.route("/api/transcribe/export", methods=["POST"])
def api_transcribe_export():
    """Menghasilkan berkas ekspor transkrip dalam 7 format (.txt, .docx, .pdf, .srt, .vtt, .json, .csv)."""
    payload = request.get_json(silent=True) or {}
    fmt = (payload.get("format") or "txt").strip().lower().replace(".", "")
    title = payload.get("media_title") or payload.get("title") or "transkrip"
    safe_title = re.sub(r"[^\w\-.]", "_", title).strip("_")[:40] or "transkrip"
    is_prepare = request.args.get("prepare") == "1"

    from modules.transcribe.export import (
        generate_csv_export,
        generate_docx_export,
        generate_json_export,
        generate_pdf_export,
        generate_srt_export,
        generate_txt_export,
        generate_vtt_export,
    )
    from modules.transcribe.service import cleanup_transcribe_temp

    try:
        filename = f"{safe_title}_transkrip.{fmt}"

        if fmt == "docx":
            buf = generate_docx_export(payload)
            content_bytes = buf.getvalue()
            mimetype = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        elif fmt == "pdf":
            buf = generate_pdf_export(payload)
            content_bytes = buf.getvalue()
            mimetype = "application/pdf"
        elif fmt == "csv":
            csv_str = generate_csv_export(payload)
            content_bytes = csv_str.encode("utf-8-sig")
            mimetype = "text/csv; charset=utf-8"
        elif fmt == "srt":
            srt_str = generate_srt_export(payload)
            content_bytes = srt_str.encode("utf-8")
            mimetype = "application/x-subrip; charset=utf-8"
        elif fmt == "vtt":
            vtt_str = generate_vtt_export(payload)
            content_bytes = vtt_str.encode("utf-8")
            mimetype = "text/vtt; charset=utf-8"
        elif fmt == "json":
            json_str = generate_json_export(payload)
            content_bytes = json_str.encode("utf-8")
            mimetype = "application/json; charset=utf-8"
        else:
            txt_str = generate_txt_export(payload, include_header=bool(payload.get("header", False)))
            content_bytes = txt_str.encode("utf-8")
            mimetype = "text/plain; charset=utf-8"

        if is_prepare:
            cleanup_transcribe_temp()
            TRANSCRIBE_TEMP_DIR.mkdir(parents=True, exist_ok=True)
            token = uuid.uuid4().hex[:10]
            saved_filename = f"export_{safe_title}_{token}.{fmt}"
            target_path = TRANSCRIBE_TEMP_DIR / saved_filename
            with open(target_path, "wb") as f_out:
                f_out.write(content_bytes)

            encoded_name = urllib.parse.quote(filename)
            download_url = f"/api/transcribe/download/{saved_filename}?name={encoded_name}"

            return jsonify({
                "status": "success",
                "format": fmt,
                "filename": filename,
                "download_url": download_url,
                "size_bytes": len(content_bytes),
            })

        buf = io.BytesIO(content_bytes)
        return send_file(
            buf,
            as_attachment=True,
            download_name=filename,
            mimetype=mimetype,
        )

    except Exception as e:
        logger.error(f"Gagal saat ekspor transkrip format '{fmt}': {e}", exc_info=True)
        return jsonify({"status": "error", "error": f"Gagal menghasilkan format {fmt.upper()}: {str(e)}"}), 500


@bp.route("/api/transcribe/download/<filename>", methods=["GET"])
def api_transcribe_download_file(filename):
    """Menyajikan berkas hasil ekspor transkripsi untuk diunduh langsung."""
    clean_name = os.path.basename(filename)
    target = TRANSCRIBE_TEMP_DIR / clean_name
    if is_within_dir(TRANSCRIBE_TEMP_DIR, target) and target.exists() and target.is_file():
        custom_name = request.args.get("name")
        download_name = custom_name.strip() if custom_name else clean_name
        return send_from_directory(
            str(TRANSCRIBE_TEMP_DIR),
            clean_name,
            as_attachment=True,
            download_name=download_name,
            conditional=True,
        )
    return jsonify({"status": "error", "error": "Berkas transkrip tidak ditemukan atau sudah kedaluwarsa."}), 404
