"""
Layanan Transkripsi Suara (Shedap Transcribe Engine)
Menggunakan faster-whisper dengan akselerasi CTranslate2 / int8 CPU,
ekstraksi audio ffmpeg, dan integrasi universal yt-dlp.
"""

import os
import re
import json
import time
import uuid
import shutil
import logging
import threading
import subprocess
import urllib.parse
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple, Callable

import yt_dlp
from config import BASE_DIR, DOWNLOAD_DIR
from .constants import (
    TRANSCRIBE_TEMP_DIR,
    SUPPORTED_AUDIO_EXTENSIONS,
    SUPPORTED_VIDEO_EXTENSIONS,
    SUPPORTED_LANGUAGES,
    LANGUAGE_MAP,
    DEFAULT_WHISPER_MODEL,
    WHISPER_MODE_CONFIG,
)

logger = logging.getLogger("TranscribeService")

# Patch kompatibilitas runtime PyAV dengan faster-whisper jika metadata_errors tidak didukung
try:
    import faster_whisper.audio as _fwa
    _orig_decode_audio = _fwa.decode_audio

    def _safe_decode_audio(input_file, sampling_rate=16000):
        try:
            return _orig_decode_audio(input_file, sampling_rate=sampling_rate)
        except TypeError as te:
            if "metadata_errors" in str(te):
                import io
                import av
                import numpy as np

                resampler = av.AudioResampler(
                    format="s16",
                    layout="mono",
                    rate=sampling_rate,
                )
                raw_buffer = io.BytesIO()
                dtype = None

                with av.open(input_file, mode="r") as container:
                    frames = container.decode(audio=0)
                    frames = _fwa._ignore_invalid_frames(frames)
                    frames = _fwa._group_frames(frames, 500000)
                    frames = _fwa._resample_frames(frames, resampler)

                    for frame in frames:
                        array = frame.to_ndarray()
                        dtype = array.dtype
                        raw_buffer.write(array)

                audio = np.frombuffer(raw_buffer.getbuffer(), dtype=dtype)
                return audio.astype(np.float32) / 32768.0
            raise

    _fwa.decode_audio = _safe_decode_audio
    import faster_whisper.transcribe as _fwt
    _fwt.decode_audio = _safe_decode_audio
    import faster_whisper
    if hasattr(faster_whisper, "decode_audio"):
        faster_whisper.decode_audio = _safe_decode_audio
except Exception as _patch_err:
    logger.debug(f"PyAV decode_audio safe patch notice: {_patch_err}")

# Lock dan cache model Whisper in-memory
_MODEL_LOCK = threading.Lock()
_WHISPER_MODELS: Dict[str, Any] = {}

# Lokasi cookies jika tersedia di modul downloader
COOKIES_FILE = BASE_DIR / "modules" / "downloader" / "cookies.txt"


def cleanup_transcribe_temp(max_age_seconds: int = 1800):
    """Membersihkan berkas-berkas sementara yang berumur lebih dari batas waktu."""
    now = time.time()
    try:
        if not TRANSCRIBE_TEMP_DIR.exists():
            TRANSCRIBE_TEMP_DIR.mkdir(parents=True, exist_ok=True)
            return
        for item in TRANSCRIBE_TEMP_DIR.iterdir():
            if item.is_file():
                try:
                    if now - item.stat().st_mtime > max_age_seconds:
                        item.unlink(missing_ok=True)
                except Exception:
                    pass
    except Exception as e:
        logger.warning(f"Error saat cleanup_transcribe_temp: {e}")


def seconds_to_timecode(seconds: Optional[float]) -> str:
    """Format detik ke timecode [MM:SS] atau [HH:MM:SS]."""
    if seconds is None:
        return "00:00"
    try:
        sec_val = float(seconds)
        if sec_val < 0 or sec_val != sec_val:
            sec_val = 0.0
    except (ValueError, TypeError):
        return "00:00"
    total_sec = int(sec_val)
    hours = total_sec // 3600
    minutes = (total_sec % 3600) // 60
    sec = total_sec % 60
    if hours > 0:
        return f"{hours:02d}:{minutes:02d}:{sec:02d}"
    return f"{minutes:02d}:{sec:02d}"


