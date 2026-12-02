"""
Konstanta dan Pengaturan Modul Transkrip (Shedap Transcribe)
Mendukung multi-sumber berkas media (audio & video) serta ekstraksi tautan universal.
"""
from pathlib import Path
from config import BASE_DIR, DOWNLOAD_DIR

# Direktori kerja sementara untuk transkripsi
TRANSCRIBE_TEMP_DIR = DOWNLOAD_DIR / "transcribe"
TRANSCRIBE_TEMP_DIR.mkdir(parents=True, exist_ok=True)

# Format media yang didukung untuk input berkas langsung
SUPPORTED_AUDIO_EXTENSIONS = {
    ".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus", ".webm", ".wma", ".m4b", ".oga"
}

SUPPORTED_VIDEO_EXTENSIONS = {
    ".mp4", ".mkv", ".mov", ".avi", ".webm", ".flv", ".3gp", ".m4v", ".ts", ".mpeg", ".mpg"
}

SUPPORTED_EXTENSIONS = SUPPORTED_AUDIO_EXTENSIONS | SUPPORTED_VIDEO_EXTENSIONS

# Daftar bahasa yang didukung (kode ISO 639-1 sesuai Whisper)
SUPPORTED_LANGUAGES = [
    {"code": "auto", "label": "Deteksi Otomatis (Auto)", "flag": "🌐"},
    {"code": "id", "label": "Bahasa Indonesia", "flag": "🇮🇩"},
    {"code": "jw", "label": "Basa Jawa (Jawa)", "flag": "🇮🇩"},
    {"code": "su", "label": "Basa Sunda (Sunda)", "flag": "🇮🇩"},
    {"code": "en", "label": "English (Inggris)", "flag": "🇬🇧"},
    {"code": "ja", "label": "日本語 (Jepang)", "flag": "🇯🇵"},
    {"code": "ko", "label": "한국어 (Korea)", "flag": "🇰🇷"},
    {"code": "ar", "label": "العربية (Arab)", "flag": "🇸🇦"},
    {"code": "zh", "label": "中文 (Mandarin)", "flag": "🇨🇳"},
    {"code": "es", "label": "Español (Spanyol)", "flag": "🇪🇸"},
    {"code": "fr", "label": "Français (Prancis)", "flag": "🇫🇷"},
    {"code": "de", "label": "Deutsch (Jerman)", "flag": "🇩🇪"},
    {"code": "ru", "label": "Русский (Rusia)", "flag": "🇷🇺"},
    {"code": "pt", "label": "Português (Portugis)", "flag": "🇵🇹"},
    {"code": "it", "label": "Italiano (Italia)", "flag": "🇮🇹"},
    {"code": "nl", "label": "Nederlands (Belanda)", "flag": "🇳🇱"},
    {"code": "tr", "label": "Türkçe (Turki)", "flag": "🇹🇷"},
    {"code": "vi", "label": "Tiếng Việt (Vietnam)", "flag": "🇻🇳"},
    {"code": "th", "label": "ไทย (Thailand)", "flag": "🇹🇭"},
    {"code": "ms", "label": "Bahasa Melayu", "flag": "🇲🇾"},
    {"code": "hi", "label": "हिन्दी (Hindi)", "flag": "🇮🇳"},
]

LANGUAGE_MAP = {lang["code"]: lang["label"] for lang in SUPPORTED_LANGUAGES}

# Model whisper default yang seimbang antara kecepatan (CPU friendly) dan akurasi
DEFAULT_WHISPER_MODEL = "base"

# Konfigurasi 3 Mode Transkripsi Riil (bukan gimik, menggunakan model neural dan beam search berbeda)
WHISPER_MODE_CONFIG = {
    "cepat": {
        "model_name": "tiny",
        "beam_size": 1,
        "best_of": 1,
        "temperature": 0.0,
        "condition_on_previous_text": False,
        "label": "Cepat (Kurang tepat)",
        "badge": "⚡ Cepat (Tiny)",
        "model_label": "Tiny int8",
        "description": "Decoding greedy 1-pass super kilat menggunakan model Tiny int8 (~39M parameter).",
    },
    "seimbang": {
        "model_name": "base",
        "beam_size": 2,
        "best_of": 2,
        "temperature": 0.0,
        "condition_on_previous_text": False,
        "label": "Seimbang (Kecepatan dan akurasi)",
        "badge": "⚖️ Seimbang (Base)",
        "model_label": "Base int8",
        "description": "Keseimbangan ideal antara kecepatan dan keakuratan dengan model Base int8 (~74M parameter).",
    },
    "tepat": {
        "model_name": "medium",
        "beam_size": 3,
        "best_of": 3,
        "temperature": 0.0,
        "condition_on_previous_text": False,
        "label": "Tepat (Akurasi tertinggi)",
        "badge": "🎯 Tepat",
        "model_label": "Medium int8",
        "description": "Akurasi tertinggi dengan model Whisper Medium int8 (~769M parameter) berbobot dalam dan beam search komprehensif.",
    },
}

