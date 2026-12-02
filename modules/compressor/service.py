import os
import re
import time
import shutil
import logging
import subprocess
import zipfile
import tempfile
from pathlib import Path
from typing import Tuple, Optional, Dict, Any
from PIL import Image, ImageOps, ImageSequence

from config import DOWNLOAD_DIR

logger = logging.getLogger(__name__)

# Direktori penyimpanan sementara berkas kompresor
COMPRESSOR_TEMP_DIR = DOWNLOAD_DIR / "compressor_temp"
COMPRESSOR_TEMP_DIR.mkdir(parents=True, exist_ok=True)


def cleanup_temp_files(max_age_seconds: int = 3600):
    """Menghapus berkas sementara kompresor yang lebih lama dari max_age_seconds."""
    now = time.time()
    try:
        for f in COMPRESSOR_TEMP_DIR.iterdir():
            if f.is_file():
                try:
                    if now - f.stat().st_mtime > max_age_seconds:
                        f.unlink()
                except Exception:
                    pass
    except Exception as e:
        logger.warning(f"Gagal melakukan cleanup_temp_files: {e}")


def format_bytes(size: int) -> str:
    """Format ukuran bita ke satuan yang mudah dibaca pengguna (B / KB / MB / GB)."""
    if size <= 0:
        return "0 B"
    elif size < 1024:
        return f"{size} B"
    elif size < 1024 * 1024:
        return f"{round(size / 1024, 1)} KB"
    elif size < 1024 * 1024 * 1024:
        return f"{round(size / (1024 * 1024), 2)} MB"
    else:
        return f"{round(size / (1024 * 1024 * 1024), 2)} GB"


# ==============================================================================
# 1. KOMPRESI GAMBAR (PILLOW + IMAGEMAGICK FALLBACK)
# ==============================================================================