def seconds_to_srt(seconds: Optional[float]) -> str:
    """Format detik ke timecode SRT (00:00:00,000)."""
    if seconds is None:
        return "00:00:00,000"
    try:
        sec_val = float(seconds)
        if sec_val < 0 or sec_val != sec_val:
            sec_val = 0.0
    except (ValueError, TypeError):
        return "00:00:00,000"
    total_sec = int(sec_val)
    hours = total_sec // 3600
    minutes = (total_sec % 3600) // 60
    sec = total_sec % 60
    millis = int(round((sec_val - total_sec) * 1000))
    if millis >= 1000:
        millis = 999
    return f"{hours:02d}:{minutes:02d}:{sec:02d},{millis:03d}"


def seconds_to_vtt(seconds: Optional[float]) -> str:
    """Format detik ke timecode WebVTT (00:00:00.000)."""
    if seconds is None:
        return "00:00:00.000"
    try:
        sec_val = float(seconds)
        if sec_val < 0 or sec_val != sec_val:
            sec_val = 0.0
    except (ValueError, TypeError):
        return "00:00:00.000"
    total_sec = int(sec_val)
    hours = total_sec // 3600
    minutes = (total_sec % 3600) // 60
    sec = total_sec % 60
    millis = int(round((sec_val - total_sec) * 1000))
    if millis >= 1000:
        millis = 999
    return f"{hours:02d}:{minutes:02d}:{sec:02d}.{millis:03d}"


def check_has_audio_stream(input_path: Path) -> bool:
    """Memeriksa apakah berkas media memiliki aliran audio (audio stream)."""
    # Berkas format audio murni selalu memiliki aliran audio
    if input_path.suffix.lower() in SUPPORTED_AUDIO_EXTENSIONS:
        return True
    try:
        res = subprocess.run(
            [
                "ffprobe",
                "-v", "error",
                "-select_streams", "a:0",
                "-show_entries", "stream=codec_name",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(input_path),
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=10,
        )
        return bool(res.stdout.strip())
    except Exception as e:
        logger.debug(f"ffprobe check notice: {e}")
        return True


def extract_audio_with_ffmpeg(input_path: Path, output_format: str = "mp3", enhance: bool = False) -> Path:
    """
    Mengekstrak atau mengonversi stream audio dari video/audio ke format 16kHz mono MP3
    yang sangat optimal untuk pengenalan suara Whisper.
    Jika enhance=True, menerapkan filter denoising frekuensi percakapan (afftdn + loudnorm).
    """
    if not check_has_audio_stream(input_path):
        raise ValueError("Berkas video atau media yang diunggah tidak memiliki rekaman audio/suara.")

    output_filename = f"audio_{uuid.uuid4().hex[:10]}.{output_format}"
    output_path = TRANSCRIBE_TEMP_DIR / output_filename

    cmd = [
        "ffmpeg",
        "-y",
        "-i", str(input_path),
        "-vn",                    # Buang stream video
        "-acodec", "libmp3lame",  # Gunakan MP3 encoder
        "-ar", "16000",           # 16 kHz sample rate (standar optimal Whisper)
        "-ac", "1",               # Mono channel
        "-b:a", "64k",            # 64 kbps (ringan & cepat)
    ]

    if enhance:
        cmd.extend(["-af", "afftdn=nf=-25,highpass=f=120,lowpass=f=3800,loudnorm"])

    cmd.append(str(output_path))

    try:
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=True,
            timeout=180,
        )
        if not output_path.exists() or output_path.stat().st_size == 0:
            raise RuntimeError("FFmpeg gagal menghasilkan berkas audio keluaran.")
        return output_path
    except subprocess.CalledProcessError as e:
        stderr_msg = e.stderr.decode("utf-8", errors="ignore")
        if "Output file does not contain any stream" in stderr_msg or "matches no streams" in stderr_msg:
            raise ValueError("Berkas video atau media tidak memiliki aliran audio.")
        logger.error(f"FFmpeg audio extraction error: {stderr_msg}")
        raise RuntimeError(f"Gagal mengekstrak audio: {stderr_msg[-200:]}")


