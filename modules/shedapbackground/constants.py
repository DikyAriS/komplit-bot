"""
Konstanta dan konfigurasi untuk SHEDAPBACKGROUND (AI Background Remover).
Terisolasi dalam namespace shedapbackground.
"""

from pathlib import Path

# Direktori Proyek
MODULE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = MODULE_DIR.parent.parent

# Cache dan Penyimpanan Sementara
MODELS_DIR = PROJECT_ROOT / "cache" / "models"
TEMP_DIR = PROJECT_ROOT / "cache" / "shedapbackground_temp"

# Validasi File
SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
SUPPORTED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/bmp",
    "image/x-ms-bmp",
}

# Batasan Ukuran File: Maksimum 25 MB
MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024

# Dimensi Maksimal & Minimal Gambar untuk Proteksi Decompression Bomb & Memory Limit
MIN_IMAGE_DIMENSION = 16
MAX_IMAGE_DIMENSION = 5000

# Waktu Kedaluwarsa Berkas Sementara (detik)
TEMP_FILE_MAX_AGE_SECONDS = 1800  # 30 menit

# Definisi Model AI yang Didukung
MODEL_SPECS = {
    "u2netp": {
        "id": "u2netp",
        "name": "U2Netp (Fast & Efficient)",
        "filename": "u2netp.onnx",
        "min_bytes": 4 * 1024 * 1024,
        "input_size": (320, 320),
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
        "description": "Model ringan berkecepatan tinggi (~150ms), sangat cocok untuk preview instan dan perangkat mobile.",
    },
    "u2net": {
        "id": "u2net",
        "name": "U2Net (High Precision)",
        "filename": "u2net.onnx",
        "min_bytes": 160 * 1024 * 1024,
        "input_size": (320, 320),
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
        "description": "Model presisi tinggi untuk detail rambut halus dan subjek bertepi kompleks.",
    },
}

DEFAULT_MODEL_ID = "u2netp"
