"""
Konstanta deck, 4 paket pemula siap pakai, algoritma SM-2 Spaced Repetition,
dan parser bulk-import untuk ShedapKartu.
"""

from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple

DECK_COLORS = ("#5B46E8", "#0F9D7A", "#D97706", "#E11D48", "#0284C7")
DECK_CATEGORIES = ("Bahasa", "Kerja & Karir", "Kuliah & Ujian", "Teknologi", "Umum")
MAX_BULK_IMPORT = 100

STARTER_PACKS: List[Dict] = [
    {
        "id": "en_work",
        "title": "Bahasa Inggris Kerja & Wawancara",
        "category": "Bahasa",
        "color": "#5B46E8",
        "description": "Ungkapan profesional rapat, email bisnis, dan wawancara kerja.",
        "cards": [
            ("Touch base", "Menghubungi kembali untuk sinkronisasi singkat", "Let's touch base on Friday morning."),
            ("Action items", "Daftar tugas konkret hasil kesepakatan rapat", "Please share the action items via email."),
            ("Keep someone in the loop", "Terus memberi kabar perkembangan kepada rekan/atasan", "Keep me in the loop regarding the client pitch."),
            ("On the same page", "Memiliki pemahaman atau kesepakatan yang sama", "Let's align first so we are on the same page."),
            ("Deliverables", "Hasil akhir proyek yang harus diserahkan ke klien", "All Q2 deliverables were submitted ahead of time."),
            ("Bottleneck", "Titik hambatan utama yang memperlambat alur kerja", "Approval delay became our biggest bottleneck."),
            ("Follow up", "Menindaklanjuti pesan, penawaran, atau proses sebelumnya", "I am writing to follow up on my application."),
            ("Take ownership", "Bertanggung jawab penuh menuntaskan suatu tugas", "She took ownership of the onboarding revamp."),
        ],
    },
    {
        "id": "excel_pro",
        "title": "Rumus Excel & Produktivitas",
        "category": "Kerja & Karir",
        "color": "#0F9D7A",
        "description": "Fungsi wajib Excel/Sheets untuk olah data kantor dan laporan.",
        "cards": [
            ("=XLOOKUP(nilai, cari, hasil)", "Mencari nilai secara fleksibel ke kiri atau ke kanan", "Pengganti modern VLOOKUP & HLOOKUP."),
            ("=SUMIFS(jumlah, rentang1, kriteria1)", "Menjumlahkan angka berdasarkan satu atau banyak syarat", "Syarat pertama adalah rentang yang dijumlahkan."),
            ("=COUNTIFS(rentang1, kriteria1)", "Menghitung jumlah sel yang memenuhi banyak kondisi", "Cocok untuk rekap absensi atau status lunas."),
            ("=IFERROR(rumus, nilai_cadangan)", "Mengganti pesan error (#N/A, #DIV/0!) menjadi teks rapi", "Contoh: =IFERROR(A1/B1, 0)"),
            ("=INDEX(hasil, MATCH(cari, rentang, 0))", "Kombinasi pencarian dua arah yang tahan pergeseran kolom", "Angka 0 berarti exact match."),
            ("=TEXT(tanggal, \"dd mmm yyyy\")", "Memformat angka atau tanggal menjadi teks sesuai pola", "Berguna saat menggabungkan tanggal ke kalimat."),
            ("=UNIQUE(rentang)", "Menyaring daftar nilai unik tanpa duplikat otomatis", "Tersedia di Excel modern & Google Sheets."),
            ("Alt + Enter (di dalam sel)", "Membuat baris baru di dalam satu sel Excel", "Di Mac gunakan Control + Option + Return."),
        ],
    },
    {
        "id": "cpns_twk",
        "title": "Persiapan CPNS & Wawasan",
        "category": "Kuliah & Ujian",
        "color": "#D97706",
        "description": "Konsep inti TWK, UUD 1945, ketatanegaraan, dan istilah tes.",
        "cards": [
            ("Pasal 1 Ayat (3) UUD 1945", "Negara Indonesia adalah negara hukum", "Hasil amandemen ketiga UUD 1945."),
            ("Bhinneka Tunggal Ika", "Diambil dari Kitab Sutasoma karya Mpu Tantular", "Berbeda-beda tetapi tetap satu jua."),
            ("Trias Politika", "Pembagian kekuasaan: Legislatif, Eksekutif, Yudikatif", "Dikemukakan oleh Montesquieu."),
            ("Asas Ius Soli", "Penentuan kewarganegaraan berdasarkan tempat kelahiran", "Lawan dari Ius Sanguinis (keturunan)."),
            ("BPUPKI dibentuk tanggal", "1 Maret 1945 (diumumkan Jepang), diketuai dr. Radjiman", "Jepang menyebutnya Dokuritsu Junbi Cosakai."),
            ("Sumpah Pemuda", "28 Oktober 1928: Satu Nusa, Satu Bangsa, Satu Bahasa", "Hasil Kongres Pemuda II di Jakarta."),
            ("Silogisme Modus Ponens", "Jika P maka Q; P terjadi -> Kesimpulan: Q", "Aturan penalaran logis dalam TIU."),
            ("Desentralisasi", "Penyerahan urusan pemerintahan pusat kepada daerah otonom", "Diatur dalam UU Pemerintahan Daerah."),
        ],
    },
    {
        "id": "tech_core",
        "title": "Dasar Pemrograman & API",
        "category": "Teknologi",
        "color": "#0284C7",
        "description": "Konsep fundamental HTTP, REST API, SQL, Git, dan struktur data.",
        "cards": [
            ("HTTP 201 Created", "Permintaan berhasil dan menghasilkan resource baru di server", "Umumnya dikembalikan oleh endpoint POST."),
            ("Idempotent (PUT & DELETE)", "Dipanggil berkali-kali dengan input sama menghasilkan state akhir sama", "POST umumnya tidak idempoten."),
            ("Cache-Control: no-store", "Melarang browser/Service Worker menyimpan respons ke cache", "Penting untuk data real-time & saldo."),
            ("SQLite WAL Mode", "Write-Ahead Logging agar baca dan tulis tidak saling mengunci", "Diaktifkan via PRAGMA journal_mode=WAL."),
            ("ON DELETE CASCADE", "Menghapus baris anak otomatis saat baris induk dihapus", "Memerlukan PRAGMA foreign_keys = ON di SQLite."),
            ("O(log n) Binary Search", "Mencari elemen pada array terurut dengan membagi dua tiap langkah", "Jauh lebih cepat dari linear scan O(n)."),
            ("JWT (JSON Web Token)", "Token bertanda tangan terdiri dari Header, Payload, Signature", "Payload ter-encode Base64Url, bukan terenkripsi."),
            ("git rebase vs git merge", "Rebase memindahkan histori commit linear; merge menyatukan cabang", "Jangan rebase branch publik yang dipakai bersama."),
        ],
    },
]