def download_audio_from_url(url: str, enhance: bool = False) -> Tuple[Path, Dict[str, Any]]:
    """
    Mengunduh audio dari URL universal (YouTube, TikTok, Instagram Reels, Facebook,
    Twitter/X, SoundCloud, atau direct media) menggunakan yt-dlp ke folder temporary.
    Jika enhance=True, menerapkan filter denoising frekuensi percakapan.
    """
    cleanup_transcribe_temp()

    # Ekstrak URL valid dari input jika teks mengandung pesan atau link
    clean_url = (url or "").strip()
    match = re.search(r"https?://[^\s]+", clean_url)
    if match:
        clean_url = match.group(0).rstrip(").,]>\"'")
    elif clean_url and not clean_url.startswith("http://") and not clean_url.startswith("https://"):
        clean_url = f"https://{clean_url}"

    temp_stem = f"transcribe_url_{uuid.uuid4().hex[:10]}"
    output_template = str(TRANSCRIBE_TEMP_DIR / f"{temp_stem}.%(ext)s")

    postprocessor_args = [
        "-ar", "16000",
        "-ac", "1",
    ]
    if enhance:
        postprocessor_args.extend(["-af", "afftdn=nf=-25,highpass=f=120,lowpass=f=3800,loudnorm"])

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": output_template,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "64",
            }
        ],
        "postprocessor_args": postprocessor_args,
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "playlist_items": "1",
        "geo_bypass": True,
        "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        "max_filesize": 150 * 1024 * 1024, # Maksimal 150 MB
    }

    if COOKIES_FILE.exists() and COOKIES_FILE.stat().st_size > 0:
        ydl_opts["cookiefile"] = str(COOKIES_FILE)

    metadata: Dict[str, Any] = {}
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(clean_url, download=True)
            if info:
                metadata = {
                    "title": info.get("title", "Audio Tanpa Judul"),
                    "duration": info.get("duration", 0),
                    "uploader": info.get("uploader") or info.get("channel", "Unknown"),
                    "platform": info.get("extractor_key", "Web"),
                    "thumbnail": info.get("thumbnail", ""),
                    "webpage_url": info.get("webpage_url", clean_url),
                }

        # Cari berkas mp3 hasil postprocessor
        expected_mp3 = TRANSCRIBE_TEMP_DIR / f"{temp_stem}.mp3"
        if expected_mp3.exists() and expected_mp3.stat().st_size > 0:
            return expected_mp3, metadata

        # Fallback pencarian file media valid dengan prefix temp_stem
        valid_exts = {".mp3", ".m4a", ".wav", ".ogg", ".flac", ".aac", ".opus", ".webm", ".mp4", ".mkv"}
        for f in TRANSCRIBE_TEMP_DIR.glob(f"{temp_stem}*"):
            if f.is_file() and f.stat().st_size > 0:
                if f.suffix.lower() in valid_exts and not f.name.endswith(".part") and not f.name.endswith(".ytdl"):
                    if f.suffix.lower() != ".mp3":
                        try:
                            converted = extract_audio_with_ffmpeg(f, enhance=enhance)
                            f.unlink(missing_ok=True)
                            return converted, metadata
                        except Exception:
                            return f, metadata
                    return f, metadata

        raise FileNotFoundError("Audio tidak ditemukan setelah pengunduhan selesai.")

    except Exception as e:
        # Fallback: jika URL mengarah langsung ke berkas audio/video via HTTP/HTTPS
        parsed_path = urllib.parse.urlparse(clean_url).path.lower()
        direct_exts = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".mp4", ".webm", ".mkv"}
        if any(parsed_path.endswith(ext) for ext in direct_exts):
            try:
                import requests
                logger.info(f"Mencoba fallback direct download untuk '{clean_url}'...")
                resp = requests.get(clean_url, stream=True, timeout=30, headers={"User-Agent": ydl_opts["user_agent"]})
                if resp.status_code == 200:
                    raw_ext = Path(parsed_path).suffix or ".mp3"
                    direct_raw = TRANSCRIBE_TEMP_DIR / f"{temp_stem}_raw{raw_ext}"
                    with open(direct_raw, "wb") as f_out:
                        for chunk in resp.iter_content(chunk_size=65536):
                            if chunk:
                                f_out.write(chunk)
                    if direct_raw.exists() and direct_raw.stat().st_size > 0:
                        converted = extract_audio_with_ffmpeg(direct_raw, enhance=enhance)
                        direct_raw.unlink(missing_ok=True)
                        title_from_url = Path(parsed_path).stem or "Audio Web"
                        return converted, {
                            "title": title_from_url,
                            "duration": 0,
                            "uploader": "Direct Web",
                            "platform": "Direct Link",
                            "thumbnail": "",
                            "webpage_url": clean_url,
                        }
            except Exception as direct_err:
                logger.warning(f"Fallback direct download gagal: {direct_err}")

        logger.error(f"Gagal mengunduh audio dari URL '{url}': {e}")
        # Bersihkan file parsial jika ada
        for f in TRANSCRIBE_TEMP_DIR.glob(f"{temp_stem}*"):
            f.unlink(missing_ok=True)
        err_msg = str(e)
        if "Video unavailable" in err_msg:
            raise RuntimeError("Video tidak tersedia atau sudah dihapus oleh pemiliknya.")
        if "Private video" in err_msg:
            raise RuntimeError("Video bersifat privat dan tidak dapat diakses.")
        if "Sign in to confirm your age" in err_msg:
            raise RuntimeError("Media dibatasi usia (age-restricted).")
        raise RuntimeError(f"Gagal mengunduh audio dari tautan: {err_msg}")


