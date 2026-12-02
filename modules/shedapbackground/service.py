"""
Service engine untuk SHEDAPBACKGROUND.
Menjalankan inferensi AI segmentasi objek dan penghapusan background berbasis ONNX Runtime.
Terisolasi, bebas dari side-effects terhadap aplikasi lain.
"""

import io
import os
import re
import time
import uuid
import logging
import threading
from pathlib import Path
from typing import Optional, Tuple, Dict, Any

import numpy as np
from PIL import Image, ImageOps, ImageColor

import onnxruntime as ort

from .constants import (
    MODELS_DIR,
    TEMP_DIR,
    SUPPORTED_EXTENSIONS,
    SUPPORTED_MIME_TYPES,
    MAX_FILE_SIZE_BYTES,
    MIN_IMAGE_DIMENSION,
    MAX_IMAGE_DIMENSION,
    TEMP_FILE_MAX_AGE_SECONDS,
    MODEL_SPECS,
    DEFAULT_MODEL_ID,
)

logger = logging.getLogger("shedapbackground")
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter("[%(asctime)s] [%(levelname)s] [SHEDAPBACKGROUND] %(message)s")
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)

# Thread lock dan cache untuk ONNX InferenceSession
_session_lock = threading.Lock()
_loaded_sessions: Dict[str, ort.InferenceSession] = {}


