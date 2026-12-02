import os
import time
import subprocess
import shutil
import logging
import csv
import re
import html
import html.parser
import tempfile
from pathlib import Path
from typing import Tuple, Optional, List, Dict
from PIL import Image
from pypdf import PdfReader
from docx import Document
from fpdf import FPDF
from pptx import Presentation
import openpyxl
from odf.opendocument import (
    OpenDocumentText,
    OpenDocumentSpreadsheet,
    OpenDocumentPresentation,
    load as load_odf,
)
from odf import text as odf_text, teletype
from odf.text import P
from odf.table import Table, TableRow, TableCell
from odf.draw import Page, Frame, TextBox
from striprtf.striprtf import rtf_to_text
import markdown

from config import DOWNLOAD_DIR

logger = logging.getLogger(__name__)

# Direktori khusus untuk file sementara converter
CONVERTER_TEMP_DIR = DOWNLOAD_DIR / "converter_temp"
CONVERTER_TEMP_DIR.mkdir(parents=True, exist_ok=True)


def cleanup_temp_files(max_age_seconds: int = 3600):
    """Menghapus file sementara converter yang lebih lama dari max_age_seconds."""
    now = time.time()
    for f in CONVERTER_TEMP_DIR.iterdir():
        if f.is_file():
            try:
                if now - f.stat().st_mtime > max_age_seconds:
                    f.unlink()
            except Exception:
                pass


# ==============================================================================
# HELPER: RUNNER LIBREOFFICE HEADLESS DENGAN PROFIL TERISOLASI
# ==============================================================================

def run_libreoffice_convert(
    input_path: str,
    output_path: str,
    target_fmt: str,
    infilter: Optional[str] = None,
    timeout: int = 120
) -> bool:
    """
    Eksekutor konversi universal via LibreOffice Headless CLI.
    Menggunakan direktori profil temporer unik (-env:UserInstallation)
    untuk mencegah file lock collision antar proses concurrent.
    Menghasilkan konversi berkualitas cetak (100% presisi styling, tabel, font, rumus, gambar).
    """
    soffice_bin = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice_bin:
        logger.warning("Perintah 'soffice' / LibreOffice tidak terdeteksi di server.")
        return False

    in_file = Path(input_path).resolve()
    out_file = Path(output_path).resolve()
    out_dir = out_file.parent
    out_dir.mkdir(parents=True, exist_ok=True)

    target_fmt_clean = target_fmt.lower().replace(".", "").strip()

    # Bersihkan file output lama jika ada
    if out_file.exists():
        try:
            out_file.unlink()
        except Exception:
            pass

    with tempfile.TemporaryDirectory(prefix="soffice_prof_") as prof_dir, \
         tempfile.TemporaryDirectory(prefix="soffice_out_") as tmp_out_dir:
        tmp_out = Path(tmp_out_dir)
        cmd = [
            soffice_bin,
            "--headless",
            "--invisible",
            "--nologo",
            "--nofirststartwizard",
            f"-env:UserInstallation=file://{prof_dir}",
        ]
        if infilter:
            cmd.append(f"--infilter={infilter}")

        cmd.extend([
            "--convert-to", target_fmt_clean,
            "--outdir", str(tmp_out),
            str(in_file),
        ])

        try:
            logger.info(f"Menjalankan LibreOffice: {' '.join(cmd)}")
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=timeout,
            )

            if result.returncode != 0:
                logger.error(f"LibreOffice returncode {result.returncode}: {result.stderr}")
                return False

            # Temukan hasil konversi di folder output terisolasi
            produced_files = list(tmp_out.glob(f"*.{target_fmt_clean}"))
            if not produced_files:
                produced_files = [p for p in tmp_out.iterdir() if p.is_file()]

            if produced_files:
                best_file = produced_files[0]
                if out_file.exists():
                    out_file.unlink()
                shutil.move(str(best_file), str(out_file))
                return out_file.exists() and out_file.stat().st_size > 0

            logger.error(f"Berkas hasil LibreOffice tidak ditemukan di: {tmp_out}")
            return False

        except subprocess.TimeoutExpired:
            logger.error(f"LibreOffice timeout (> {timeout}s) untuk: {input_path}")
            return False
        except Exception as e:
            logger.error(f"Gagal saat konversi LibreOffice: {e}", exc_info=True)
            return False