def compress_image(
    input_path: str,
    output_path: str,
    level: str = "medium",
    convert_webp: bool = False,
    target_resolution: Optional[str] = None
) -> bool:
    """
    Mengompresi gambar (JPG, PNG, WEBP, BMP, GIF, TIFF, ICO, HEIC, HEIF, AVIF, SVG)
    dengan 5 tingkatan cerdas:
    - lossless: Kualitas 95 / WebP lossless, tanpa resize, preservasi orientasi EXIF & struktur.
    - low:      Kualitas 85, resize max 2560px, kualitas studio tinggi.
    - medium:   Kualitas 72, resize max 1920px (Full HD), seimbang optimal.
    - high:     Kualitas 54, resize max 1280px (HD), kuantisasi adaptif PNG (256 warna).
    - extreme:  Kualitas 38, resize max 960px, penghematan maksimal, kuantisasi PNG (128 warna).
    Mendukung penuh animasi GIF & WebP multi-frame, rasio aspek ekstrim (screenshot panjang),
    serta format modern HEIC/HEIF/AVIF/SVG melalui ImageMagick.
    """
    alias_map = {
        "ultra_low": "lossless",
        "minimal": "lossless",
        "light": "low",
        "balanced": "medium",
        "strong": "high",
        "ultra": "extreme",
        "max": "extreme"
    }
    level = alias_map.get(level.lower().strip(), level.lower().strip())
    if level not in ["lossless", "low", "medium", "high", "extreme"]:
        level = "medium"

    in_ext = Path(input_path).suffix.lower().replace(".", "")
    out_ext = Path(output_path).suffix.lower().replace(".", "")
    magick_bin = shutil.which("magick") or shutil.which("convert")

    # --- A. PENANGANAN FORMAT VECTOR SVG ---
    if in_ext == "svg":
        if out_ext == "svg" and not convert_webp:
            try:
                content = Path(input_path).read_text(encoding="utf-8", errors="ignore")
                # Minifikasi SVG: hapus komentar XML
                content = re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)
                # Rapikan spasi berlebih antar tag
                content = re.sub(r'>\s+<', '><', content)
                content = content.strip()
                Path(output_path).write_text(content, encoding="utf-8")
                return os.path.exists(output_path) and os.path.getsize(output_path) > 0
            except Exception as e:
                logger.warning(f"SVG text minification error: {e}")

        # Jika SVG dikonversi ke raster (WebP/PNG) via ImageMagick
        if magick_bin:
            try:
                res = subprocess.run([magick_bin, input_path, output_path], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
                if res.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                    return True
            except Exception as e:
                logger.warning(f"ImageMagick SVG rasterization error: {e}")

    # --- B. PENANGANAN FORMAT KHUSUS (HEIC / HEIF / AVIF) ---
    temp_decoded_png = None
    source_to_open = input_path

    if in_ext in ["heic", "heif", "avif"]:
        # Jika format output tetap heic/heif dan ImageMagick tersedia
        if out_ext in ["heic", "heif"] and not convert_webp and magick_bin:
            q_map = {"lossless": 92, "low": 85, "medium": 70, "high": 55, "extreme": 40}
            q = q_map.get(level, 70)
            try:
                res = subprocess.run([magick_bin, input_path, "-quality", str(q), output_path], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
                if res.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                    return True
            except Exception as e:
                logger.warning(f"ImageMagick direct HEIC error: {e}")

        # Dekode HEIC/HEIF/AVIF ke PNG temporer agar dapat diproses Pillow
        if magick_bin:
            try:
                with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp_f:
                    temp_decoded_png = tmp_f.name
                res = subprocess.run([magick_bin, input_path, temp_decoded_png], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
                if res.returncode == 0 and os.path.exists(temp_decoded_png) and os.path.getsize(temp_decoded_png) > 0:
                    source_to_open = temp_decoded_png
            except Exception as e:
                logger.warning(f"ImageMagick decode HEIC error: {e}")

    try:
        with Image.open(source_to_open) as raw_img:
            is_animated = getattr(raw_img, "is_animated", False) and getattr(raw_img, "n_frames", 1) > 1

            # Tentukan batasan resolusi maksimum
            max_dim = None
            if target_resolution:
                res_map = {"1080p": 1920, "720p": 1280, "480p": 854, "360p": 640}
                max_dim = res_map.get(target_resolution.lower())

            if max_dim is None:
                if level == "extreme":
                    max_dim = 960
                elif level == "high":
                    max_dim = 1280
                elif level == "medium":
                    max_dim = 1920
                elif level == "low":
                    max_dim = 2560
                # lossless -> max_dim tetap None (resolusi 100% utuh)

            def resize_frame(f_img: Image.Image) -> Image.Image:
                if not max_dim:
                    return f_img
                w, h = f_img.size
                if w <= max_dim and h <= max_dim:
                    return f_img

                # Penanganan rasio aspek ekstrim (screenshot panjang smartphone / banner)
                aspect = max(w, h) / max(1, min(w, h))
                if aspect > 2.5:
                    if h > w:
                        target_w = min(w, 1080)
                        if target_w < w:
                            target_h = max(1, int(round(h * (target_w / w))))
                            return f_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
                        return f_img
                    elif w > h:
                        target_h = min(h, 1080)
                        if target_h < h:
                            target_w = max(1, int(round(w * (target_h / h))))
                            return f_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
                        return f_img

                f_copy = f_img.copy()
                f_copy.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                return f_copy

            # --- C. PENANGANAN GAMBAR BERANIMASI (GIF / WEBP MULTI-FRAME) ---
            if is_animated:
                frames = []
                durations = []
                disposals = []
                for frame in ImageSequence.Iterator(raw_img):
                    fr = resize_frame(frame.copy())
                    durations.append(frame.info.get("duration", 100))
                    disposals.append(frame.info.get("disposal", 2))
                    if out_ext == "webp" or convert_webp:
                        if fr.mode not in ("RGB", "RGBA"):
                            fr = fr.convert("RGBA" if ("transparency" in fr.info or fr.mode == "P") else "RGB")
                    frames.append(fr)

                loop = raw_img.info.get("loop", 0)

                if out_ext == "webp" or convert_webp:
                    q_map = {"lossless": 90, "low": 85, "medium": 72, "high": 55, "extreme": 38}
                    q = q_map.get(level, 72)
                    lossless = (level == "lossless")
                    frames[0].save(
                        output_path,
                        "WEBP",
                        save_all=True,
                        append_images=frames[1:],
                        duration=durations,
                        loop=loop,
                        quality=q,
                        lossless=lossless,
                        method=6 if level in ["low", "medium", "lossless"] else 4
                    )
                else:
                    frames[0].save(
                        output_path,
                        "GIF",
                        save_all=True,
                        append_images=frames[1:],
                        duration=durations,
                        loop=loop,
                        disposal=disposals,
                        optimize=True
                    )
                return os.path.exists(output_path) and os.path.getsize(output_path) > 0

            # --- D. GAMBAR STATIS BIASA ---
            # Perbaiki orientasi otomatis dari metadata EXIF kamera/smartphone
            try:
                img = ImageOps.exif_transpose(raw_img)
                if img is None:
                    img = raw_img.copy()
            except Exception:
                img = raw_img.copy()

            img = resize_frame(img)

            # 1. Format WEBP (jika ekstensi output .webp atau opsi convert_webp aktif)
            if out_ext == "webp" or convert_webp:
                if img.mode == "CMYK":
                    img = img.convert("RGB")
                elif img.mode == "P" and "transparency" not in img.info:
                    img = img.convert("RGB")

                if level == "lossless":
                    img.save(output_path, "WEBP", lossless=True, quality=90, method=6)
                else:
                    q_map = {"low": 85, "medium": 72, "high": 55, "extreme": 38}
                    q = q_map.get(level, 72)
                    method = 6 if level in ["low", "medium"] else 4
                    img.save(output_path, "WEBP", quality=q, method=method)

            # 2. Format JPEG / JPG
            elif out_ext in ["jpg", "jpeg", "jfif"]:
                q_map = {"lossless": 95, "low": 85, "medium": 72, "high": 54, "extreme": 38}
                q = q_map.get(level, 72)

                # Tangani transparansi alpha agar tidak menjadi kotak hitam
                if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                    bg = Image.new("RGB", img.size, (255, 255, 255))
                    alpha_img = img.convert("RGBA")
                    bg.paste(alpha_img, mask=alpha_img.split()[-1])
                    img = bg
                elif img.mode != "RGB":
                    img = img.convert("RGB")

                img.save(output_path, "JPEG", quality=q, optimize=True, progressive=True)

            # 3. Format PNG
            elif out_ext == "png":
                if level == "extreme":
                    try:
                        q_img = img.quantize(colors=128, method=Image.Quantize.FASTOCTREE)
                        q_img.save(output_path, "PNG", optimize=True, compress_level=9)
                    except Exception:
                        img.save(output_path, "PNG", optimize=True, compress_level=9)
                elif level == "high":
                    try:
                        q_img = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
                        q_img.save(output_path, "PNG", optimize=True, compress_level=9)
                    except Exception:
                        img.save(output_path, "PNG", optimize=True, compress_level=9)
                else:  # medium, low, lossless
                    img.save(output_path, "PNG", optimize=True, compress_level=9)

            # 4. Format GIF (Statis)
            elif out_ext == "gif":
                img.save(output_path, "GIF", optimize=True)

            # 5. Format Lainnya (BMP, TIFF, ICO, dll)
            else:
                if img.mode != "RGB" and out_ext == "bmp":
                    img = img.convert("RGB")
                img.save(output_path, optimize=True)

        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except Exception as e:
        logger.error(f"Pillow image compress error ({input_path}): {e}", exc_info=True)
        return False
    finally:
        if temp_decoded_png and os.path.exists(temp_decoded_png):
            try:
                os.unlink(temp_decoded_png)
            except Exception:
                pass


# ==============================================================================
# 2. KOMPRESI VIDEO (FFMPEG) - UNIVERSAL MP4, YUV420P & DUAL-ORIENTATION
# ==============================================================================

def compress_video(
    input_path: str,
    output_path: str,
    level: str = "medium",
    mute_audio: bool = False,
    target_resolution: Optional[str] = None
) -> bool:
    """
    Mengompresi video (MP4, MKV, MOV, WEBM, AVI, FLV, WMV, 3GP, TS, M4V, MTS, VOB) menggunakan H.264/AAC:
    - Selalu menerapkan yuv420p agar kompatibel dengan seluruh web browser, HP & Telegram.
    - Penskalaan cerdas untuk video horizontal maupun vertikal (TikTok/Reels/Shorts).
    - lossless: CRF 19, preset medium, audio 256k, resolusi asli.
    - low:      CRF 23, preset medium, audio 192k, resolusi max 1080p.
    - medium:   CRF 28, preset fast, audio 128k, downscale max 720p HD.
    - high:     CRF 33, preset veryfast, audio 96k, downscale max 480p SD.
    - extreme:  CRF 38, preset superfast, audio 64k mono, downscale max 360p.
    """
    alias_map = {
        "ultra_low": "lossless",
        "minimal": "lossless",
        "light": "low",
        "balanced": "medium",
        "strong": "high",
        "ultra": "extreme",
        "max": "extreme"
    }
    level = alias_map.get(level.lower().strip(), level.lower().strip())

    # Cek apakah input benar-benar memiliki stream video
    has_video = True
    try:
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", input_path],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10
        )
        if not probe.stdout.strip():
            has_video = False
    except Exception:
        pass

    # Jika file tidak memiliki stream video sama sekali (misal berkas audio berlabel .mp4), alihkan ke kompresi audio
    if not has_video:
        logger.info(f"Input {input_path} tidak memiliki stream video, mengalihkan ke kompresi audio.")
        return compress_audio(input_path, output_path, level=level, target_bitrate=None, to_mono=False)

    cmd = [
        "ffmpeg", "-y",
        "-fflags", "+genpts",
        "-i", input_path,
        "-map", "0:v:0",
        "-map", "0:a?",
        "-sn"  # Buang stream subtitle yang berpotensi corrupt / tidak kompatibel
    ]

    # Level parameter mapping
    params = {
        "lossless": {"crf": "19", "preset": "medium", "audio_br": "256k", "max_w": None},
        "low":      {"crf": "23", "preset": "medium", "audio_br": "192k", "max_w": 1920},
        "medium":   {"crf": "28", "preset": "fast",   "audio_br": "128k", "max_w": 1280},
        "high":     {"crf": "33", "preset": "veryfast","audio_br": "96k",  "max_w": 854},
        "extreme":  {"crf": "38", "preset": "superfast","audio_br": "64k", "max_w": 640},
    }
    cfg = params.get(level, params["medium"])

    # Resolusi kustom jika ditentukan pengguna
    max_dim = cfg["max_w"]
    if target_resolution:
        res_map = {"1080p": 1920, "720p": 1280, "480p": 854, "360p": 640}
        if target_resolution.lower() in res_map:
            max_dim = res_map[target_resolution.lower()]

    # Filter penskalaan: bekerja sempurna untuk video lanskap maupun potret (vertikal)
    if max_dim:
        vf = f"scale='min(iw,{max_dim})':'min(ih,{max_dim})':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2"
    else:
        vf = "scale=trunc(iw/2)*2:trunc(ih/2)*2"

    cmd += [
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-crf", cfg["crf"],
        "-preset", cfg["preset"],
        "-vf", vf,
    ]

    # Konfigurasi audio
    if mute_audio:
        cmd.append("-an")
    else:
        cmd += ["-c:a", "aac", "-b:a", cfg["audio_br"]]
        if level == "extreme":
            cmd += ["-ac", "1"]  # Mono audio untuk level ekstrem
        else:
            cmd += ["-ac", "2"]  # Downmix universal stereo untuk kompabilitas audio multichannel

    # Faststart hanya untuk container MP4 dan MOV
    out_ext = Path(output_path).suffix.lower()
    if out_ext in [".mp4", ".mov", ".m4v"]:
        cmd += ["-movflags", "+faststart"]

    cmd.append(output_path)

    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=300)
        if res.returncode != 0:
            logger.error(f"FFmpeg video compress error: {res.stderr[-400:]}")
            return False
        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except subprocess.TimeoutExpired:
        logger.error(f"FFmpeg video compress timeout (>300s): {input_path}")
        return False
    except Exception as e:
        logger.error(f"FFmpeg video compress unexpected exception: {e}")
        return False


# ==============================================================================
# 3. KOMPRESI AUDIO (FFMPEG) - UNIVERSAL CODECS & BITRATE CONTROL
# ==============================================================================

def compress_audio(
    input_path: str,
    output_path: str,
    level: str = "medium",
    target_bitrate: Optional[str] = None,
    to_mono: bool = False
) -> bool:
    """
    Mengompresi berkas audio (MP3, WAV, M4A, FLAC, OGG, AAC, OPUS, WMA, AIFF, AMR) dengan penyesuaian bitrate:
    - lossless: 256-320 kbps (Preservasi penuh) atau FLAC level 12.
    - low:      192 kbps (Studio High Fidelity).
    - medium:   128 kbps (Standar Streaming Musik Jernih).
    - high:     96 kbps (Ringan untuk Podcast & Chat).
    - extreme:  64 kbps (Mono ultra hemat kuota).
    """
    alias_map = {
        "ultra_low": "lossless",
        "minimal": "lossless",
        "light": "low",
        "balanced": "medium",
        "strong": "high",
        "ultra": "extreme",
        "max": "extreme"
    }
    level = alias_map.get(level.lower().strip(), level.lower().strip())
    ext = Path(output_path).suffix.lower().replace(".", "")

    br_map = {
        "lossless": "256k",
        "low": "192k",
        "medium": "128k",
        "high": "96k",
        "extreme": "64k"
    }
    raw_br = target_bitrate.strip().lower() if target_bitrate else br_map.get(level, "128k")
    if raw_br and not raw_br.endswith("k"):
        raw_br = f"{raw_br}k"
    br = raw_br

    is_mono = to_mono or (level == "extreme")

    cmd = ["ffmpeg", "-y", "-fflags", "+genpts", "-i", input_path, "-vn"]

    if ext in ["m4a", "aac"]:
        cmd += ["-c:a", "aac", "-b:a", br]
    elif ext == "flac":
        cmd += ["-c:a", "flac", "-compression_level", "12"]
    elif ext == "ogg":
        if target_bitrate:
            cmd += ["-c:a", "libvorbis", "-b:a", br]
        else:
            q_map = {"lossless": "7", "low": "6", "medium": "4", "high": "2", "extreme": "0"}
            cmd += ["-c:a", "libvorbis", "-q:a", q_map.get(level, "4")]
    elif ext == "opus":
        cmd += ["-c:a", "libopus", "-b:a", br]
    elif ext == "wav":
        cmd += ["-c:a", "pcm_s16le"]
    else:
        # Default MP3 (libmp3lame)
        cmd += ["-c:a", "libmp3lame", "-b:a", br]

    if is_mono:
        cmd += ["-ac", "1"]

    cmd.append(output_path)

    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=120)
        if res.returncode != 0:
            logger.error(f"FFmpeg audio compress error: {res.stderr[-400:]}")
            return False
        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except subprocess.TimeoutExpired:
        logger.error(f"FFmpeg audio compress timeout (>120s): {input_path}")
        return False
    except Exception as e:
        logger.error(f"FFmpeg audio compress unexpected exception: {e}")
        return False