def _format_interval_label(days: int) -> str:
    if days <= 0:
        return "10 mnt"
    if days == 1:
        return "1 hari"
    if days < 30:
        return f"{days} hari"
    months = max(1, round(days / 30))
    return f"{months} bln"


def compute_sm2(
    repetitions: int,
    interval_days: int,
    ease_factor: float,
    quality: int,
    now: Optional[datetime] = None,
) -> Dict:
    """Menghitung jadwal ulang kartu SM-2 untuk rating 1 (Ulangi), 3 (Sulit), 4 (Bagus), 5 (Mudah)."""
    q = int(quality)
    if q not in (1, 3, 4, 5):
        raise ValueError("Rating kualitas SRS harus bernilai 1, 3, 4, atau 5.")

    base_now = now or datetime.now()
    reps = max(0, int(repetitions or 0))
    iv = max(0, int(interval_days or 0))
    ef = max(1.3, min(3.0, float(ease_factor or 2.5)))

    if q == 1:
        new_reps = 0
        new_iv = 0
        new_ef = round(max(1.3, ef - 0.2), 2)
        next_dt = base_now + timedelta(minutes=10)
        return {
            "repetitions": new_reps,
            "interval_days": new_iv,
            "ease_factor": new_ef,
            "next_review_at": next_dt.strftime("%Y-%m-%d %H:%M:%S"),
            "label": "10 mnt",
            "lapses_delta": 1,
        }

    # Update ease factor dengan rumus SM-2 standar lalu clamp [1.3, 3.0]
    ef_delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
    new_ef = round(max(1.3, min(3.0, ef + ef_delta)), 2)

    if reps == 0:
        new_iv = 4 if q == 5 else 1
    elif reps == 1:
        if q == 3:
            new_iv = 3
        elif q == 5:
            new_iv = 8
        else:
            new_iv = 6
    else:
        mult = new_ef * (0.85 if q == 3 else (1.2 if q == 5 else 1.0))
        new_iv = max(iv + 1, round(iv * mult))

    new_reps = reps + 1
    next_dt = base_now + timedelta(days=new_iv)
    return {
        "repetitions": new_reps,
        "interval_days": new_iv,
        "ease_factor": new_ef,
        "next_review_at": next_dt.strftime("%Y-%m-%d %H:%M:%S"),
        "label": _format_interval_label(new_iv),
        "lapses_delta": 0,
    }


def preview_intervals(card: Dict, now: Optional[datetime] = None) -> Dict[str, str]:
    """Mengembalikan estimasi label interval untuk 4 tombol rating SM-2."""
    reps = int(card.get("repetitions") or 0)
    iv = int(card.get("interval_days") or 0)
    ef = float(card.get("ease_factor") or 2.5)
    base_now = now or datetime.now()
    return {
        str(q): compute_sm2(reps, iv, ef, q, now=base_now)["label"]
        for q in (1, 3, 4, 5)
    }


def parse_bulk_lines(raw_text: str) -> List[Tuple[str, str, str]]:
    """Mem-parsing baris teks impor massal dengan pemisah |, ;, atau Tab -> (front, back, hint)."""
    lines = str(raw_text or "").splitlines()
    parsed: List[Tuple[str, str, str]] = []
    for line in lines:
        trimmed = line.strip()
        if not trimmed:
            continue
        sep = None
        for cand in ("|", "\t", ";"):
            if cand in trimmed:
                sep = cand
                break
        if not sep:
            continue
        parts = [p.strip() for p in trimmed.split(sep)]
        front = parts[0] if len(parts) > 0 else ""
        back = parts[1] if len(parts) > 1 else ""
        hint = parts[2] if len(parts) > 2 else ""
        if front and back:
            parsed.append((front[:400], back[:600], hint[:240]))
            if len(parsed) >= MAX_BULK_IMPORT:
                break

    if not parsed:
        raise ValueError(
            "Tidak ada baris kartu valid. Gunakan pemisah '|', ';', atau Tab (contoh: Pertanyaan | Jawaban)."
        )
    return parsed