def convert_office_to_pdf_libreoffice(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen perkantoran (DOCX, PPTX, XLSX, ODT, ODP, ODS, RTF, HTML) ke PDF via LibreOffice."""
    return run_libreoffice_convert(input_path, output_path, "pdf")


# ==============================================================================
# HELPER: PEMBUAT DOKUMEN PDF (FPDF DENGAN DUKUNGAN UNICODE)
# ==============================================================================

def create_pdf_writer() -> Tuple[FPDF, bool]:
    """Inisialisasi FPDF dengan font sistem untuk dukungan Unicode."""
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)

    font_candidates = [
        {"regular": "/system/fonts/Roboto-Regular.ttf", "bold": "/system/fonts/Roboto-Bold.ttf", "italic": "/system/fonts/Roboto-Italic.ttf"},
        {"regular": "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "bold": "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "italic": "/usr/share/fonts/truetype/liberation/LiberationSans-Italic.ttf"},
        {"regular": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "bold": "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "italic": None},
        {"regular": "/usr/share/fonts/truetype/freefont/FreeSans.ttf", "bold": "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf", "italic": "/usr/share/fonts/truetype/freefont/FreeSansOblique.ttf"},
        {"regular": "/data/data/com.termux/files/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "bold": "/data/data/com.termux/files/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "italic": "/data/data/com.termux/files/usr/share/fonts/truetype/liberation/LiberationSans-Italic.ttf"},
    ]

    for candidate in font_candidates:
        reg_path = candidate.get("regular")
        if reg_path and os.path.exists(reg_path):
            try:
                pdf.add_font("Roboto", "", reg_path)
                bold_path = candidate.get("bold")
                if bold_path and os.path.exists(bold_path):
                    pdf.add_font("Roboto", "B", bold_path)
                italic_path = candidate.get("italic")
                if italic_path and os.path.exists(italic_path):
                    pdf.add_font("Roboto", "I", italic_path)
                pdf.set_font("Roboto", size=10)
                return pdf, True
            except Exception:
                continue

    pdf.set_font("Helvetica", size=10)
    return pdf, False


def safe_pdf_str(text: str, is_unicode: bool) -> str:
    """Sanitasi string untuk FPDF agar tidak crash pada karakter di luar charset."""
    if is_unicode:
        return text
    return text.encode("latin-1", "replace").decode("latin-1")


def build_pdf_from_paragraphs(paragraphs: List[str], output_path: str, title: Optional[str] = None) -> bool:
    """Membangun file PDF dari daftar paragraf teks."""
    pdf, is_u = create_pdf_writer()
    pdf.add_page()
    font_name = "Roboto" if is_u else "Helvetica"

    if title:
        pdf.set_font(font_name, size=14)
        pdf.multi_cell(0, 8, text=safe_pdf_str(title, is_u))
        pdf.ln(4)
        pdf.set_font(font_name, size=10)

    for p in paragraphs:
        clean = p.strip()
        if not clean:
            pdf.ln(3)
            continue
        pdf.multi_cell(0, 5, text=safe_pdf_str(clean, is_u))
        pdf.ln(1)

    pdf.output(output_path)
    return True


def build_pdf_from_slides(slides_data: List[Dict], output_path: str) -> bool:
    """Membangun file PDF di mana tiap slide presentasi menjadi satu halaman."""
    pdf, is_u = create_pdf_writer()
    font_name = "Roboto" if is_u else "Helvetica"

    for slide in slides_data:
        pdf.add_page()
        idx = slide.get("index", 1)
        title = slide.get("title", f"Slide {idx}")
        pdf.set_font(font_name, size=14)
        pdf.multi_cell(0, 8, text=safe_pdf_str(f"Slide {idx}: {title}", is_u))
        pdf.ln(4)
        pdf.set_font(font_name, size=10)

        texts = slide.get("texts", [])
        for t in texts:
            clean = t.strip()
            if clean:
                pdf.multi_cell(0, 6, text=safe_pdf_str(f"• {clean}", is_u))
                pdf.ln(2)

    pdf.output(output_path)
    return True


def build_pdf_from_table(rows: List[List[str]], output_path: str, title: Optional[str] = None) -> bool:
    """Membangun file PDF dari data tabel matriks (Spreadsheet / CSV)."""
    pdf, is_u = create_pdf_writer()
    pdf.add_page()
    font_name = "Roboto" if is_u else "Helvetica"

    if title:
        pdf.set_font(font_name, size=13)
        pdf.multi_cell(0, 8, text=safe_pdf_str(title, is_u))
        pdf.ln(3)

    pdf.set_font(font_name, size=9)
    if rows:
        display_rows = rows[:250]
        max_cols = max(len(r) for r in display_rows) if display_rows else 0
        sanitized_rows = []
        for r in display_rows:
            padded = list(r) + [""] * (max_cols - len(r))
            sanitized_rows.append([safe_pdf_str(str(cell), is_u) for cell in padded])
        with pdf.table() as table:
            for r in sanitized_rows:
                row = table.row()
                for c in r:
                    row.cell(c)

    pdf.output(output_path)
    return True


# ==============================================================================
# 1. KONVERSI DOKUMEN PDF, WORD (DOCX), & TXT
# ==============================================================================

def convert_pdf_to_docx(input_path: str, output_path: str) -> bool:
    """
    Mengonversi dokumen PDF menjadi file Word (.docx).
    Prioritas 1: LibreOffice dengan filter 'writer_pdf_import' untuk merekonstruksi posisi visual,
                 tabel, bentuk, dan gambar secara presisi tanpa teks berantakan.
    Prioritas 2: Rekonstruksi kalimat cerdas via pypdf & python-docx.
    """
    # 1. Coba LibreOffice dengan pdf import filter
    if run_libreoffice_convert(input_path, output_path, "docx", infilter="writer_pdf_import"):
        if Path(output_path).exists() and Path(output_path).stat().st_size > 1000:
            return True

    # 2. Fallback: Rekonstruksi paragraf cerdas via pypdf
    logger.info("Fallback PDF to DOCX menggunakan pypdf intelligent parsing.")
    reader = PdfReader(input_path)
    doc = Document()

    if len(reader.pages) == 0:
        return False

    has_content = False
    for i, page in enumerate(reader.pages):
        text = page.extract_text()
        if text:
            has_content = True
            if i > 0:
                doc.add_page_break()
            # Gabungkan baris-baris terputus menjadi paragraf mengalir yang rapi
            lines = text.splitlines()
            current_p = []
            for line in lines:
                stripped = line.strip()
                if not stripped:
                    if current_p:
                        doc.add_paragraph(" ".join(current_p))
                        current_p = []
                else:
                    current_p.append(stripped)
            if current_p:
                doc.add_paragraph(" ".join(current_p))

    if not has_content:
        doc.add_paragraph("[Catatan: File PDF ini tidak memiliki teks yang dapat diekstrak atau merupakan pindaian gambar.]")

    doc.save(output_path)
    return True


def convert_docx_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen Word (.docx) menjadi file PDF via LibreOffice atau fallback FPDF."""
    if convert_office_to_pdf_libreoffice(input_path, output_path):
        return True
    try:
        doc = Document(input_path)
        lines = [p.text for p in doc.paragraphs if p.text.strip()]
        return build_pdf_from_paragraphs(lines, output_path)
    except Exception as e:
        logger.error(f"Fallback docx to pdf error: {e}")
        return False


def convert_pdf_to_txt(input_path: str, output_path: str) -> bool:
    """
    Mengekstrak teks dari PDF ke file .txt.
    Menggunakan 'pdftotext -layout' untuk mempertahankan tata letak kolom,
    spasi, dan tabel teks secara akurat.
    """
    pdftotext_bin = shutil.which("pdftotext")
    if pdftotext_bin:
        cmd = [pdftotext_bin, "-layout", str(input_path), str(output_path)]
        try:
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=45)
            if res.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                return True
        except Exception as e:
            logger.warning(f"pdftotext error: {e}, falling back to pypdf")

    # Fallback ke pypdf
    reader = PdfReader(input_path)
    all_text = []
    for i, page in enumerate(reader.pages, 1):
        text = page.extract_text()
        if text:
            all_text.append(f"--- Halaman {i} ---\n" + text.strip())

    result_text = "\n\n".join(all_text) if all_text else "Tidak ada teks yang dapat diekstrak dari PDF ini."
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(result_text)
    return True


def convert_txt_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengubah file teks (.txt) menjadi dokumen PDF."""
    if run_libreoffice_convert(input_path, output_path, "pdf"):
        return True
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        lines = [line.strip() for line in f.readlines() if line.strip()]
    return build_pdf_from_paragraphs(lines, output_path)


def convert_txt_to_docx(input_path: str, output_path: str) -> bool:
    """Mengubah file teks (.txt) menjadi dokumen Word (.docx)."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()

    doc = Document()
    for line in content.splitlines():
        doc.add_paragraph(line)

    doc.save(output_path)
    return True


