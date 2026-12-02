# 🎵 Universal Telegram Bot (Pemutar Musik & Multi File Converter)

Bot Telegram multifungsi yang siap pakai dengan aplikasi **Pemutar Musik** interaktif, **Multi File Converter** lengkap, pencarian lagu instan dari YouTube, lirik otomatis dari LRCLIB, dan sistem offline cache.

---

## 🌟 Fitur Utama

### 1. 🔄 Multi File Converter (Lengkap & Siap Pakai)
- **📄 Dokumen, Presentasi & Spreadsheet:**
  - `PDF` ➔ `DOCX`, `ODT`, `PPTX`, `TXT`, `PNG/JPG` (Gambar)
  - `DOCX` (Word) ➔ `PDF`, `ODT`, `TXT`, `HTML`, `MD`, `RTF`
  - `PPTX` (PowerPoint) ➔ `PDF`, `DOCX`, `ODP`, `TXT`
  - `ODT` (OpenDocument Text) ➔ `DOCX`, `PDF`, `TXT`, `HTML`, `MD`, `RTF`
  - `ODP` (OpenDocument Presentation) ➔ `PPTX`, `PDF`, `DOCX`, `TXT`
  - `ODS` (OpenDocument Spreadsheet) ➔ `XLSX`, `CSV`, `PDF`, `TXT`
  - `XLSX` (Excel Spreadsheet) ➔ `PDF`, `CSV`, `ODS`, `TXT`
  - `CSV` (Data Tabel) ➔ `XLSX`, `ODS`, `PDF`, `TXT`
  - `RTF` (Rich Text Format) ➔ `DOCX`, `PDF`, `TXT`, `ODT`
  - `TXT` (Plain Text) ➔ `PDF`, `DOCX`, `ODT`, `HTML`, `MD`, `RTF`
  - `MD` (Markdown) ➔ `DOCX`, `PDF`, `HTML`, `TXT`, `ODT`
  - `HTML` (Web Page) ➔ `DOCX`, `PDF`, `TXT`, `MD`
- **🖼️ Gambar (Pillow):**
  - `JPG` ➔ `PNG`, `WEBP`, `PDF`, `BMP`, `ICO`
  - `PNG` ➔ `JPG`, `WEBP`, `PDF`, `BMP`, `ICO`
  - `WEBP` ➔ `JPG`, `PNG`, `PDF`, `BMP`, `ICO`
  - `BMP / TIFF` ➔ `JPG`, `PNG`, `PDF`, `ICO`
  - `ICO` ➔ `PNG`, `JPG`
- **🎵 Audio (FFmpeg):**
  - `MP3` ⇄ `M4A` ⇄ `WAV` ⇄ `OGG` ⇄ `FLAC` ⇄ `AAC`
- **🎬 Video & Animasi (FFmpeg):**
  - `MP4 / MKV / WEBM / MOV` ➔ Animasi `GIF` berkualitas tinggi
  - `MP4 / MKV / WEBM` ➔ Ekstrak Audio ke `MP3` atau `WAV`
  - `GIF` ➔ Video `MP4` atau Gambar `WEBP`
- **💡 Penggunaan Mudah:** Cukup lampirkan/kirimkan file apa saja ke bot, bot akan membaca formatnya dan menampilkan tombol pilihan konversi secara otomatis!

---

### 2. 🎵 Pemutar Musik Studio (YouTube Music & Auto-Sync LRC)
- **🔍 Pencarian Musik Studio**: Menggunakan database resmi YouTube Music (`ytmusicapi`) untuk menyajikan rilisan lagu studio resmi (Judul, Artis, Album, Durasi) bebas dari clickbait/video trailer.
- **💽 Kualitas Audio Tinggi (MP3 320kbps)**: Audio dikonversi ke MP3 320kbps berkualitas studio lengkap dengan metadata ID3 tags (`FFmpegMetadata`).
- **📜 Lirik Otomatis & File .LRC (Auto-Sync)**: Mengintegrasikan LRCLIB dengan fitur **Auto-Sync Time Shift** (menggeser timestamp jika ada perbedaan durasi audio).
- **📄 Unduh File Lirik .LRC**: Pengguna bisa langsung mengunduh file `.lrc` untuk digunakan di pemutar musik Android (Musicolet, Samsung Music) maupun PC.
- **📋 Playlist Siap Putar & Lagu Acak**: Pilihan playlist populer dan tombol putar acak.
- **📂 Offline Cache Storage**: Lagu dan lirik yang diunduh tersimpan di folder `downloads/` dan siap diputar ulang secara instan hemat kuota.

---

## 📁 Struktur Proyek

```text
shedapbot/
├── config.py                 # Konfigurasi pusat (Token, direktori, batas pencarian)
├── main.py                   # Titik masuk utama aplikasi (Entry point)
├── requirements.txt          # Daftar dependensi Python
├── .env                      # File konfigurasi token rahasia
├── .env.example              # Contoh template variabel lingkungan
├── .gitignore                # File filter git
├── README.md                 # Dokumentasi proyek
├── downloads/                # Penyimpanan cache audio & metadata
│   └── converter_temp/       # Penyimpanan sementara proses konversi file
└── modules/
    ├── __init__.py
    ├── general/              # Menu utama, panduan bantuan, status sistem
    │   ├── __init__.py
    │   └── handlers.py
    ├── music/                # Aplikasi Pemutar Musik
    │   ├── __init__.py
    │   ├── constants.py      # Kategori & daftar lagu populer
    │   ├── handlers.py       # Handler interaktif (Pencarian, tombol, lirik)
    │   └── service.py        # Mesin pencari yt-dlp, unduh m4a, & API lirik
    └── converter/            # Aplikasi Multi File Converter
        ├── __init__.py
        ├── constants.py      # Matriks format yang didukung & deskripsi kategori
        ├── handlers.py       # Handler penerima file & pemilihan format
        └── service.py        # Engine konversi dokumen, gambar, audio, & video
```

---

## 🚀 Cara Menjalankan

### 1. Prasyarat Sistem
Pastikan Python 3.10+ dan `ffmpeg` telah terpasang:

**Di Debian / Ubuntu Linux:**
```bash
sudo apt update && sudo apt install -y python3 python3-venv python3-pip ffmpeg fonts-liberation
```

**Di Termux (Android):**
```bash
pkg update && pkg install -y python python-pillow python-lxml ffmpeg
```

---

### 2. Pasang Dependensi

**Di Debian / Ubuntu Linux (Virtual Environment):**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**Di Termux (Android):**
```bash
pip install -r requirements.txt
```

---

### 3. Konfigurasi Token
Edit file `.env` (atau buka `config.py`):
```env
BOT_TOKEN=TOKEN_BOT_ANDA_DARI_BOTFATHER
```

---

### 4. Jalankan Bot

Gunakan script universal yang otomatis mengenali lingkungan (Debian / Termux):
```bash
chmod +x run.sh
./run.sh
```

Atau secara manual:
```bash
# Di Debian (menggunakan venv):
.venv/bin/python main.py

# Di Termux:
python main.py
```

---

## 💬 Daftar Perintah (Commands)

| Perintah | Deskripsi |
|---|---|
| `/start` | Membuka Menu Utama aplikasi |
| `/convert` | Membuka antarmuka Multi File Converter |
| `/musik` atau `/play` | Membuka menu pemutar musik |
| `/play <judul lagu>` | Langsung mencari dan memutar lagu |
| `/batal` | Membatalkan pencarian musik yang sedang aktif |
| `/help` | Menampilkan panduan bantuan penggunaan bot |