def get_whisper_engine(model_name: str = DEFAULT_WHISPER_MODEL):
    """
    Inisialisasi lazy singleton model Faster-Whisper.
    Menggunakan int8 quantization pada CPU dengan multithreading teroptimasi
    untuk performa maksimal dan efisiensi memori.
    """
    with _MODEL_LOCK:
        if model_name not in _WHISPER_MODELS:
            try:
                from faster_whisper import WhisperModel
                import multiprocessing
                cpu_cores = multiprocessing.cpu_count() or 4
                threads = min(8, max(2, cpu_cores - 2))
                logger.info(f"Memuat model faster-whisper '{model_name}' (device=cpu, compute_type=int8, cpu_threads={threads})...")
                model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=threads)
                _WHISPER_MODELS[model_name] = model
                logger.info(f"Model faster-whisper '{model_name}' siap digunakan ({threads} CPU threads).")
            except ImportError as ie:
                logger.error(f"faster-whisper belum terpasang: {ie}")
                raise RuntimeError("Library faster-whisper tidak tersedia di environment.")
            except Exception as e:
                logger.error(f"Gagal memuat model Whisper '{model_name}': {e}")
                # Fallback ke model yang lebih ringan jika model besar gagal dimuat
                if model_name == "medium":
                    logger.warning("Mencoba fallback model 'small'...")
                    return get_whisper_engine("small")
                elif model_name == "small":
                    logger.warning("Mencoba fallback model 'base'...")
                    return get_whisper_engine("base")
                raise RuntimeError(f"Gagal memuat engine transkrip: {e}")
        return _WHISPER_MODELS[model_name]