def convert_docx_to_txt(input_path: str, output_path: str) -> bool:
    """Mengekstrak teks dari file Word (.docx) ke file .txt termasuk tabel."""
    doc = Document(input_path)
    lines = [p.text for p in doc.paragraphs if p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            row_str = " | ".join(c.text.strip() for c in row.cells if c.text.strip())
            if row_str and row_str not in lines:
                lines.append(row_str)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n\n".join(lines))
    return True


def convert_pdf_to_image(input_path: str, output_path: str, target_ext: str) -> bool:
    """
    Merender halaman PDF menjadi gambar berkualitas tinggi (PNG / JPG).
    Menggunakan 'pdftoppm' pada 150 DPI untuk hasil yang sangat jernih,
    menampilkan tata letak asli, vektor, dan font secara sempurna.
    """
    target_ext = target_ext.lower().replace(".", "")
    pdftoppm_bin = shutil.which("pdftoppm")
    if pdftoppm_bin:
        out_dir = Path(output_path).parent
        prefix = str(out_dir / f"ppm_{int(time.time()*1000)}")
        flag = "-jpeg" if target_ext in ["jpg", "jpeg"] else "-png"
        cmd = [pdftoppm_bin, flag, "-r", "150", "-f", "1", "-l", "1", str(input_path), prefix]
        try:
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=45)
            if res.returncode == 0:
                candidates = list(out_dir.glob(f"{Path(prefix).name}*"))
                if candidates:
                    if Path(output_path).exists():
                        Path(output_path).unlink()
                    candidates[0].rename(output_path)
                    return True
        except Exception as e:
            logger.warning(f"pdftoppm error: {e}, falling back to pillow")

    # Fallback jika pdftoppm tidak tersedia
    reader = PdfReader(input_path)
    extracted_images = []
    for page in reader.pages:
        for img_obj in page.images:
            extracted_images.append(img_obj)

    if extracted_images:
        import io
        first_img = extracted_images[0]
        try:
            with Image.open(io.BytesIO(first_img.data)) as p_img:
                fmt = "JPEG" if target_ext in ["jpg", "jpeg"] else "PNG"
                if fmt == "JPEG" and p_img.mode != "RGB":
                    p_img = p_img.convert("RGB")
                p_img.save(output_path, fmt)
                return True
        except Exception:
            with open(output_path, "wb") as f:
                f.write(first_img.data)
            return True

    page1_text = reader.pages[0].extract_text() if len(reader.pages) > 0 else "Halaman PDF Kosong"
    img = Image.new("RGB", (1000, 1400), color=(255, 255, 255))
    from PIL import ImageDraw
    draw = ImageDraw.Draw(img)
    draw.text((30, 40), page1_text[:2000] if page1_text else "Pratinjau PDF", fill=(0, 0, 0))
    fmt = "JPEG" if target_ext in ["jpg", "jpeg"] else "PNG"
    img.save(output_path, fmt)
    return True


# ==============================================================================
# 2. PRESENTASI POWERPOINT (PPTX) & OPENDOCUMENT (ODP)
# ==============================================================================

def extract_pptx_slides(input_path: str) -> List[Dict]:
    """Mengekstrak data teks per slide dari file PowerPoint (.pptx)."""
    prs = Presentation(input_path)
    slides_data = []
    for idx, slide in enumerate(prs.slides, 1):
        title = ""
        slide_texts = []
        if slide.shapes.title and slide.shapes.title.text:
            title = slide.shapes.title.text.strip()
        for shape in slide.shapes:
            if shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    txt = paragraph.text.strip()
                    if txt and txt != title and txt not in slide_texts:
                        slide_texts.append(txt)
            elif getattr(shape, "has_table", False):
                for row in shape.table.rows:
                    row_txt = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_txt and row_txt not in slide_texts:
                        slide_texts.append(row_txt)
        slides_data.append({"index": idx, "title": title or f"Slide {idx}", "texts": slide_texts})
    return slides_data


def convert_pptx_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi presentasi PowerPoint (.pptx) menjadi file PDF via LibreOffice."""
    return convert_office_to_pdf_libreoffice(input_path, output_path)


def convert_pptx_to_odp(input_path: str, output_path: str) -> bool:
    """Mengonversi presentasi PowerPoint (.pptx) ke OpenDocument Presentation (.odp) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "odp"):
        return True
    slides = extract_pptx_slides(input_path)
    odp = OpenDocumentPresentation()
    for s in slides:
        page = Page(masterpagename="Default")
        tf = Frame(width="24cm", height="3cm", x="1cm", y="1cm")
        tb1 = TextBox()
        tb1.addElement(P(text=s["title"]))
        tf.addElement(tb1)
        page.addElement(tf)

        if s["texts"]:
            cf = Frame(width="24cm", height="12cm", x="1cm", y="4.5cm")
            tb2 = TextBox()
            for t in s["texts"]:
                tb2.addElement(P(text=t))
            cf.addElement(tb2)
            page.addElement(cf)
        odp.presentation.addElement(page)
    odp.save(output_path)
    return True


def convert_pptx_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi slide PPTX menjadi outline terstruktur di Word (.docx)."""
    slides = extract_pptx_slides(input_path)
    doc = Document()
    for s in slides:
        doc.add_heading(s["title"], level=1)
        for t in s["texts"]:
            doc.add_paragraph(t, style="List Bullet")
        doc.add_paragraph("")
    doc.save(output_path)
    return True


def convert_pptx_to_txt(input_path: str, output_path: str) -> bool:
    """Mengekstrak teks PPTX ke file .txt."""
    slides = extract_pptx_slides(input_path)
    lines = []
    for s in slides:
        lines.append(f"=== {s['title']} ===")
        for t in s["texts"]:
            lines.append(f"• {t}")
        lines.append("")
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return True


def convert_pdf_to_pptx(input_path: str, output_path: str) -> bool:
    """Mengonversi halaman PDF menjadi slide presentasi PPTX via LibreOffice dengan fallback python-pptx."""
    if run_libreoffice_convert(input_path, output_path, "pptx", infilter="impress_pdf_import"):
        if Path(output_path).exists() and Path(output_path).stat().st_size > 0:
            return True

    reader = PdfReader(input_path)
    prs = Presentation()
    for i, page in enumerate(reader.pages, 1):
        text = page.extract_text() or ""
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        slide.shapes.title.text = f"Halaman {i}"
        if len(slide.placeholders) > 1:
            slide.placeholders[1].text = text[:1500] if text else "(Halaman pindaian / tanpa teks)"
    prs.save(output_path)
    return True


def extract_odp_slides(input_path: str) -> List[Dict]:
    """Mengekstrak data teks per slide dari file OpenDocument Presentation (.odp)."""
    loaded = load_odf(input_path)
    pages = loaded.getElementsByType(Page)
    slides_data = []
    for idx, page in enumerate(pages, 1):
        p_elems = page.getElementsByType(P)
        texts = [teletype.extractText(elem).strip() for elem in p_elems if teletype.extractText(elem).strip()]
        title = texts[0] if texts else f"Slide {idx}"
        body = texts[1:] if len(texts) > 1 else []
        slides_data.append({"index": idx, "title": title, "texts": body})
    return slides_data


def convert_odp_to_pptx(input_path: str, output_path: str) -> bool:
    """Mengonversi file ODP ke format PowerPoint (.pptx) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "pptx"):
        return True
    slides = extract_odp_slides(input_path)
    prs = Presentation()
    for s in slides:
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        slide.shapes.title.text = s["title"]
        if len(slide.placeholders) > 1 and s["texts"]:
            slide.placeholders[1].text = "\n".join(s["texts"])
    prs.save(output_path)
    return True