# ==============================================================================
# 4. KOMPRESI DOKUMEN PDF (GHOSTSCRIPT + PYPDF OBJECT & IMAGE OPTIMIZATION)
# ==============================================================================

def compress_pdf(input_path: str, output_path: str, level: str = "medium") -> bool:
    """
    Mengompresi berkas PDF menggunakan engine Ghostscript (PDF 1.6) dipadukan dengan
    PyPDF image compression (downsample & re-encode embedded JPEG/PNG).
    - lossless: /prepress (Preservasi penuh 300+ DPI, tanpa downsample gambar).
    - low:      /printer (200 DPI, JPEG Q=75, kualitas studio jernih).
    - medium:   /ebook (150 DPI, JPEG Q=70, seimbang optimal).
    - high:     /screen (96 DPI, JPEG Q=55, ringan untuk chat/web).
    - extreme:  /screen (60 DPI, JPEG Q=30, ultra compact).
    """
    alias_map = {
        "ultra_low": "lossless",
        "minimal": "lossless",
        "light": "low",
        "balanced": "medium",
        "strong": "high",
        "ultra": "extreme",
        "max": "extreme"
    }
    level = alias_map.get(level.lower().strip(), level.lower().strip())
    gs_bin = shutil.which("gs")

    temp_gs_output = None
    gs_success = False

    if gs_bin:
        level_configs = {
            "lossless": {"compat": "1.5", "setting": "/prepress", "dpi": None, "q": None},
            "low":      {"compat": "1.6", "setting": "/printer",  "dpi": 200,  "q": 75},
            "medium":   {"compat": "1.6", "setting": "/ebook",    "dpi": 150,  "q": 70},
            "high":     {"compat": "1.6", "setting": "/screen",   "dpi": 96,   "q": 55},
            "extreme":  {"compat": "1.6", "setting": "/screen",   "dpi": 60,   "q": 30}
        }
        cfg = level_configs.get(level, level_configs["medium"])

        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp_f:
            temp_gs_output = tmp_f.name

        cmd = [
            gs_bin,
            "-sDEVICE=pdfwrite",
            f"-dCompatibilityLevel={cfg['compat']}",
            f"-dPDFSETTINGS={cfg['setting']}",
            "-dNOPAUSE",
            "-dQUIET",
            "-dBATCH",
            "-dColorConversionStrategy=/LeaveColorUnchanged",
            "-dCompressFonts=true",
            "-dSubsetFonts=true",
            "-dCompressStreams=true",
            "-dDetectDuplicateImages=true",
            "-dDoThumbnails=false",
            "-dCreateJobTicket=false",
            "-dPreserveEPSInfo=false",
            "-dPreserveOPIComments=false",
        ]

        if cfg["dpi"]:
            res = cfg["dpi"]
            q = cfg["q"]
            cmd += [
                "-dDownsampleColorImages=true",
                f"-dColorImageResolution={res}",
                "-dDownsampleGrayImages=true",
                f"-dGrayImageResolution={res}",
                "-dDownsampleMonoImages=true",
                f"-dMonoImageResolution={res * 2}",
                "-dColorImageFilter=/DCTEncode",
                "-dGrayImageFilter=/DCTEncode",
                "-dAutoFilterColorImages=false",
                "-dAutoFilterGrayImages=false",
                f"-dJPEGQ={q}",
            ]

        cmd += [f"-sOutputFile={temp_gs_output}", input_path]

        try:
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
            if res.returncode == 0 and os.path.exists(temp_gs_output) and os.path.getsize(temp_gs_output) > 0:
                gs_success = True
        except Exception as e:
            logger.warning(f"Ghostscript execution error: {e}")

    # Sumber berkas untuk pass pypdf (menggunakan hasil gs jika sukses, atau input asli)
    pypdf_source = temp_gs_output if (gs_success and os.path.exists(temp_gs_output)) else input_path

    # PyPDF Object & Image Stream Compression
    pypdf_success = False
    temp_pypdf_output = None
    try:
        from pypdf import PdfReader, PdfWriter
        reader = PdfReader(pypdf_source)
        if reader.is_encrypted:
            try:
                reader.decrypt("")
            except Exception:
                pass

        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)

        try:
            writer.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
        except Exception:
            pass

        # Kualitas kompresi gambar embedded dalam PDF sesuai tingkatan
        q_map = {"lossless": 90, "low": 75, "medium": 60, "high": 45, "extreme": 30}
        q_val = q_map.get(level, 60)

        for page in writer.pages:
            if level != "lossless":
                try:
                    for img in page.images:
                        try:
                            img.replace(img.image, quality=q_val)
                        except Exception:
                            pass
                except Exception:
                    pass
            try:
                page.compress_content_streams(level=9)
            except Exception:
                pass

        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp_p:
            temp_pypdf_output = tmp_p.name

        with open(temp_pypdf_output, "wb") as f:
            writer.write(f)

        if os.path.exists(temp_pypdf_output) and os.path.getsize(temp_pypdf_output) > 0:
            pypdf_success = True
    except Exception as e:
        logger.warning(f"PyPDF optimization error: {e}")

    # Tentukan berkas hasil yang paling optimal ukurannya
    candidates = []
    if gs_success and temp_gs_output and os.path.exists(temp_gs_output):
        candidates.append((os.path.getsize(temp_gs_output), temp_gs_output))
    if pypdf_success and temp_pypdf_output and os.path.exists(temp_pypdf_output):
        candidates.append((os.path.getsize(temp_pypdf_output), temp_pypdf_output))

    if candidates:
        candidates.sort(key=lambda x: x[0])
        best_size, best_file = candidates[0]
        shutil.copy2(best_file, output_path)

    # Bersihkan file temporer
    for tmp in [temp_gs_output, temp_pypdf_output]:
        if tmp and os.path.exists(tmp):
            try:
                os.unlink(tmp)
            except Exception:
                pass

    return os.path.exists(output_path) and os.path.getsize(output_path) > 0