def perform_transcription(
    audio_path: Path,
    language: Optional[str] = None,
    include_timecode: bool = True,
    model_name: Optional[str] = None,
    mode: str = "cepat",
    translate: bool = False,
    diarize: bool = False,
    progress_callback: Optional[Callable[[int, str, str], None]] = None,
) -> Dict[str, Any]:
    """
    Menjalankan proses transkripsi pada berkas audio.
    Menghasilkan data teks lengkap, daftar segmen ber-timecode, format SRT, VTT, dan JSON.
    Menggunakan mode transkripsi:
      - 'cepat'   : Model 'tiny' (int8, 39M params), beam_size=1 (greedy decoding ultra kilat).
      - 'seimbang': Model 'base' (int8, 74M params), beam_size=2 (keseimbangan akurasi & waktu).
      - 'tepat'   : Model 'medium' (int8, 769M params), beam_size=3 (akurasi & kosakata tertinggi).
    Mendukung task='translate' (menerjemahkan bahasa asing ke bahasa Inggris)
    dan diarization cerdas (pembagian label Pembicara 1, Pembicara 2).
    Mendukung progress_callback(percentage, stage, substage) untuk pelaporan real-time ke UI.
    """
    t0 = time.time()

    # Tentukan konfigurasi mode Whisper yang dipilih
    clean_mode = (mode or "cepat").lower().strip()
    mode_cfg = WHISPER_MODE_CONFIG.get(clean_mode, WHISPER_MODE_CONFIG["seimbang"])
    selected_model = model_name or mode_cfg["model_name"]
    beam_sz = mode_cfg["beam_size"]
    best_of_sz = mode_cfg["best_of"]

    if progress_callback:
        progress_callback(
            25,
            f"Mempersiapkan model Whisper AI ({mode_cfg['model_label']})...",
            f"Memuat engine mode {mode_cfg['label']}...",
        )

    model = get_whisper_engine(selected_model)

    lang_param = None
    if language and language.strip().lower() not in ["auto", ""]:
        lang_param = language.strip().lower()

    task_mode = "translate" if translate else "transcribe"

    if progress_callback:
        progress_callback(32, "Menganalisis gelombang audio...", "Mengekstrak fitur spektral audio...")

    # Jalankan transkripsi audio dengan konfigurasi model neural dan beam search sesuai mode
    segments_raw, info = model.transcribe(
        str(audio_path),
        language=lang_param,
        task=task_mode,
        beam_size=beam_sz,
        best_of=best_of_sz,
        temperature=mode_cfg["temperature"],
        condition_on_previous_text=mode_cfg["condition_on_previous_text"],
        compression_ratio_threshold=2.4,
        no_speech_threshold=0.6,
        word_timestamps=False,
        vad_filter=False,
    )

    detected_lang = info.language if info and hasattr(info, "language") else "id"
    lang_probability = round(info.language_probability, 3) if info and hasattr(info, "language_probability") else 1.0
    duration = round(info.duration, 2) if info and hasattr(info, "duration") and info.duration else 0.0

    if progress_callback:
        lang_label_quick = LANGUAGE_MAP.get(detected_lang, detected_lang.upper())
        progress_callback(
            35,
            f"Mentranskripsi ({seconds_to_timecode(0)} / {seconds_to_timecode(duration)})...",
            f"Bahasa terdeteksi: {lang_label_quick} ({int(lang_probability * 100)}%)"
        )

    segments_list: List[Dict[str, Any]] = []
    plain_paragraphs: List[str] = []
    timecoded_lines: List[str] = []
    srt_blocks: List[str] = []
    vtt_blocks: List[str] = ["WEBVTT\n"]

    seg_index = 1
    total_words = 0
    current_speaker_idx = 1
    last_seg_end = 0.0

    for seg in segments_raw:
        text = seg.text.strip()
        if not text:
            continue

        words = len(text.split())
        total_words += words

        # Smart Diarization: berganti pembicara jika jeda antar segmen > 1.2 detik
        if diarize and last_seg_end > 0 and (seg.start - last_seg_end) > 1.2:
            current_speaker_idx = 2 if current_speaker_idx == 1 else 1

        last_seg_end = seg.end
        speaker_name = f"Pembicara {current_speaker_idx}" if diarize else None

        tc_start = seconds_to_timecode(seg.start)
        tc_end = seconds_to_timecode(seg.end)
        srt_start = seconds_to_srt(seg.start)
        srt_end = seconds_to_srt(seg.end)
        vtt_start = seconds_to_vtt(seg.start)
        vtt_end = seconds_to_vtt(seg.end)

        segment_dict = {
            "id": seg_index,
            "start": round(seg.start, 2),
            "end": round(seg.end, 2),
            "timecode": tc_start,
            "timecode_range": f"{tc_start} - {tc_end}",
            "text": text,
            "speaker": speaker_name,
        }
        segments_list.append(segment_dict)

        # 1. Plain paragraph
        if diarize and speaker_name:
            plain_paragraphs.append(f"{speaker_name}: {text}")
        else:
            plain_paragraphs.append(text)

        # 2. Timecoded line
        if diarize and speaker_name:
            timecoded_lines.append(f"[{tc_start}] {speaker_name}: {text}")
        else:
            timecoded_lines.append(f"[{tc_start}] {text}")

        # 3. SRT format
        srt_text = f"{speaker_name}: {text}" if (diarize and speaker_name) else text
        srt_blocks.append(f"{seg_index}\n{srt_start} --> {srt_end}\n{srt_text}\n")

        # 4. WebVTT format
        vtt_text = f"{speaker_name}: {text}" if (diarize and speaker_name) else text
        vtt_blocks.append(f"{seg_index}\n{vtt_start} --> {vtt_end}\n{vtt_text}\n")

        seg_index += 1

        if progress_callback and duration > 0:
            calc_pct = int(35 + (min(seg.end, duration) / duration) * 60)
            progress_callback(
                calc_pct,
                f"Mentranskripsi ({tc_end} / {seconds_to_timecode(duration)})...",
                f"Segmen {seg_index - 1} selesai ({total_words} kata)..."
            )

    if progress_callback:
        progress_callback(97, "Memfinalisasi naskah...", f"Total {total_words} kata terdeteksi")

    clean_plain_text = " ".join(plain_paragraphs)
    timecoded_full_text = "\n".join(timecoded_lines)
    full_srt = "\n".join(srt_blocks)
    full_vtt = "\n".join(vtt_blocks) if segments_list else ""

    # Fallback durasi jika info.duration bernilai 0.0 atau None
    if (duration <= 0.0 or duration is None) and segments_list:
        duration = round(segments_list[-1]["end"], 2)

    processing_time = round(time.time() - t0, 2)
    lang_label = LANGUAGE_MAP.get(detected_lang, detected_lang.upper())

    result_json = {
        "status": "success",
        "language": detected_lang,
        "language_label": lang_label,
        "language_prob": lang_probability,
        "duration": duration,
        "duration_formatted": seconds_to_timecode(duration),
        "word_count": total_words,
        "processing_time": processing_time,
        "mode": clean_mode,
        "mode_label": mode_cfg["label"],
        "mode_badge": mode_cfg["badge"],
        "model_used": selected_model,
        "model_label": mode_cfg["model_label"],
        "text": timecoded_full_text if include_timecode else clean_plain_text,
        "clean_text": clean_plain_text,
        "timecoded_text": timecoded_full_text,
        "segments": segments_list,
        "srt": full_srt,
        "vtt": full_vtt,
        "is_translated": translate,
        "has_speakers": diarize,
        "task": task_mode,
    }

    return result_json