def convert_odp_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi presentasi OpenDocument (.odp) ke PDF via LibreOffice."""
    return convert_office_to_pdf_libreoffice(input_path, output_path)


def convert_odp_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi file ODP ke dokumen Word (.docx)."""
    slides = extract_odp_slides(input_path)
    doc = Document()
    for s in slides:
        doc.add_heading(s["title"], level=1)
        for t in s["texts"]:
            doc.add_paragraph(t, style="List Bullet")
        doc.add_paragraph("")
    doc.save(output_path)
    return True


def convert_odp_to_txt(input_path: str, output_path: str) -> bool:
    """Mengekstrak teks ODP ke file .txt."""
    slides = extract_odp_slides(input_path)
    lines = []
    for s in slides:
        lines.append(f"=== {s['title']} ===")
        for t in s["texts"]:
            lines.append(f"• {t}")
        lines.append("")
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return True


# ==============================================================================
# 3. OPENDOCUMENT TEXT (ODT)
# ==============================================================================

def extract_odt_paragraphs(input_path: str) -> List[str]:
    """Mengekstrak teks paragraf dari dokumen OpenDocument Text (.odt)."""
    loaded = load_odf(input_path)
    paragraphs = []
    for elem in loaded.getElementsByType(P):
        txt = teletype.extractText(elem).strip()
        if txt:
            paragraphs.append(txt)
    return paragraphs


def create_odt_from_paragraphs(paragraphs: List[str], output_path: str) -> bool:
    """Membuat file .odt dari daftar paragraf teks."""
    odt = OpenDocumentText()
    for p in paragraphs:
        clean = p.strip()
        if clean:
            odt.text.addElement(P(text=clean))
    odt.save(output_path)
    return True


def convert_odt_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen ODT menjadi dokumen Word (.docx) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "docx"):
        return True
    paras = extract_odt_paragraphs(input_path)
    doc = Document()
    for p in paras:
        doc.add_paragraph(p)
    doc.save(output_path)
    return True


def convert_odt_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen OpenDocument Text (.odt) menjadi PDF via LibreOffice."""
    return convert_office_to_pdf_libreoffice(input_path, output_path)


def convert_odt_to_txt(input_path: str, output_path: str) -> bool:
    """Mengekstrak teks dari file ODT ke file .txt."""
    paras = extract_odt_paragraphs(input_path)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n\n".join(paras))
    return True


def convert_odt_to_html(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen ODT menjadi halaman HTML via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "html"):
        return True
    paras = extract_odt_paragraphs(input_path)
    body = "\n".join(f"<p>{html.escape(p)}</p>" for p in paras)
    html_content = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        "<style>body{font-family:sans-serif;line-height:1.6;padding:20px;max-width:800px;margin:auto;}</style></head>"
        f"<body>{body}</body></html>"
    )
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    return True


def convert_odt_to_md(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen ODT menjadi file Markdown (.md)."""
    paras = extract_odt_paragraphs(input_path)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n\n".join(paras))
    return True


def convert_docx_to_odt(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen Word (.docx) menjadi OpenDocument Text (.odt) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "odt"):
        return True
    doc = Document(input_path)
    paras = [p.text for p in doc.paragraphs if p.text.strip()]
    return create_odt_from_paragraphs(paras, output_path)


def convert_pdf_to_odt(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen PDF menjadi OpenDocument Text (.odt) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "odt", infilter="writer_pdf_import"):
        return True
    reader = PdfReader(input_path)
    paras = []
    for page in reader.pages:
        txt = page.extract_text()
        if txt:
            paras.extend([l.strip() for l in txt.splitlines() if l.strip()])
    return create_odt_from_paragraphs(paras, output_path)


def convert_txt_to_odt(input_path: str, output_path: str) -> bool:
    """Mengonversi teks biasa (.txt) menjadi dokumen ODT."""
    if run_libreoffice_convert(input_path, output_path, "odt"):
        return True
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        lines = [l.strip() for l in f.readlines() if l.strip()]
    return create_odt_from_paragraphs(lines, output_path)


# ==============================================================================
# 4. SPREADSHEET & TABEL (EXCEL XLSX, OPENDOCUMENT ODS, CSV)
# ==============================================================================

def read_csv_rows(input_path: str) -> List[List[str]]:
    """Membaca isi file CSV menjadi matriks baris."""
    rows = []
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        reader = csv.reader(f)
        for r in reader:
            rows.append(r)
    return rows


def read_xlsx_rows(input_path: str) -> List[List[str]]:
    """Membaca lembar aktif spreadsheet Excel (.xlsx)."""
    wb = openpyxl.load_workbook(input_path, data_only=True)
    ws = wb.active
    rows = []
    for r in ws.iter_rows(values_only=True):
        row_str = [str(val) if val is not None else "" for val in r]
        if any(row_str):
            rows.append(row_str)
    return rows


def read_ods_rows(input_path: str) -> List[List[str]]:
    """Membaca baris tabel dari file OpenDocument Spreadsheet (.ods)."""
    loaded = load_odf(input_path)
    rows = []
    for r in loaded.getElementsByType(TableRow):
        cells = [teletype.extractText(c).strip() for c in r.getElementsByType(TableCell)]
        if any(cells):
            rows.append(cells)
    return rows


def write_csv_rows(rows: List[List[str]], output_path: str) -> bool:
    """Menuliskan data baris ke file CSV."""
    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        for r in rows:
            writer.writerow(r)
    return True