# ==============================================================================
# 5. KOMPRESI ARSIP ZIP & PEMBUNGKUS DOKUMEN / ARSIP LAIN
# ==============================================================================

def compress_zip(
    input_path: str,
    output_path: str,
    level: str = "medium",
    arcname: Optional[str] = None,
    is_actual_zip: bool = False
) -> bool:
    """
    Mengompresi ulang arsip ZIP atau membungkus berkas ke ZIP dengan tingkat Deflate adaptif:
    - lossless: level 1 (fast/minimal)
    - low:      level 3
    - medium:   level 6 (standar zlib optimal)
    - high:     level 8
    - extreme:  level 9 (maksimal)
    """
    clevel_map = {
        "lossless": 1,
        "low": 3,
        "medium": 6,
        "high": 8,
        "extreme": 9
    }
    clevel = clevel_map.get(level.lower().strip(), 6)

    try:
        if is_actual_zip and zipfile.is_zipfile(input_path):
            with zipfile.ZipFile(input_path, 'r') as zin:
                with zipfile.ZipFile(output_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=clevel) as zout:
                    for item in zin.infolist():
                        try:
                            buffer = zin.read(item.filename)
                            zout.writestr(item, buffer)
                        except Exception:
                            pass
        else:
            with zipfile.ZipFile(output_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=clevel) as zout:
                entry_name = arcname or Path(input_path).name
                zout.write(input_path, arcname=entry_name)

        return os.path.exists(output_path) and os.path.getsize(output_path) > 0
    except Exception as e:
        logger.error(f"ZIP compress error: {e}", exc_info=True)
        return False