# ==============================================================================
# Job Tracker & Asynchronous Background Workers (Mencegah Timeout Proxy Cloudflare)
# ==============================================================================
_TRANSCRIBE_JOBS: Dict[str, Dict[str, Any]] = {}
_TRANSCRIBE_JOBS_LOCK = threading.Lock()


def create_transcribe_job(initial_stage: str = "Memulai...", initial_substage: str = "Menyiapkan antrean...") -> str:
    """Membuat entri job baru untuk pelacakan async transkripsi."""
    job_id = f"tr_{uuid.uuid4().hex[:12]}"
    now = time.time()
    with _TRANSCRIBE_JOBS_LOCK:
        # Bersihkan job lama yang berumur lebih dari 2 jam
        for k in list(_TRANSCRIBE_JOBS.keys()):
            if now - _TRANSCRIBE_JOBS[k].get("updated_at", now) > 7200:
                _TRANSCRIBE_JOBS.pop(k, None)

        _TRANSCRIBE_JOBS[job_id] = {
            "id": job_id,
            "status": "processing",
            "progress": 5,
            "stage": initial_stage,
            "substage": initial_substage,
            "result": None,
            "error": None,
            "created_at": now,
            "updated_at": now,
        }
    return job_id


def update_transcribe_job(
    job_id: str,
    status: Optional[str] = None,
    progress: Optional[int] = None,
    stage: Optional[str] = None,
    substage: Optional[str] = None,
    result: Optional[Dict[str, Any]] = None,
    error: Optional[str] = None,
):
    """Memperbarui status progress job transkripsi secara thread-safe."""
    with _TRANSCRIBE_JOBS_LOCK:
        job = _TRANSCRIBE_JOBS.get(job_id)
        if not job:
            return
        if status is not None:
            job["status"] = status
        if progress is not None:
            job["progress"] = min(100, max(0, int(progress)))
        if stage is not None:
            job["stage"] = stage
        if substage is not None:
            job["substage"] = substage
        if result is not None:
            job["result"] = result
        if error is not None:
            job["error"] = error
        job["updated_at"] = time.time()