def write_xlsx_rows(rows: List[List[str]], output_path: str) -> bool:
    """Menuliskan data baris ke spreadsheet Excel (.xlsx)."""
    wb = openpyxl.Workbook()
    ws = wb.active
    for r in rows:
        ws.append(r)
    wb.save(output_path)
    return True


def write_ods_rows(rows: List[List[str]], output_path: str) -> bool:
    """Menuliskan data baris ke OpenDocument Spreadsheet (.ods)."""
    ods = OpenDocumentSpreadsheet()
    table = Table(name="Sheet1")
    for r in rows:
        r_elem = TableRow()
        for cell in r:
            c_elem = TableCell(valuetype="string")
            c_elem.addElement(P(text=str(cell)))
            r_elem.addElement(c_elem)
        table.addElement(r_elem)
    ods.spreadsheet.addElement(table)
    ods.save(output_path)
    return True


def write_table_to_txt(rows: List[List[str]], output_path: str) -> bool:
    """Menuliskan data tabel berformat tab-separated ke file teks .txt."""
    lines = ["\t".join(r) for r in rows]
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return True


def convert_spreadsheet(input_path: str, output_path: str, src_ext: str, target_ext: str) -> bool:
    """
    Engine konversi tabel antar format XLSX, ODS, CSV, PDF, dan TXT.
    Menggunakan LibreOffice Headless untuk akurasi rendering tabel dan rumus 100%.
    """
    # 1. Coba LibreOffice terlebih dahulu
    if target_ext in ["pdf", "ods", "xlsx", "csv"]:
        if run_libreoffice_convert(input_path, output_path, target_ext):
            return True

    # 2. Fallback menggunakan modul openpyxl / csv internal
    if src_ext == "csv":
        rows = read_csv_rows(input_path)
    elif src_ext == "xlsx":
        rows = read_xlsx_rows(input_path)
    elif src_ext == "ods":
        rows = read_ods_rows(input_path)
    else:
        return False

    if target_ext == "csv":
        return write_csv_rows(rows, output_path)
    elif target_ext == "xlsx":
        return write_xlsx_rows(rows, output_path)
    elif target_ext == "ods":
        return write_ods_rows(rows, output_path)
    elif target_ext == "pdf":
        return build_pdf_from_table(rows, output_path)
    elif target_ext == "txt":
        return write_table_to_txt(rows, output_path)
    return False


# ==============================================================================
# 5. RICH TEXT FORMAT (RTF)
# ==============================================================================

def text_to_rtf(text: str) -> str:
    escaped = ""
    for ch in text:
        if ch == "\n":
            escaped += "\\par\n"
        elif ch in ("\\", "{", "}"):
            escaped += "\\" + ch
        elif ord(ch) < 128:
            escaped += ch
        else:
            escaped += f"\\u{ord(ch)}?"
    return "{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0\\fnil\\fcharset0 Arial;}}\\f0\\fs22 " + escaped + "\n}"

def read_rtf_text(input_path: str) -> str:
    """Mengekstrak teks bersih dari file dokumen RTF."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    return rtf_to_text(content)


def convert_rtf_to_txt(input_path: str, output_path: str) -> bool:
    """Mengonversi file RTF menjadi teks biasa (.txt)."""
    txt = read_rtf_text(input_path)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(txt)
    return True


def convert_rtf_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi file RTF menjadi dokumen Word (.docx) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "docx"):
        return True
    txt = read_rtf_text(input_path)
    doc = Document()
    for line in txt.splitlines():
        doc.add_paragraph(line)
    doc.save(output_path)
    return True


def convert_rtf_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen RTF menjadi file PDF via LibreOffice."""
    return convert_office_to_pdf_libreoffice(input_path, output_path)


def convert_rtf_to_odt(input_path: str, output_path: str) -> bool:
    """Mengonversi file RTF menjadi dokumen OpenDocument Text (.odt) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "odt"):
        return True
    txt = read_rtf_text(input_path)
    return create_odt_from_paragraphs(txt.splitlines(), output_path)


def convert_to_rtf(input_path: str, output_path: str, src_ext: str) -> bool:
    """Mengonversi dokumen DOCX, ODT, atau TXT menjadi dokumen RTF via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "rtf"):
        return True
    if src_ext == "docx":
        doc = Document(input_path)
        lines = [p.text for p in doc.paragraphs if p.text.strip()]
        raw_text = "\n\n".join(lines)
    elif src_ext == "odt":
        raw_text = "\n\n".join(extract_odt_paragraphs(input_path))
    else:
        with open(input_path, "r", encoding="utf-8", errors="replace") as f:
            raw_text = f.read()

    rtf_content = text_to_rtf(raw_text)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(rtf_content)
    return True


# ==============================================================================
# 6. MARKDOWN (MD) & WEB HTML
# ==============================================================================

class HTMLToMarkdownParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.output = []
        self.tag_stack = []

    def handle_starttag(self, tag, attrs):
        self.tag_stack.append(tag)
        if tag in ["h1", "h2", "h3", "h4", "h5", "h6"]:
            level = int(tag[1])
            self.output.append(f"\n\n{'#' * level} ")
        elif tag == "p":
            self.output.append("\n\n")
        elif tag == "li":
            self.output.append("\n- ")
        elif tag in ["b", "strong"]:
            self.output.append("**")
        elif tag in ["i", "em"]:
            self.output.append("*")
        elif tag == "code":
            self.output.append("`")
        elif tag == "pre":
            self.output.append("\n```\n")

    def handle_endtag(self, tag):
        if self.tag_stack and self.tag_stack[-1] == tag:
            self.tag_stack.pop()
        if tag in ["b", "strong"]:
            self.output.append("**")
        elif tag in ["i", "em"]:
            self.output.append("*")
        elif tag == "code":
            self.output.append("`")
        elif tag == "pre":
            self.output.append("\n```\n")
        elif tag in ["p", "h1", "h2", "h3", "h4", "h5", "h6"]:
            self.output.append("\n")

    def handle_data(self, data):
        self.output.append(data)

    def get_markdown(self) -> str:
        text = "".join(self.output)
        return re.sub(r"\n{3,}", "\n\n", text).strip()


def convert_md_to_html(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen Markdown (.md) menjadi halaman web HTML terformat."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        md_text = f.read()
    body = markdown.markdown(md_text, extensions=["tables", "fenced_code"])
    html_content = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        "<style>body{font-family:sans-serif;line-height:1.6;padding:20px;max-width:800px;margin:auto;}"
        "pre{background:#f4f4f4;padding:10px;border-radius:5px;}table{border-collapse:collapse;width:100%;}"
        "th,td{border:1px solid #ddd;padding:8px;text-align:left;}</style></head>"
        f"<body>{body}</body></html>"
    )
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    return True


