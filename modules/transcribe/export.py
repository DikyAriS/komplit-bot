"""
Modul Generator Ekspor Format Hasil Transkripsi (Shedap Transcribe)
Mendukung 7 format standar industri:
1. .txt  - Teks transkrip biasa tanpa format khusus.
2. .docx - Dokumen Microsoft Word profesional, bisa diedit dan dirapikan.
3. .pdf  - Dokumen transkrip siap dibaca atau dicetak.
4. .srt  - Subtitle dengan timestamp untuk setiap kalimat.
5. .vtt  - Subtitle untuk pemutar video atau web.
6. .json - Data transkrip terstruktur, termasuk timestamp dan informasi pembicara.
7. .csv  - Transkrip dalam bentuk tabel (waktu, pembicara, dan teks).
"""

import io
import re
import csv
import json
import logging
from typing import Dict, Any, List
from pathlib import Path

logger = logging.getLogger("TranscribeExport")

# Font paths untuk PDF UTF-8 rendering
DEJAVU_REGULAR = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
DEJAVU_BOLD = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")


def _sanitize_for_pdf(text: str) -> str:
    """Membersihkan karakter astral plane (seperti emoji 4-byte) agar aman dicetak oleh font PDF standar."""
    if not text:
        return ""
    # Hapus karakter unicode astral > U+FFFF (emoji dsb)
    return re.sub(r"[\U00010000-\U0010ffff]", "", text)


def generate_docx_export(data: Dict[str, Any]) -> io.BytesIO:
    """Menghasilkan dokumen Microsoft Word (.docx) murni langsung isi transkripnya."""
    import docx
    from docx.shared import Pt, RGBColor, Inches

    doc = docx.Document()

    # Margin halaman 1 inch
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    segments = data.get("segments") or []
    clean_text = (data.get("clean_text") or data.get("text") or "").strip()

    # Tampilkan langsung isi transkrip tanpa banner, laporan resmi, atau tabel metadata
    if segments:
        for seg in segments:
            seg_p = doc.add_paragraph()
            seg_p.paragraph_format.line_spacing = 1.15
            seg_p.paragraph_format.space_after = Pt(5)

            # Penanda waktu [MM:SS]
            tc_run = seg_p.add_run(f"[{seg.get('timecode', '00:00')}] ")
            tc_run.bold = True
            tc_run.font.size = Pt(10)
            tc_run.font.color.rgb = RGBColor(79, 70, 229)  # Indigo 600

            # Pembicara (jika ada diarization)
            if seg.get("speaker"):
                spk_run = seg_p.add_run(f"{seg['speaker']}: ")
                spk_run.bold = True
                spk_run.font.size = Pt(10)
                spk_run.font.color.rgb = RGBColor(15, 23, 42)

            # Teks transkrip
            txt_run = seg_p.add_run(seg.get("text", ""))
            txt_run.font.size = Pt(10.5)
            txt_run.font.color.rgb = RGBColor(30, 41, 59)
    elif clean_text:
        # Cetak naskah paragraf langsung
        for para in clean_text.split("\n"):
            para_clean = para.strip()
            if para_clean:
                cp = doc.add_paragraph()
                cp.paragraph_format.line_spacing = 1.15
                cp.paragraph_format.space_after = Pt(8)
                c_run = cp.add_run(para_clean)
                c_run.font.size = Pt(11)
                c_run.font.color.rgb = RGBColor(30, 41, 59)

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf


def generate_pdf_export(data: Dict[str, Any]) -> io.BytesIO:
    """Menghasilkan dokumen PDF (.pdf) murni langsung isi transkripnya."""
    from fpdf import FPDF

    class TranscribePDF(FPDF):
        def footer(self):
            self.set_y(-14)
            if DEJAVU_REGULAR.exists():
                self.set_font("DejaVu", "", 8.5)
            else:
                self.set_font("Helvetica", "", 8.5)
            self.set_text_color(148, 163, 184)
            self.cell(
                0,
                10,
                f"Halaman {self.page_no()}/{{nb}}",
                align="C",
            )

    pdf = TranscribePDF()

    # Muat font Unicode DejaVu jika ada di sistem
    has_dejavu = False
    if DEJAVU_REGULAR.exists() and DEJAVU_BOLD.exists():
        try:
            pdf.add_font("DejaVu", "", str(DEJAVU_REGULAR))
            pdf.add_font("DejaVu", "B", str(DEJAVU_BOLD))
            has_dejavu = True
        except Exception as e:
            logger.debug(f"Gagal memuat font DejaVu: {e}")

    font_family = "DejaVu" if has_dejavu else "Helvetica"

    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.set_margins(18, 18, 18)
    pdf.add_page()

    # Tampilkan langsung isi transkrip tanpa banner, laporan resmi, atau tabel metadata
    segments = data.get("segments") or []
    if segments:
        for seg in segments:
            tc_str = f"[{seg.get('timecode', '00:00')}] "
            spk_str = f"{seg.get('speaker')}: " if seg.get("speaker") else ""
            txt_str = _sanitize_for_pdf(seg.get("text", ""))

            # Timecode
            pdf.set_font(font_family, "B", 9)
            pdf.set_text_color(79, 70, 229)
            pdf.write(5.5, tc_str)

            # Speaker
            if spk_str:
                pdf.set_font(font_family, "B", 9.5)
                pdf.set_text_color(15, 23, 42)
                pdf.write(5.5, spk_str)

            # Dialogue text
            pdf.set_font(font_family, "", 10)
            pdf.set_text_color(30, 41, 59)
            pdf.write(5.5, f"{txt_str}\n\n")
    else:
        # Fallback teks bersih
        clean_text = _sanitize_for_pdf(data.get("clean_text") or data.get("text") or "(Tidak ada ucapan terdeteksi)")
        pdf.set_font(font_family, "", 10.5)
        pdf.set_text_color(30, 41, 59)
        pdf.multi_cell(0, 6, clean_text)

    buf = io.BytesIO()
    pdf.output(buf)
    buf.seek(0)
    return buf


def generate_csv_export(data: Dict[str, Any]) -> str:
    """Menghasilkan transkrip dalam bentuk tabel CSV (RFC-4180) dengan UTF-8 BOM agar rapi di Microsoft Excel."""
    output = io.StringIO()
    # Tambahkan UTF-8 Byte Order Mark (BOM) agar Excel tidak merusak karakter non-ASCII
    output.write("\ufeff")

    writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)
    writer.writerow([
        "ID",
        "Waktu Mulai (Detik)",
        "Waktu Selesai (Detik)",
        "Timecode",
        "Pembicara",
        "Teks Transkrip",
    ])

    segments = data.get("segments") or []
    if segments:
        for idx, seg in enumerate(segments, start=1):
            writer.writerow([
                seg.get("id", idx),
                round(float(seg.get("start", 0)), 2),
                round(float(seg.get("end", 0)), 2),
                seg.get("timecode", "00:00"),
                seg.get("speaker") or "Pembicara",
                (seg.get("text") or "").strip(),
            ])
    else:
        # Fallback 1 baris
        clean = (data.get("clean_text") or data.get("text") or "").strip()
        writer.writerow([1, 0.0, float(data.get("duration", 0)), "00:00", "Pembicara", clean])

    return output.getvalue()


def generate_txt_export(data: Dict[str, Any], include_header: bool = False) -> str:
    """Menghasilkan teks transkrip biasa (.txt) langsung intinya saja tanpa kata-kata pengantar."""
    clean_text = (data.get("clean_text") or data.get("text") or "").strip()
    if clean_text:
        return clean_text + "\n"
    timecoded = (data.get("timecoded_text") or "").strip()
    return timecoded + "\n" if timecoded else ""


def generate_srt_export(data: Dict[str, Any]) -> str:
    """Menghasilkan subtitle ber-timestamp (.srt) untuk setiap kalimat / segmen."""
    return data.get("srt") or ""


def generate_vtt_export(data: Dict[str, Any]) -> str:
    """Menghasilkan subtitle WebVTT (.vtt) untuk pemutar video atau web."""
    return data.get("vtt") or "WEBVTT\n"


def generate_json_export(data: Dict[str, Any]) -> str:
    """Menghasilkan data transkrip terstruktur (.json) termasuk timestamp dan informasi pembicara."""
    return json.dumps(data, indent=2, ensure_ascii=False)
