import os
from pathlib import Path
from dotenv import load_dotenv

# Load file .env jika ada
load_dotenv(override=True)

# Direktori utama bot
BASE_DIR = Path(__file__).resolve().parent

# Token Telegram Bot (bisa diisi di .env atau fallback default)
BOT_TOKEN = os.getenv("BOT_TOKEN", "")

# Direktori penyimpanan audio/unduhan
DOWNLOAD_DIR = BASE_DIR / "downloads"
DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)

# File metadata cache lagu
METADATA_FILE = DOWNLOAD_DIR / "metadata.json"

# Konfigurasi batas pencarian
MAX_SEARCH_RESULTS = int(os.getenv("MAX_SEARCH_RESULTS", 25))

# URL Telegram Web App (Mini App)
WEBAPP_URL = os.getenv("WEBAPP_URL", "https://shedap-ui.domainmu.com")

# Konfigurasi Logging
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