def convert_md_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi file Markdown (.md) menjadi dokumen Word (.docx)."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        lines = f.readlines()
    doc = Document()
    for line in lines:
        stripped = line.rstrip()
        if stripped.startswith("### "):
            doc.add_heading(stripped[4:], level=3)
        elif stripped.startswith("## "):
            doc.add_heading(stripped[3:], level=2)
        elif stripped.startswith("# "):
            doc.add_heading(stripped[2:], level=1)
        elif stripped.startswith("- ") or stripped.startswith("* "):
            doc.add_paragraph(stripped[2:], style="List Bullet")
        else:
            if stripped:
                doc.add_paragraph(stripped)
    doc.save(output_path)
    return True


def convert_md_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen Markdown (.md) menjadi PDF via HTML & LibreOffice."""
    # Konversi dulu ke HTML lalu gunakan LibreOffice
    temp_html = Path(output_path).with_suffix(".temp.html")
    try:
        convert_md_to_html(input_path, str(temp_html))
        if run_libreoffice_convert(str(temp_html), output_path, "pdf"):
            return True
    except Exception:
        pass
    finally:
        if temp_html.exists():
            temp_html.unlink()

    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        lines = [l.strip() for l in f.readlines() if l.strip()]
    return build_pdf_from_paragraphs(lines, output_path)


def convert_docx_to_html(input_path: str, output_path: str) -> bool:
    """Mengonversi dokumen Word (.docx) menjadi halaman web HTML via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "html"):
        return True
    doc = Document(input_path)
    body_parts = []
    for p in doc.paragraphs:
        txt = p.text.strip()
        if not txt:
            continue
        style_name = p.style.name if p.style else ""
        escaped = html.escape(txt)
        if "Heading 1" in style_name:
            body_parts.append(f"<h1>{escaped}</h1>")
        elif "Heading 2" in style_name:
            body_parts.append(f"<h2>{escaped}</h2>")
        elif "Heading 3" in style_name:
            body_parts.append(f"<h3>{escaped}</h3>")
        else:
            body_parts.append(f"<p>{escaped}</p>")
    html_content = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        "<style>body{font-family:sans-serif;line-height:1.6;padding:20px;max-width:800px;margin:auto;}</style></head>"
        f"<body>{''.join(body_parts)}</body></html>"
    )
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    return True


def convert_docx_to_md(input_path: str, output_path: str) -> bool:
    doc = Document(input_path)
    md_lines = []
    for p in doc.paragraphs:
        txt = p.text.strip()
        if not txt:
            continue
        style_name = p.style.name if p.style else ""
        if "Heading 1" in style_name:
            md_lines.append(f"# {txt}\n")
        elif "Heading 2" in style_name:
            md_lines.append(f"## {txt}\n")
        elif "Heading 3" in style_name:
            md_lines.append(f"### {txt}\n")
        else:
            md_lines.append(f"{txt}\n")
    for table in doc.tables:
        for row in table.rows:
            row_str = " | ".join(c.text.strip() for c in row.cells if c.text.strip())
            if row_str:
                md_lines.append(f"| {row_str} |\n")
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines))
    return True


def convert_html_to_md(input_path: str, output_path: str) -> bool:
    """Mengonversi file HTML menjadi format Markdown (.md)."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    parser = HTMLToMarkdownParser()
    parser.feed(content)
    md = parser.get_markdown()
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(md)
    return True


def convert_html_to_docx(input_path: str, output_path: str) -> bool:
    """Mengonversi file HTML menjadi dokumen Word (.docx) via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "docx"):
        return True
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    parser = HTMLToMarkdownParser()
    parser.feed(content)
    md = parser.get_markdown()
    doc = Document()
    for line in md.splitlines():
        st = line.strip()
        if st.startswith("### "):
            doc.add_heading(st[4:], level=3)
        elif st.startswith("## "):
            doc.add_heading(st[3:], level=2)
        elif st.startswith("# "):
            doc.add_heading(st[2:], level=1)
        elif st.startswith("- "):
            doc.add_paragraph(st[2:], style="List Bullet")
        elif st:
            doc.add_paragraph(st)
    doc.save(output_path)
    return True


def convert_html_to_pdf(input_path: str, output_path: str) -> bool:
    """Mengonversi file HTML menjadi PDF via LibreOffice."""
    if run_libreoffice_convert(input_path, output_path, "pdf"):
        return True
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    parser = HTMLToMarkdownParser()
    parser.feed(content)
    md = parser.get_markdown()
    return build_pdf_from_paragraphs(md.splitlines(), output_path)