def ensure_directories() -> None:
    """Memastikan direktori cache dan temporary tersedia."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)


def get_available_models_status() -> Dict[str, Any]:
    """Mengembalikan status ketersediaan model di server."""
    ensure_directories()
    result = {}
    for model_id, spec in MODEL_SPECS.items():
        model_path = MODELS_DIR / spec["filename"]
        exists = model_path.exists()
        size_bytes = model_path.stat().st_size if exists else 0
        min_bytes = spec.get("min_bytes", 1024 * 1024)
        is_ready = exists and size_bytes >= min_bytes
        result[model_id] = {
            "id": model_id,
            "name": spec["name"],
            "description": spec["description"],
            "ready": is_ready,
            "size_bytes": size_bytes,
            "size_mb": round(size_bytes / (1024 * 1024), 2),
            "is_loaded": model_id in _loaded_sessions,
        }
    return result


def get_onnx_session(model_id: str = DEFAULT_MODEL_ID) -> ort.InferenceSession:
    """
    Memuat atau mengambil session ONNX Runtime yang sudah dicache.
    Thread-safe dan menggunakan CPUExecutionProvider yang terisolasi.
    """
    if model_id not in MODEL_SPECS:
        model_id = DEFAULT_MODEL_ID

    spec = MODEL_SPECS[model_id]
    model_path = MODELS_DIR / spec["filename"]
    min_bytes = spec.get("min_bytes", 1024 * 1024)

    if not model_path.exists() or model_path.stat().st_size < min_bytes:
        # Jika model yang diminta belum siap (misal u2net besar belum selesai download),
        # cek apakah default model (u2netp) tersedia
        fallback_spec = MODEL_SPECS[DEFAULT_MODEL_ID]
        fallback_path = MODELS_DIR / fallback_spec["filename"]
        if fallback_path.exists() and fallback_path.stat().st_size >= fallback_spec.get("min_bytes", 1024 * 1024):
            logger.warning(f"Model '{model_id}' belum siap, menggunakan fallback '{DEFAULT_MODEL_ID}'")
            model_id = DEFAULT_MODEL_ID
            spec = MODEL_SPECS[DEFAULT_MODEL_ID]
            model_path = fallback_path
        else:
            raise FileNotFoundError(
                f"Model AI '{spec['filename']}' belum terpasang di {MODELS_DIR}. "
                f"Pastikan berkas model telah diunduh ke direktori tersebut."
            )

    with _session_lock:
        if model_id in _loaded_sessions:
            return _loaded_sessions[model_id]

        logger.info(f"Memuat model ONNX '{spec['filename']}' ke memori...")
        sess_options = ort.SessionOptions()
        sess_options.intra_op_num_threads = max(1, min(4, os.cpu_count() or 2))
        sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

        session = ort.InferenceSession(
            str(model_path),
            sess_options,
            providers=["CPUExecutionProvider"]
        )
        _loaded_sessions[model_id] = session
        logger.info(f"Model '{spec['name']}' berhasil dimuat ke ONNX Runtime.")
        return session


def validate_image_file(file_bytes: bytes, filename: str = "") -> Tuple[Image.Image, str]:
    """
    Validasi keamanan dan integritas berkas gambar yang diunggah.
    Memeriksa:
    1. Ukuran berkas (tidak boleh 0 dan tidak boleh melebihi batas).
    2. Format berkas (Magic bytes PIL).
    3. Ekstensi berkas.
    4. Dimensi gambar (mencegah decompression bomb).
    5. Transpose orientasi EXIF jika ada.
    """
    if not file_bytes or len(file_bytes) == 0:
        raise ValueError("Berkas yang diunggah kosong (0 bytes).")

    if len(file_bytes) > MAX_FILE_SIZE_BYTES:
        max_mb = MAX_FILE_SIZE_BYTES // (1024 * 1024)
        raise ValueError(f"Ukuran berkas melebihi batas maksimum {max_mb} MB.")

    if filename:
        ext = Path(filename).suffix.lower()
        if ext and ext not in SUPPORTED_EXTENSIONS:
            allowed = ", ".join(sorted(SUPPORTED_EXTENSIONS))
            raise ValueError(f"Ekstensi '{ext}' tidak didukung. Format didukung: {allowed}")

    try:
        # Buka dan validasi header
        img_buffer = io.BytesIO(file_bytes)
        img = Image.open(img_buffer)
        detected_format = (img.format or "").upper()
        if detected_format == "MPO":
            detected_format = "JPEG"
        if detected_format not in {"JPEG", "JPG", "PNG", "WEBP", "BMP"}:
            raise ValueError(f"Format gambar '{detected_format}' tidak didukung.")

        # Normalisasi orientasi EXIF kamera jika ada SEBELUM kalkulasi dimensi & downsample
        try:
            transposed = ImageOps.exif_transpose(img)
            if transposed is not None:
                img = transposed
        except Exception:
            pass

        # Konversi warna CMYK ke RGB untuk mencegah efek warna terbalik / negatif
        if img.mode == "CMYK":
            img = img.convert("RGB")

        # Proteksi dimensi ekstrem & auto-downsample untuk foto kamera resolusi tinggi
        width, height = img.size
        if width < MIN_IMAGE_DIMENSION or height < MIN_IMAGE_DIMENSION:
            raise ValueError(f"Dimensi gambar terlalu kecil ({width}x{height}px). Minimal {MIN_IMAGE_DIMENSION}px.")
        if width > MAX_IMAGE_DIMENSION or height > MAX_IMAGE_DIMENSION:
            logger.info(f"Gambar resolusi tinggi ({width}x{height}px) di-downsample ke batas {MAX_IMAGE_DIMENSION}px.")
            img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)

        # Baca seluruh data pixel ke memori untuk memastikan berkas tidak korup
        img.load()

        return img, detected_format

    except Exception as e:
        if isinstance(e, ValueError):
            raise
        raise ValueError(f"Berkas gambar tidak valid atau rusak: {str(e)}")


def preprocess_image_tensor(img: Image.Image, input_size: Tuple[int, int] = (320, 320)) -> np.ndarray:
    """
    Mengubah gambar PIL RGB menjadi tensor input float32 ter-normalisasi (1, 3, H, W).
    Menggunakan standard ImageNet mean & std sesuai arsitektur U2Net.
    Menghindari konversi kasar RGBA ke RGB yang mengubah transparansi menjadi hitam pekat.
    """
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.convert("RGBA").split()[3])
        rgb_img = bg
    else:
        rgb_img = img.convert("RGB")

    resized = rgb_img.resize(input_size, Image.Resampling.BILINEAR)

    # Konversi ke float32 dan skala 0.0 - 1.0
    arr = np.array(resized, dtype=np.float32) / 255.0

    # Normalisasi mean & std
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    arr = (arr - mean) / std

    # Transpose dari (H, W, C) ke (C, H, W)
    arr = arr.transpose((2, 0, 1))

    # Tambahkan batch dimension (1, C, H, W)
    return np.expand_dims(arr, axis=0)


def postprocess_alpha_mask(
    raw_pred: np.ndarray,
    original_size: Tuple[int, int],
    smooth_edges: bool = True
) -> Image.Image:
    """
    Mengolah raw prediction tensor dari model menjadi alpha mask PIL resolusi penuh.
    Menghasilkan tepi bersih tanpa halo putih dan gradasi transparansi halus.
    """
    orig_w, orig_h = original_size

    # Ambil 2D matrix
    if raw_pred.ndim == 4:
        pred_2d = raw_pred[0, 0, :, :]
    elif raw_pred.ndim == 3:
        pred_2d = raw_pred[0, :, :]
    else:
        pred_2d = raw_pred

    # Min-max normalization ke rentang 0.0 - 1.0
    # Hindari amplifikasi noise jika tidak ada objek signifikan (diff sangat kecil)
    p_min = float(pred_2d.min())
    p_max = float(pred_2d.max())
    diff = p_max - p_min
    if diff > 0.05:
        norm_mask = (pred_2d - p_min) / diff
    else:
        norm_mask = np.clip(pred_2d, 0.0, 1.0)

    # Konversi ke uint8 0 - 255
    mask_uint8 = (norm_mask * 255.0).clip(0, 255).astype(np.uint8)

    # Ubah menjadi PIL Image Grayscale
    mask_img = Image.fromarray(mask_uint8, mode="L")

    # Resize kembali ke dimensi asli menggunakan BILINEAR untuk anti-aliasing halus
    mask_full = mask_img.resize((orig_w, orig_h), Image.Resampling.BILINEAR)

    return mask_full


def remove_background(
    img: Image.Image,
    model_id: str = DEFAULT_MODEL_ID
) -> Tuple[Image.Image, Image.Image, float]:
    """
    Eksekusi penuh AI Background Removal:
    1. Preprocessing gambar.
    2. ONNX Runtime inference.
    3. Postprocessing alpha mask.
    4. Penerapan alpha channel ke gambar asli.
    Mengembalikan: (transparent_rgba_image, mask_grayscale_image, duration_seconds)
    """
    t0 = time.time()
    orig_w, orig_h = img.size

    session = get_onnx_session(model_id)
    input_name = session.get_inputs()[0].name

    # 1. Preprocess
    input_tensor = preprocess_image_tensor(img, (320, 320))

    # 2. Inference
    outputs = session.run(None, {input_name: input_tensor})

    # Output pertama (d0) adalah fused salient mask utama
    primary_mask_tensor = outputs[0]

    # 3. Postprocess
    mask_image = postprocess_alpha_mask(primary_mask_tensor, (orig_w, orig_h))

    # 4. Terapkan alpha channel secara presisi
    rgba_result = img.convert("RGBA")
    has_orig_transparency = "A" in img.getbands() or (img.mode == "P" and "transparency" in img.info) or img.mode == "LA"
    if has_orig_transparency:
        orig_alpha = np.array(rgba_result.getchannel("A"), dtype=np.float32) / 255.0
        ai_alpha = np.array(mask_image, dtype=np.float32) / 255.0
        combined_alpha = np.clip(orig_alpha * ai_alpha * 255.0, 0, 255).astype(np.uint8)
        final_mask = Image.fromarray(combined_alpha, mode="L")
    else:
        final_mask = mask_image

    rgba_result.putalpha(final_mask)

    duration = time.time() - t0
    logger.info(f"Selesai hapus background ({orig_w}x{orig_h}px) via model '{model_id}' dalam {duration:.3f}s")

    return rgba_result, mask_image, duration


def create_composite_image(
    foreground_rgba: Image.Image,
    bg_type: str = "transparent",
    bg_color_hex: str = "#FFFFFF",
    bg_image: Optional[Image.Image] = None,
    output_format: str = "PNG",
    jpeg_quality: int = 95,
    bg_color: Optional[str] = None,
) -> Tuple[bytes, str]:
    """
    Membuat hasil komposit gambar:
    - bg_type = 'transparent': Menyimpan RGBA transparan asli dalam format PNG atau WEBP.
    - bg_type = 'color': Mengaplikasikan warna latar belakang solid (RGB).
    - bg_type = 'image': Mengaplikasikan gambar latar belakang lain dengan cover fit.
    Mengembalikan: (bytes_data, mime_type)
    """
    if bg_color is not None:
        bg_color_hex = bg_color

    orig_w, orig_h = foreground_rgba.size

    # Pastikan foreground adalah RGBA
    fg = foreground_rgba.convert("RGBA")
    alpha_mask = fg.split()[3]

    output_format = output_format.upper()
    if output_format not in {"PNG", "JPEG", "JPG", "WEBP"}:
        output_format = "PNG"

    if bg_type == "transparent":
        # Format transparan: PNG atau WEBP
        if output_format in {"JPEG", "JPG"}:
            output_format = "PNG"  # JPEG tidak mendukung transparansi!
        
        buf = io.BytesIO()
        if output_format == "WEBP":
            fg.save(buf, format="WEBP", lossless=True)
            mime = "image/webp"
        else:
            fg.save(buf, format="PNG", optimize=True)
            mime = "image/png"
        return buf.getvalue(), mime

    elif bg_type == "color":
        # Parsing warna solid
        hex_clean = bg_color_hex.strip()
        if not hex_clean.startswith("#"):
            hex_clean = "#" + hex_clean
        
        try:
            c = ImageColor.getrgb(hex_clean)
            if len(c) == 3:
                rgba_color = c + (255,)
            elif len(c) == 4:
                rgba_color = c
            else:
                rgba_color = (255, 255, 255, 255)
        except Exception:
            rgba_color = (255, 255, 255, 255)

        # Buat canvas latar belakang
        canvas = Image.new("RGBA", (orig_w, orig_h), rgba_color)
        # Tempel foreground di atas canvas dengan true Porter-Duff alpha compositing
        canvas = Image.alpha_composite(canvas, fg)

        buf = io.BytesIO()
        if output_format in {"JPEG", "JPG"}:
            rgb_canvas = canvas.convert("RGB")
            rgb_canvas.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
            mime = "image/jpeg"
        elif output_format == "WEBP":
            canvas.save(buf, format="WEBP", quality=jpeg_quality)
            mime = "image/webp"
        else:
            canvas.save(buf, format="PNG", optimize=True)
            mime = "image/png"
        return buf.getvalue(), mime

    elif bg_type == "image" and bg_image is not None:
        # Resize dan cover background image ke dimensi foreground
        bg_prepared = ImageOps.fit(bg_image.convert("RGBA"), (orig_w, orig_h), Image.Resampling.LANCZOS)
        # Tempel foreground dengan true Porter-Duff alpha compositing
        canvas = Image.alpha_composite(bg_prepared, fg)

        buf = io.BytesIO()
        if output_format in {"JPEG", "JPG"}:
            rgb_canvas = canvas.convert("RGB")
            rgb_canvas.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
            mime = "image/jpeg"
        elif output_format == "WEBP":
            canvas.save(buf, format="WEBP", quality=jpeg_quality)
            mime = "image/webp"
        else:
            canvas.save(buf, format="PNG", optimize=True)
            mime = "image/png"
        return buf.getvalue(), mime

    else:
        # Fallback ke transparan
        buf = io.BytesIO()
        fg.save(buf, format="PNG", optimize=True)
        return buf.getvalue(), "image/png"


def save_temp_result(image: Image.Image, prefix: str = "result") -> Tuple[str, Path]:
    """
    Menyimpan hasil ke direktori temporary dengan nama acak aman (UUID).
    Mengembalikan (file_id, file_path).
    """
    ensure_directories()
    file_id = f"sdb_{prefix}_{uuid.uuid4().hex[:12]}"
    file_path = TEMP_DIR / f"{file_id}.png"
    image.save(str(file_path), format="PNG", optimize=True)
    return file_id, file_path


def get_temp_file_path(filename_or_id: str) -> Optional[Path]:
    """
    Mengambil path file temporary dengan proteksi ketat Path Traversal.
    """
    ensure_directories()
    # Hanya izinkan karakter alfanumerik, underscore, dash, dan dot
    sanitized = re.sub(r"[^a-zA-Z0-9_\-\.]", "", Path(filename_or_id).name)
    if not sanitized:
        return None

    # Cek langsung jika sudah ada ekstensi dan berkas eksis
    direct_path = TEMP_DIR / sanitized
    if direct_path.exists() and direct_path.is_file():
        return direct_path

    # Jika file_id diberikan tanpa ekstensi atau belum ditemukan, cari dengan ekstensi yang didukung
    for ext in [".png", ".jpg", ".jpeg", ".webp", ".bmp"]:
        candidate = TEMP_DIR / f"{sanitized}{ext}"
        if candidate.exists() and candidate.is_file():
            return candidate

    return None


def cleanup_temp_files(max_age_seconds: int = TEMP_FILE_MAX_AGE_SECONDS) -> int:
    """
    Menghapus berkas temporary yang sudah melewati batas usia.
    Mengembalikan jumlah berkas yang dihapus.
    """
    ensure_directories()
    now = time.time()
    deleted_count = 0
    try:
        for p in TEMP_DIR.glob("sdb_*"):
            try:
                if p.is_file() and (now - p.stat().st_mtime) > max_age_seconds:
                    p.unlink(missing_ok=True)
                    deleted_count += 1
            except Exception:
                pass
    except Exception as e:
        logger.warning(f"Error saat pembersihan temp shedapbackground: {e}")
    return deleted_count