def get_transcribe_job(job_id: str) -> Optional[Dict[str, Any]]:
    """Mengambil status job transkripsi terkini."""
    with _TRANSCRIBE_JOBS_LOCK:
        job = _TRANSCRIBE_JOBS.get(job_id)
        if not job:
            return None
        return dict(job)


def run_async_transcribe_upload_job(
    job_id: str,
    temp_input_path: Path,
    filename: str,
    lang: str,
    include_timecode: bool,
    mode: str,
    enhance: bool,
    translate: bool,
    diarize: bool,
):
    """Worker background untuk transkripsi berkas upload tanpa batasan timeout HTTP."""
    try:
        update_transcribe_job(
            job_id,
            progress=15,
            stage="Mengekstrak audio berkas...",
            substage="Menyaring kebisingan & menyiapkan stream audio 16kHz..." if enhance else "Menyiapkan stream audio 16kHz mono..."
        )

        extracted_audio_path = extract_audio_with_ffmpeg(temp_input_path, enhance=enhance)

        def progress_cb(pct: int, stg: str, substg: str):
            update_transcribe_job(job_id, progress=pct, stage=stg, substage=substg)

        result = perform_transcription(
            audio_path=extracted_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
            progress_callback=progress_cb,
        )

        result["media_title"] = Path(filename).stem
        if extracted_audio_path and extracted_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{extracted_audio_path.name}"

        update_transcribe_job(
            job_id,
            status="success",
            progress=100,
            stage="Transkripsi selesai!",
            substage="Menyiapkan pemutar audio & naskah...",
            result=result,
        )
    except Exception as e:
        logger.error(f"Error in async upload job {job_id}: {e}", exc_info=True)
        update_transcribe_job(
            job_id,
            status="error",
            error=str(e),
            stage="Gagal mentranskripsi",
            substage=str(e),
        )
    finally:
        try:
            if temp_input_path.exists():
                temp_input_path.unlink(missing_ok=True)
        except Exception:
            pass


def run_async_transcribe_link_job(
    job_id: str,
    url: str,
    lang: str,
    include_timecode: bool,
    mode: str,
    enhance: bool,
    translate: bool,
    diarize: bool,
):
    """Worker background untuk transkripsi dari tautan URL tanpa batasan timeout HTTP."""
    try:
        update_transcribe_job(
            job_id,
            progress=12,
            stage="Mengunduh audio dari tautan...",
            substage="Mengambil berkas media dari server..."
        )

        downloaded_audio_path, metadata = download_audio_from_url(url, enhance=enhance)

        def progress_cb(pct: int, stg: str, substg: str):
            update_transcribe_job(job_id, progress=pct, stage=stg, substage=substg)

        result = perform_transcription(
            audio_path=downloaded_audio_path,
            language=lang,
            include_timecode=include_timecode,
            mode=mode,
            translate=translate,
            diarize=diarize,
            progress_callback=progress_cb,
        )

        if metadata:
            result["media_title"] = metadata.get("title", "")
            result["media_platform"] = metadata.get("platform", "")

        if downloaded_audio_path and downloaded_audio_path.exists():
            result["audio_url"] = f"/api/transcribe/audio/{downloaded_audio_path.name}"

        update_transcribe_job(
            job_id,
            status="success",
            progress=100,
            stage="Transkripsi selesai!",
            substage="Menyiapkan pemutar audio & naskah...",
            result=result,
        )
    except Exception as e:
        logger.error(f"Error in async link job {job_id}: {e}", exc_info=True)
        update_transcribe_job(
            job_id,
            status="error",
            error=str(e),
            stage="Gagal mengunduh atau mentranskripsi",
            substage=str(e),
        )