def convert_html_to_txt(input_path: str, output_path: str) -> bool:
    """Mengekstrak teks bersih dari dokumen HTML ke file .txt."""
    with open(input_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    txt = re.sub(r"<[^>]+>", " ", content)
    txt = re.sub(r"\s+", " ", txt).strip()
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(txt)
    return True


# ==============================================================================
# 7. KONVERSI GAMBAR (PILLOW DENGAN HANDLING TRANSPARANSI CERDAS)
# ==============================================================================

def convert_image(input_path: str, output_path: str, target_ext: str) -> bool:
    """
    Mengonversi format gambar dengan Pillow.
    Menangani channel transparansi (RGBA/LA/P) secara cerdas dengan komposit latar putih
    agar gambar tidak menghasilkan background hitam kotak saat dikonversi ke JPEG/BMP/PDF.
    Mendukung preservasi frame animasi untuk format WebP dan GIF.
    Mendukung normalisasi mode CMYK/YCbCr untuk format PNG/GIF/WebP.
    """
    target_ext = target_ext.lower().replace(".", "").strip()
    with Image.open(input_path) as img:
        is_anim = getattr(img, "is_animated", False)

        # Normalisasi mode CMYK / YCbCr ke RGB agar tidak crash saat disimpan ke PNG/GIF
        if img.mode in ("CMYK", "YCbCr"):
            img = img.convert("RGB")

        if target_ext in ["jpg", "jpeg", "bmp", "pdf"]:
            if img.mode in ("RGBA", "LA", "P"):
                background = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode == "P":
                    img = img.convert("RGBA")
                alpha = img.split()[-1] if "A" in img.mode else None
                if alpha:
                    background.paste(img, mask=alpha)
                else:
                    background.paste(img)
                img = background
            elif img.mode != "RGB":
                img = img.convert("RGB")

        if target_ext in ["jpg", "jpeg"]:
            img.save(output_path, "JPEG", quality=92)
        elif target_ext == "png":
            img.save(output_path, "PNG", optimize=True)
        elif target_ext == "webp":
            if is_anim:
                img.save(output_path, "WEBP", save_all=True)
            else:
                img.save(output_path, "WEBP", quality=90)
        elif target_ext == "bmp":
            img.save(output_path, "BMP")
        elif target_ext == "pdf":
            img.save(output_path, "PDF", resolution=100.0)
        elif target_ext in ["tiff", "tif"]:
            img.save(output_path, "TIFF")
        elif target_ext == "gif":
            if img.mode not in ("P", "L", "RGB", "RGBA"):
                img = img.convert("RGB")
            img.save(output_path, "GIF")
        elif target_ext == "ico":
            icon_img = img.copy()
            if icon_img.mode not in ("RGBA", "RGB"):
                icon_img = icon_img.convert("RGBA")
            sizes = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
            icon_img.save(output_path, format="ICO", sizes=sizes)
        else:
            img.save(output_path)
    return True


# ==============================================================================
# 8. KONVERSI AUDIO & VIDEO (FFMPEG DENGAN PARAMETER OPTIMAL)
# ==============================================================================

def has_audio_stream(file_path: str) -> bool:
    """Mengecek apakah berkas media memiliki trek audio."""
    try:
        cmd = [
            "ffprobe", "-v", "error", "-select_streams", "a",
            "-show_entries", "stream=codec_name",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(file_path)
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
        return bool(res.stdout.strip())
    except Exception:
        return True


def convert_media_ffmpeg(input_path: str, output_path: str, target_ext: str) -> Tuple[bool, Optional[str]]:
    """
    Mengonversi file audio atau video menggunakan engine FFmpeg.
    Mendukung ekstraksi audio murni (-vn), transkoding lossless/high-bitrate,
    serta pembuatan GIF animasi 2-pass palet lanczos berkualitas tinggi tanpa artefak warna.
    Mengembalikan (success: bool, error_message: Optional[str])
    """
    target_ext = target_ext.lower().replace(".", "").strip()
    src_ext = Path(input_path).suffix.lower().replace(".", "").strip()

    # Jika target adalah format audio dan input video/animasi, pastikan ada trek suara
    audio_targets = ["mp3", "m4a", "wav", "ogg", "flac", "aac"]
    if target_ext in audio_targets and src_ext in ["mp4", "mkv", "webm", "mov", "avi", "flv", "gif"]:
        if src_ext == "gif":
            return False, "Berkas animasi GIF tidak memiliki trek audio (suara) untuk diekstrak."
        if not has_audio_stream(input_path):
            return False, "Berkas video ini tidak memiliki trek audio (suara) untuk diekstrak ke format audio."

    cmd = ["ffmpeg", "-y", "-i", input_path]

    if target_ext == "gif":
        # Two-pass palette generation untuk animasi GIF super jernih dengan penskalaan adaptif genap (dibatasi 30 detik agar hemat RAM)
        cmd += ["-t", "30", "-vf", "fps=15,scale='min(480,iw)':-2:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse", output_path]
    elif target_ext == "mp4" and src_ext == "gif":
        cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-movflags", "+faststart", output_path]
    elif target_ext == "mp3":
        cmd += ["-vn", "-acodec", "libmp3lame", "-b:a", "192k", output_path]
    elif target_ext in ["m4a", "aac"]:
        cmd += ["-vn", "-acodec", "aac", "-b:a", "192k", output_path]
    elif target_ext == "wav":
        cmd += ["-vn", "-acodec", "pcm_s16le", output_path]
    elif target_ext == "ogg":
        cmd += ["-vn", "-acodec", "libvorbis", "-q:a", "5", output_path]
    elif target_ext == "flac":
        cmd += ["-vn", "-acodec", "flac", output_path]
    elif target_ext in ["mp4", "mkv"]:
        cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output_path]
    elif target_ext == "webm":
        cmd += ["-c:v", "libvpx", "-b:v", "1M", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:a", "libvorbis", output_path]
    else:
        cmd.append(output_path)

    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=180)
        if result.returncode != 0:
            err_msg = result.stderr.strip().splitlines()[-1] if result.stderr.strip() else "Gagal memproses media FFmpeg."
            logger.error(f"FFmpeg error: {result.stderr[:400]}")
            return False, err_msg
        ok = os.path.exists(output_path) and os.path.getsize(output_path) > 0
        return ok, None if ok else "Berkas hasil FFmpeg kosong atau tidak terbentuk."
    except subprocess.TimeoutExpired:
        logger.error(f"FFmpeg timeout untuk berkas: {input_path}")
        return False, "Waktu proses konversi media melebihi batas (timeout)."
    except Exception as e:
        logger.error(f"FFmpeg exception: {e}", exc_info=True)
        return False, str(e)


# ==============================================================================
# ENGINE DISPATCHER UTAMA
# ==============================================================================

def perform_conversion_sync(input_path: str, target_ext: str) -> Tuple[bool, Optional[str], str]:
    """
    Eksekusi konversi file sinkron dengan verifikasi integritas hasil.
    Mengembalikan (success: bool, output_file_path: Optional[str], message: str)
    """
    input_file = Path(input_path)
    if not input_file.exists():
        return False, None, "File input tidak ditemukan."

    src_ext = input_file.suffix.lower().replace(".", "").strip()
    target_ext = target_ext.lower().replace(".", "").strip()

    if src_ext == target_ext:
        return False, None, "Format asal dan format tujuan sama."

    output_filename = f"{input_file.stem}_converted.{target_ext}"
    output_path = str(CONVERTER_TEMP_DIR / output_filename)

    logger.info(f"Memulai konversi: {input_file.name} ({src_ext}) -> .{target_ext}")

    try:
        ok = False

        # --- A. KATEGORI SPREADSHEET & TABEL (XLSX, ODS, CSV) ---
        if src_ext in ["xlsx", "ods", "csv"] and target_ext in ["xlsx", "ods", "csv", "pdf", "txt"]:
            ok = convert_spreadsheet(input_path, output_path, src_ext, target_ext)

        # --- B. KATEGORI PRESENTASI (PPTX, ODP) ---
        elif src_ext == "pptx":
            if target_ext == "pdf":
                ok = convert_pptx_to_pdf(input_path, output_path)
            elif target_ext == "docx":
                ok = convert_pptx_to_docx(input_path, output_path)
            elif target_ext == "odp":
                ok = convert_pptx_to_odp(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_pptx_to_txt(input_path, output_path)

        elif src_ext == "odp":
            if target_ext == "pptx":
                ok = convert_odp_to_pptx(input_path, output_path)
            elif target_ext == "pdf":
                ok = convert_odp_to_pdf(input_path, output_path)
            elif target_ext == "docx":
                ok = convert_odp_to_docx(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_odp_to_txt(input_path, output_path)

        # --- C. KATEGORI PDF ---
        elif src_ext == "pdf":
            if target_ext == "docx":
                ok = convert_pdf_to_docx(input_path, output_path)
            elif target_ext == "odt":
                ok = convert_pdf_to_odt(input_path, output_path)
            elif target_ext == "pptx":
                ok = convert_pdf_to_pptx(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_pdf_to_txt(input_path, output_path)
            elif target_ext in ["png", "jpg", "jpeg"]:
                ok = convert_pdf_to_image(input_path, output_path, target_ext)

        # --- D. KATEGORI WORD (DOCX) ---
        elif src_ext == "docx":
            if target_ext == "pdf":
                ok = convert_docx_to_pdf(input_path, output_path)
            elif target_ext == "odt":
                ok = convert_docx_to_odt(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_docx_to_txt(input_path, output_path)
            elif target_ext == "html":
                ok = convert_docx_to_html(input_path, output_path)
            elif target_ext == "md":
                ok = convert_docx_to_md(input_path, output_path)
            elif target_ext == "rtf":
                ok = convert_to_rtf(input_path, output_path, src_ext)

        # --- E. KATEGORI OPENDOCUMENT TEXT (ODT) ---
        elif src_ext == "odt":
            if target_ext == "docx":
                ok = convert_odt_to_docx(input_path, output_path)
            elif target_ext == "pdf":
                ok = convert_odt_to_pdf(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_odt_to_txt(input_path, output_path)
            elif target_ext == "html":
                ok = convert_odt_to_html(input_path, output_path)
            elif target_ext == "md":
                ok = convert_odt_to_md(input_path, output_path)
            elif target_ext == "rtf":
                ok = convert_to_rtf(input_path, output_path, src_ext)

        # --- F. KATEGORI RICH TEXT FORMAT (RTF) ---
        elif src_ext == "rtf":
            if target_ext == "docx":
                ok = convert_rtf_to_docx(input_path, output_path)
            elif target_ext == "pdf":
                ok = convert_rtf_to_pdf(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_rtf_to_txt(input_path, output_path)
            elif target_ext == "odt":
                ok = convert_rtf_to_odt(input_path, output_path)

        # --- G. KATEGORI TEKS POLOS (TXT) ---
        elif src_ext == "txt":
            if target_ext == "pdf":
                ok = convert_txt_to_pdf(input_path, output_path)
            elif target_ext == "docx":
                ok = convert_txt_to_docx(input_path, output_path)
            elif target_ext == "odt":
                ok = convert_txt_to_odt(input_path, output_path)
            elif target_ext == "md":
                with open(input_path, "r", encoding="utf-8", errors="replace") as f_in, open(output_path, "w", encoding="utf-8") as f_out:
                    f_out.write(f_in.read())
                ok = True
            elif target_ext == "html":
                with open(input_path, "r", encoding="utf-8", errors="replace") as f_in:
                    lines = [f"<p>{html.escape(l.strip())}</p>" for l in f_in.readlines() if l.strip()]
                with open(output_path, "w", encoding="utf-8") as f_out:
                    f_out.write("<!DOCTYPE html><html><body>" + "".join(lines) + "</body></html>")
                ok = True
            elif target_ext == "rtf":
                ok = convert_to_rtf(input_path, output_path, src_ext)

        # --- H. KATEGORI MARKDOWN (MD) ---
        elif src_ext == "md":
            if target_ext == "docx":
                ok = convert_md_to_docx(input_path, output_path)
            elif target_ext == "pdf":
                ok = convert_md_to_pdf(input_path, output_path)
            elif target_ext == "html":
                ok = convert_md_to_html(input_path, output_path)
            elif target_ext == "txt":
                with open(input_path, "r", encoding="utf-8", errors="replace") as f_in, open(output_path, "w", encoding="utf-8") as f_out:
                    f_out.write(f_in.read())
                ok = True
            elif target_ext == "odt":
                ok = convert_txt_to_odt(input_path, output_path)

        # --- I. KATEGORI HTML (HTML / HTM) ---
        elif src_ext in ["html", "htm"]:
            if target_ext == "docx":
                ok = convert_html_to_docx(input_path, output_path)
            elif target_ext == "pdf":
                ok = convert_html_to_pdf(input_path, output_path)
            elif target_ext == "txt":
                ok = convert_html_to_txt(input_path, output_path)
            elif target_ext == "md":
                ok = convert_html_to_md(input_path, output_path)

        # --- I2. KATEGORI DOKUMEN LEGACY OFFICE (DOC, XLS, PPT) ---
        elif src_ext == "doc" and target_ext in ["docx", "pdf", "odt", "txt", "rtf"]:
            ok = run_libreoffice_convert(input_path, output_path, target_ext)

        elif src_ext == "xls" and target_ext in ["xlsx", "pdf", "csv", "ods"]:
            ok = run_libreoffice_convert(input_path, output_path, target_ext)

        elif src_ext == "ppt" and target_ext in ["pptx", "pdf", "odp"]:
            ok = run_libreoffice_convert(input_path, output_path, target_ext)

        # --- J. KATEGORI GAMBAR (PILLOW) ---
        elif src_ext in ["jpg", "jpeg", "png", "webp", "bmp", "tiff", "tif", "ico", "gif"] and target_ext in [
            "jpg", "jpeg", "png", "webp", "bmp", "ico", "pdf", "tiff", "tif", "gif"
        ]:
            ok = convert_image(input_path, output_path, target_ext)

        # --- K. KATEGORI AUDIO / VIDEO / GIF (FFMPEG) ---
        elif (
            src_ext in ["mp3", "m4a", "wav", "ogg", "flac", "aac", "mp4", "mkv", "webm", "mov", "avi", "flv", "gif"]
            and target_ext in ["mp3", "m4a", "wav", "ogg", "flac", "aac", "mp4", "mkv", "webm", "gif"]
        ):
            ok, media_err = convert_media_ffmpeg(input_path, output_path, target_ext)
            if not ok and media_err:
                return False, None, media_err

        else:
            return False, None, f"Kombinasi konversi dari .{src_ext} ke .{target_ext} belum didukung."

        if ok and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
            return True, output_path, "Konversi berhasil!"
        else:
            return False, None, "Gagal menghasilkan file konversi yang valid."

    except RuntimeError as re_err:
        logger.error(f"Kebutuhan sistem konversi tidak terpenuhi: {re_err}")
        return False, None, str(re_err)
    except Exception as e:
        logger.error(f"Error saat mengonversi {input_path} -> {target_ext}: {e}", exc_info=True)
        return False, None, f"Terjadi kesalahan saat konversi: {e}"