# ==============================================================================
# 6. PIPELINE ORKESTRASI UTAMA (SYNCHRONOUS) DENGAN EXTENDED OPTIONS
# ==============================================================================

def perform_compression_sync(
    input_path: str,
    compression_level: str = "medium",
    options: Optional[Dict[str, Any]] = None,
    original_filename: Optional[str] = None,
    level: Optional[str] = None
) -> Tuple[bool, Optional[str], Dict[str, Any]]:
    """
    Orkestrator eksekusi kompresi sinkron untuk WebApp ShedapBot.
    Mendukung 5 tingkatan (lossless, low, medium, high, extreme) serta extended options.
    """
    if options is None:
        options = {}

    cleanup_temp_files()

    input_file = Path(input_path)
    if not input_file.exists():
        return False, None, {"message": "Berkas input tidak ditemukan."}

    orig_size = input_file.stat().st_size
    if orig_size == 0:
        return False, None, {"message": "Berkas yang diunggah kosong (0 B)."}

    src_ext = input_file.suffix.lower().replace(".", "").strip()

    # Ambil nama bersih untuk hasil kompresi
    display_name = original_filename or input_file.name
    clean_stem = re.sub(r'[^\w\-.]', '_', Path(display_name).stem)[:50]
    # Bersihkan timestamp ganda jika clean_stem berakhiran _timestamp
    clean_stem = re.sub(r'_\d{10}$', '', clean_stem)

    # Normalisasi level
    raw_level = level if level is not None else compression_level
    chosen_level = raw_level.lower().strip() if raw_level else "medium"
    valid_levels = ["lossless", "low", "medium", "high", "extreme"]
    alias_map = {
        "ultra_low": "lossless",
        "minimal": "lossless",
        "light": "low",
        "balanced": "medium",
        "strong": "high",
        "ultra": "extreme",
        "max": "extreme"
    }
    level = alias_map.get(chosen_level, chosen_level)
    if level not in valid_levels:
        level = "medium"

    convert_webp = bool(options.get("convert_webp", False))
    mute_audio = bool(options.get("mute_audio", False))
    target_res = options.get("target_resolution")
    target_bitrate = options.get("target_bitrate")
    to_mono = bool(options.get("to_mono", False))

    IMAGE_EXTS = ["jpg", "jpeg", "png", "webp", "bmp", "gif", "tiff", "ico", "heic", "heif", "avif", "svg", "jfif"]
    VIDEO_EXTS = ["mp4", "mkv", "mov", "webm", "avi", "flv", "wmv", "3gp", "ts", "m4v", "mts", "m2ts", "vob", "ogv", "asf"]
    AUDIO_EXTS = ["mp3", "m4a", "wav", "flac", "ogg", "aac", "opus", "wma", "aiff", "amr", "m4b"]

    # Penentuan ekstensi keluaran
    if src_ext in IMAGE_EXTS:
        if src_ext == "svg" and not convert_webp:
            output_ext = "svg"
        else:
            output_ext = "webp" if convert_webp else src_ext
    elif src_ext in VIDEO_EXTS:
        output_ext = "mp4"
    elif src_ext in ["wav", "aiff", "wma", "amr"]:
        output_ext = "flac" if level == "lossless" else "mp3"
    elif src_ext == "flac":
        output_ext = "flac" if level == "lossless" else "mp3"
    elif src_ext in AUDIO_EXTS:
        output_ext = src_ext
    elif src_ext == "pdf":
        output_ext = "pdf"
    elif src_ext == "zip":
        output_ext = "zip"
    else:
        output_ext = "zip"

    timestamp = int(time.time())
    output_filename = f"{clean_stem}_compressed_{level}_{timestamp}.{output_ext}"
    output_path = str(COMPRESSOR_TEMP_DIR / output_filename)

    logger.info(f"Memulai kompresi: {display_name} ({format_bytes(orig_size)}) level='{level}' options={options}")

    try:
        ok = False

        # --- A. KATEGORI GAMBAR ---
        if src_ext in IMAGE_EXTS:
            ok = compress_image(
                input_path,
                output_path,
                level=level,
                convert_webp=convert_webp,
                target_resolution=target_res
            )

        # --- B. KATEGORI VIDEO ---
        elif src_ext in VIDEO_EXTS:
            ok = compress_video(
                input_path,
                output_path,
                level=level,
                mute_audio=mute_audio,
                target_resolution=target_res
            )

        # --- C. KATEGORI AUDIO ---
        elif src_ext in AUDIO_EXTS:
            ok = compress_audio(
                input_path,
                output_path,
                level=level,
                target_bitrate=target_bitrate,
                to_mono=to_mono
            )

        # --- D. KATEGORI PDF ---
        elif src_ext == "pdf":
            ok = compress_pdf(input_path, output_path, level=level)

        # --- E. KATEGORI ARSIP ZIP ASLI ---
        elif src_ext == "zip":
            ok = compress_zip(input_path, output_path, level=level, arcname=display_name, is_actual_zip=True)

        # --- F. FORMAT LAIN (DOKUMEN OFFICE, RAR, 7Z, DLL) -> KEMAS KE ZIP ---
        else:
            ok = compress_zip(input_path, output_path, level=level, arcname=display_name, is_actual_zip=False)

        if not ok or not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
            return False, None, {"message": "Proses kompresi gagal menghasilkan berkas."}

        new_size = os.path.getsize(output_path)

        # Jika ukuran baru ternyata lebih besar dari asli pada format yang sama tanpa konversi:
        # Pertahankan berkas asli agar pengguna tidak dirugikan
        if new_size >= orig_size and output_ext == src_ext:
            logger.info("Berkas sudah berada dalam kompresi optimal, mempertahankan berkas asli.")
            shutil.copy2(input_path, output_path)
            new_size = orig_size
            saved_bytes = 0
            saved_percent = 0.0
        else:
            saved_bytes = max(0, orig_size - new_size)
            saved_percent = round((saved_bytes / orig_size) * 100, 1) if orig_size > 0 else 0.0

        meta = {
            "status": "success",
            "original_filename": display_name,
            "filename": Path(output_path).name,
            "original_bytes": orig_size,
            "compressed_bytes": new_size,
            "saved_bytes": saved_bytes,
            "saved_percent": f"{saved_percent}%",
            "original_size_fmt": format_bytes(orig_size),
            "compressed_size_fmt": format_bytes(new_size),
            "level": level,
            "file_url": f"/file/{Path(output_path).name}",
        }

        logger.info(f"Kompresi sukses: {display_name} -> {meta['filename']} (Hemat {meta['saved_percent']})")
        return True, output_path, meta

    except Exception as e:
        logger.error(f"Error saat kompresi berkas {input_path}: {e}", exc_info=True)
        return False, None, {"message": f"Terjadi kesalahan sistem saat kompresi: {e}"}
