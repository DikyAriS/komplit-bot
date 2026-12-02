"""
Service layer, SQLite storage, serta generator PDF (fpdf2) & Word DOCX (python-docx)
berstandar ATS untuk ShedapCV.
"""

import io
import json
import logging
import os
import sqlite3
from datetime import datetime
from typing import Dict, List, Optional

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from fpdf import FPDF

from config import BASE_DIR
from .constants import CV_TEMPLATES, SECTION_LABELS, compute_ats_score

logger = logging.getLogger("CvService")

CV_DIR = BASE_DIR / "cache" / "cv"
CV_DB_PATH = CV_DIR / "shedapcv.db"

SANS_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SERIF_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SERIF_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"


def _get_conn() -> sqlite3.Connection:
    CV_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(CV_DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def init_db() -> None:
    """Inisialisasi tabel SQLite cv_profiles jika belum ada."""
    CV_DIR.mkdir(parents=True, exist_ok=True)
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS cv_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL DEFAULT 'CV Utama',
                language TEXT NOT NULL DEFAULT 'id',
                template TEXT NOT NULL DEFAULT 'harvard',
                full_name TEXT NOT NULL DEFAULT '',
                target_role TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL DEFAULT '',
                phone TEXT NOT NULL DEFAULT '',
                location TEXT NOT NULL DEFAULT '',
                linkedin TEXT NOT NULL DEFAULT '',
                portfolio TEXT NOT NULL DEFAULT '',
                summary TEXT NOT NULL DEFAULT '',
                experience_json TEXT NOT NULL DEFAULT '[]',
                education_json TEXT NOT NULL DEFAULT '[]',
                skills_json TEXT NOT NULL DEFAULT '[]',
                projects_json TEXT NOT NULL DEFAULT '[]',
                cover_letter_json TEXT NOT NULL DEFAULT '{}',
                ats_score INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_cv_user_updated ON cv_profiles(user_id, updated_at DESC)"
        )
        conn.commit()


try:
    init_db()
except Exception as exc:
    logger.warning(f"Inisialisasi DB ShedapCV tertunda: {exc}")


def normalize_user_id(user_id) -> str:
    if user_id is None:
        return "default"
    s = str(user_id).strip()
    return s if s else "default"


def _safe_json_loads(raw: Optional[str], fallback):
    if not raw:
        return fallback
    try:
        val = json.loads(raw)
        if isinstance(val, type(fallback)):
            return val
    except Exception:
        pass
    return fallback


def _row_to_cv(row: sqlite3.Row) -> Dict:
    d = dict(row)
    d["experience"] = _safe_json_loads(d.pop("experience_json", "[]"), [])
    d["education"] = _safe_json_loads(d.pop("education_json", "[]"), [])
    d["skills"] = _safe_json_loads(d.pop("skills_json", "[]"), [])
    d["projects"] = _safe_json_loads(d.pop("projects_json", "[]"), [])
    d["cover_letter"] = _safe_json_loads(d.pop("cover_letter_json", "{}"), {})
    ats_info = compute_ats_score(d)
    d["ats_score"] = ats_info["score"]
    d["ats_status"] = ats_info["status_label"]
    d["ats_tips"] = ats_info["tips"]
    tpl_meta = CV_TEMPLATES.get(d.get("template", "harvard"), CV_TEMPLATES["harvard"])
    d["template_label"] = tpl_meta["label"]
    return d


def get_stats(user_id: str) -> Dict:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_count,
                COALESCE(MAX(ats_score), 0) AS best_ats
            FROM cv_profiles
            WHERE user_id = ?
            """,
            (uid,),
        ).fetchone()
    return {
        "total_count": int(row["total_count"] or 0),
        "best_ats": int(row["best_ats"] or 0),
    }


def list_cvs(user_id: str, search: Optional[str] = None, limit: int = 80) -> List[Dict]:
    uid = normalize_user_id(user_id)
    clauses = ["user_id = ?"]
    params: List = [uid]
    if search and search.strip():
        q = f"%{search.strip()}%"
        clauses.append("(title LIKE ? OR full_name LIKE ? OR target_role LIKE ?)")
        params.extend([q, q, q])
    safe_limit = max(1, min(int(limit or 80), 200))
    params.append(safe_limit)
    where_sql = " AND ".join(clauses)
    with _get_conn() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM cv_profiles
            WHERE {where_sql}
            ORDER BY updated_at DESC, id DESC
            LIMIT ?
            """,
            params,
        ).fetchall()
    return [_row_to_cv(r) for r in rows]


def get_cv(user_id: str, item_id: int) -> Optional[Dict]:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM cv_profiles WHERE id = ? AND user_id = ?",
            (int(item_id), uid),
        ).fetchone()
    return _row_to_cv(row) if row else None


def _sanitize_cv_input(data: Dict, existing: Optional[Dict] = None) -> Dict:
    def _pick(key: str, max_len: int = 300, default: str = "") -> str:
        if key in data and data[key] is not None:
            return str(data[key]).strip()[:max_len]
        if existing and key in existing:
            return str(existing.get(key) or default)
        return default

    full_name = _pick("full_name", 120)
    if not full_name:
        raise ValueError("Nama lengkap wajib diisi.")

    lang = _pick("language", 5, "id").lower()
    if lang not in ("id", "en"):
        lang = "id"

    template = _pick("template", 20, "harvard").lower()
    if template not in CV_TEMPLATES:
        template = "harvard"

    title = _pick("title", 120) or f"CV - {_pick('target_role', 60) or full_name}"

    exp_raw = data.get("experience") if "experience" in data else (existing.get("experience", []) if existing else [])
    exp_clean = []
    if isinstance(exp_raw, list):
        for e in exp_raw[:25]:
            if not isinstance(e, dict):
                continue
            role = str(e.get("role") or "").strip()[:120]
            company = str(e.get("company") or "").strip()[:120]
            period = str(e.get("period") or "").strip()[:80]
            location = str(e.get("location") or "").strip()[:80]
            bullets = str(e.get("bullets") or "").strip()[:1500]
            if role or company or bullets:
                exp_clean.append({"role": role, "company": company, "period": period, "location": location, "bullets": bullets})

    edu_raw = data.get("education") if "education" in data else (existing.get("education", []) if existing else [])
    edu_clean = []
    if isinstance(edu_raw, list):
        for ed in edu_raw[:15]:
            if not isinstance(ed, dict):
                continue
            school = str(ed.get("school") or "").strip()[:140]
            degree = str(ed.get("degree") or "").strip()[:140]
            period = str(ed.get("period") or "").strip()[:80]
            gpa = str(ed.get("gpa") or "").strip()[:40]
            if school or degree:
                edu_clean.append({"school": school, "degree": degree, "period": period, "gpa": gpa})

    skills_raw = data.get("skills") if "skills" in data else (existing.get("skills", []) if existing else [])
    skills_clean = []
    if isinstance(skills_raw, list):
        seen = set()
        for s in skills_raw[:50]:
            st = str(s or "").strip()[:60]
            if st and st.lower() not in seen:
                seen.add(st.lower())
                skills_clean.append(st)

    proj_raw = data.get("projects") if "projects" in data else (existing.get("projects", []) if existing else [])
    proj_clean = []
    if isinstance(proj_raw, list):
        for p in proj_raw[:20]:
            if not isinstance(p, dict):
                continue
            pname = str(p.get("name") or "").strip()[:140]
            pdetail = str(p.get("detail") or "").strip()[:800]
            if pname or pdetail:
                proj_clean.append({"name": pname, "detail": pdetail})

    letter_raw = data.get("cover_letter") if "cover_letter" in data else (existing.get("cover_letter", {}) if existing else {})
    letter_clean = letter_raw if isinstance(letter_raw, dict) else {}

    cleaned = {
        "title": title,
        "language": lang,
        "template": template,
        "full_name": full_name,
        "target_role": _pick("target_role", 120),
        "email": _pick("email", 120),
        "phone": _pick("phone", 60),
        "location": _pick("location", 120),
        "linkedin": _pick("linkedin", 200),
        "portfolio": _pick("portfolio", 200),
        "summary": _pick("summary", 1500),
        "experience": exp_clean,
        "education": edu_clean,
        "skills": skills_clean,
        "projects": proj_clean,
        "cover_letter": letter_clean,
    }
    cleaned["ats_score"] = compute_ats_score(cleaned)["score"]
    return cleaned


def create_cv(user_id: str, data: Dict) -> Dict:
    uid = normalize_user_id(user_id)
    c = _sanitize_cv_input(data, existing=None)
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO cv_profiles (
                user_id, title, language, template, full_name, target_role,
                email, phone, location, linkedin, portfolio, summary,
                experience_json, education_json, skills_json, projects_json,
                cover_letter_json, ats_score, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid, c["title"], c["language"], c["template"], c["full_name"], c["target_role"],
                c["email"], c["phone"], c["location"], c["linkedin"], c["portfolio"], c["summary"],
                json.dumps(c["experience"], ensure_ascii=False),
                json.dumps(c["education"], ensure_ascii=False),
                json.dumps(c["skills"], ensure_ascii=False),
                json.dumps(c["projects"], ensure_ascii=False),
                json.dumps(c["cover_letter"], ensure_ascii=False),
                c["ats_score"], now_iso, now_iso,
            ),
        )
        new_id = cur.lastrowid
        row = conn.execute("SELECT * FROM cv_profiles WHERE id = ?", (new_id,)).fetchone()
        conn.commit()
    return _row_to_cv(row)


def update_cv(user_id: str, item_id: int, data: Dict) -> Optional[Dict]:
    uid = normalize_user_id(user_id)
    existing = get_cv(uid, item_id)
    if not existing:
        return None
    c = _sanitize_cv_input(data, existing=existing)
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _get_conn() as conn:
        conn.execute(
            """
            UPDATE cv_profiles SET
                title = ?, language = ?, template = ?, full_name = ?, target_role = ?,
                email = ?, phone = ?, location = ?, linkedin = ?, portfolio = ?, summary = ?,
                experience_json = ?, education_json = ?, skills_json = ?, projects_json = ?,
                cover_letter_json = ?, ats_score = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                c["title"], c["language"], c["template"], c["full_name"], c["target_role"],
                c["email"], c["phone"], c["location"], c["linkedin"], c["portfolio"], c["summary"],
                json.dumps(c["experience"], ensure_ascii=False),
                json.dumps(c["education"], ensure_ascii=False),
                json.dumps(c["skills"], ensure_ascii=False),
                json.dumps(c["projects"], ensure_ascii=False),
                json.dumps(c["cover_letter"], ensure_ascii=False),
                c["ats_score"], now_iso, int(item_id), uid,
            ),
        )
        row = conn.execute("SELECT * FROM cv_profiles WHERE id = ?", (int(item_id),)).fetchone()
        conn.commit()
    return _row_to_cv(row) if row else None


def delete_cv(user_id: str, item_id: int) -> bool:
    uid = normalize_user_id(user_id)
    with _get_conn() as conn:
        cur = conn.execute("DELETE FROM cv_profiles WHERE id = ? AND user_id = ?", (int(item_id), uid))
        conn.commit()
        return cur.rowcount > 0


# ==============================================================================
# ATS-FRIENDLY PDF GENERATOR (fpdf2, single-column linear ATS parsing)
# ==============================================================================

def _split_bullets(raw_text: str) -> List[str]:
    lines = []
    for ln in str(raw_text or "").splitlines():
        s = ln.strip().lstrip("•-*").strip()
        if s:
            lines.append(s)
    return lines


def render_cv_pdf(cv_data: Dict) -> bytes:
    """Merender CV ATS-friendly 1-kolom (Harvard Serif / Executive Cobalt / Minimal)."""
    tpl_id = str(cv_data.get("template") or "harvard").lower()
    if tpl_id not in CV_TEMPLATES:
        tpl_id = "harvard"
    tpl = CV_TEMPLATES[tpl_id]
    accent = tpl["accent_rgb"]

    lang = "en" if str(cv_data.get("language") or "id").lower() == "en" else "id"
    labels = SECTION_LABELS[lang]

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.set_margins(16, 14, 16)
    pdf.add_page()

    use_serif = tpl_id == "harvard" and os.path.exists(SERIF_REG) and os.path.exists(SERIF_BOLD)
    if use_serif:
        pdf.add_font("CVFont", "", SERIF_REG)
        pdf.add_font("CVFont", "B", SERIF_BOLD)
        ff = "CVFont"
    elif os.path.exists(SANS_REG) and os.path.exists(SANS_BOLD):
        pdf.add_font("CVFont", "", SANS_REG)
        pdf.add_font("CVFont", "B", SANS_BOLD)
        ff = "CVFont"
    else:
        ff = "Helvetica"

    # Header Block
    full_name = str(cv_data.get("full_name") or "Pelamar").strip()
    target_role = str(cv_data.get("target_role") or "").strip()

    align_hdr = "C" if tpl_id == "harvard" else "L"
    pdf.set_font(ff, "B", 18 if tpl_id != "minimal" else 17)
    pdf.set_text_color(*accent)
    pdf.cell(0, 8, full_name.upper() if tpl_id == "harvard" else full_name, align=align_hdr, new_x="LMARGIN", new_y="NEXT")

    if target_role:
        pdf.set_font(ff, "B", 10.5)
        pdf.set_text_color(75, 85, 99)
        pdf.cell(0, 5, target_role, align=align_hdr, new_x="LMARGIN", new_y="NEXT")

    contact_parts = [
        str(cv_data.get(k) or "").strip()
        for k in ("location", "phone", "email", "linkedin", "portfolio")
        if str(cv_data.get(k) or "").strip()
    ]
    if contact_parts:
        pdf.set_font(ff, "", 8.8)
        pdf.set_text_color(55, 65, 81)
        pdf.multi_cell(0, 4.3, "  |  ".join(contact_parts), align=align_hdr)

    pdf.ln(2)
    if tpl_id == "executive":
        pdf.set_draw_color(*accent)
        pdf.set_line_width(0.6)
        pdf.line(16, pdf.get_y(), 194, pdf.get_y())
        pdf.ln(3)

    def _section_heading(title: str):
        pdf.ln(2.5)
        pdf.set_font(ff, "B", 10.2)
        pdf.set_text_color(*accent)
        pdf.cell(0, 5.5, title, new_x="LMARGIN", new_y="NEXT")
        pdf.set_draw_color(*(accent if tpl_id == "executive" else (160, 165, 175)))
        pdf.set_line_width(0.35)
        pdf.line(16, pdf.get_y(), 194, pdf.get_y())
        pdf.ln(2.2)

    # 1. Summary
    summary = str(cv_data.get("summary") or "").strip()
    if summary:
        _section_heading(labels["summary"])
        pdf.set_font(ff, "", 9.2)
        pdf.set_text_color(31, 41, 55)
        pdf.multi_cell(0, 4.6, summary)

    # 2. Experience
    exps = cv_data.get("experience") or []
    if exps:
        _section_heading(labels["experience"])
        for exp in exps:
            role = str(exp.get("role") or "").strip()
            comp = str(exp.get("company") or "").strip()
            loc = str(exp.get("location") or "").strip()
            period = str(exp.get("period") or "").strip()

            left_title = " - ".join(p for p in (role, comp) if p) or "Pengalaman"
            if loc:
                left_title += f" ({loc})"

            y_row = pdf.get_y()
            pdf.set_font(ff, "B", 9.6)
            pdf.set_text_color(17, 24, 39)
            pdf.cell(126, 4.8, left_title[:68])
            pdf.set_font(ff, "", 8.8)
            pdf.set_text_color(75, 85, 99)
            pdf.cell(52, 4.8, period, align="R", new_x="LMARGIN", new_y="NEXT")

            for b in _split_bullets(exp.get("bullets") or ""):
                pdf.set_x(19)
                pdf.set_font(ff, "", 9)
                pdf.set_text_color(31, 41, 55)
                pdf.multi_cell(175, 4.4, f"-  {b}")
            pdf.ln(1.8)

    # 3. Education
    edus = cv_data.get("education") or []
    if edus:
        _section_heading(labels["education"])
        for ed in edus:
            school = str(ed.get("school") or "").strip()
            degree = str(ed.get("degree") or "").strip()
            period = str(ed.get("period") or "").strip()
            gpa = str(ed.get("gpa") or "").strip()

            pdf.set_font(ff, "B", 9.6)
            pdf.set_text_color(17, 24, 39)
            pdf.cell(126, 4.8, school[:68])
            pdf.set_font(ff, "", 8.8)
            pdf.set_text_color(75, 85, 99)
            pdf.cell(52, 4.8, period, align="R", new_x="LMARGIN", new_y="NEXT")

            sub_line = "  |  ".join(p for p in (degree, f"IPK/Nilai: {gpa}" if gpa else "") if p)
            if sub_line:
                pdf.set_font(ff, "", 9)
                pdf.set_text_color(55, 65, 81)
                pdf.multi_cell(0, 4.4, sub_line)
            pdf.ln(1.2)

    # 4. Skills
    skills = [str(s).strip() for s in (cv_data.get("skills") or []) if str(s).strip()]
    if skills:
        _section_heading(labels["skills"])
        pdf.set_font(ff, "", 9.1)
        pdf.set_text_color(31, 41, 55)
        pdf.multi_cell(0, 4.7, "  •  ".join(skills))

    # 5. Projects / Certifications
    projs = cv_data.get("projects") or []
    if projs:
        _section_heading(labels["projects"])
        for pr in projs:
            pname = str(pr.get("name") or "").strip()
            pdet = str(pr.get("detail") or "").strip()
            if pname:
                pdf.set_font(ff, "B", 9.3)
                pdf.set_text_color(17, 24, 39)
                pdf.cell(0, 4.6, pname, new_x="LMARGIN", new_y="NEXT")
            if pdet:
                pdf.set_x(19)
                pdf.set_font(ff, "", 8.9)
                pdf.set_text_color(55, 65, 81)
                pdf.multi_cell(175, 4.3, pdet)
            pdf.ln(1.2)

    return bytes(pdf.output())


# ==============================================================================
# ATS-FRIENDLY WORD DOCX GENERATOR (python-docx)
# ==============================================================================

def _add_bottom_border(paragraph, color_hex: str = "152447"):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), color_hex.lstrip("#"))
    pBdr.append(bottom)
    pPr.append(pBdr)


def render_cv_docx(cv_data: Dict) -> bytes:
    """Merender CV ATS-friendly ke format Word (.docx) bersih siap edit."""
    tpl_id = str(cv_data.get("template") or "harvard").lower()
    if tpl_id not in CV_TEMPLATES:
        tpl_id = "harvard"
    tpl = CV_TEMPLATES[tpl_id]
    r, g, b = tpl["accent_rgb"]
    accent_color = RGBColor(r, g, b)
    accent_hex = tpl["accent_hex"]
    lang = "en" if str(cv_data.get("language") or "id").lower() == "en" else "id"
    labels = SECTION_LABELS[lang]

    doc = Document()
    for sec in doc.sections:
        sec.top_margin = Inches(0.6)
        sec.bottom_margin = Inches(0.6)
        sec.left_margin = Inches(0.68)
        sec.right_margin = Inches(0.68)

    font_name = "Georgia" if tpl_id == "harvard" else "Calibri"
    style_norm = doc.styles["Normal"]
    style_norm.font.name = font_name
    style_norm.font.size = Pt(10)
    style_norm.font.color.rgb = RGBColor(31, 41, 55)

    # Header
    p_name = doc.add_paragraph()
    p_name.alignment = WD_ALIGN_PARAGRAPH.CENTER if tpl_id == "harvard" else WD_ALIGN_PARAGRAPH.LEFT
    p_name.paragraph_format.space_after = Pt(2)
    run_n = p_name.add_run(str(cv_data.get("full_name") or "Pelamar"))
    run_n.bold = True
    run_n.font.name = font_name
    run_n.font.size = Pt(18)
    run_n.font.color.rgb = accent_color

    target_role = str(cv_data.get("target_role") or "").strip()
    if target_role:
        p_role = doc.add_paragraph()
        p_role.alignment = p_name.alignment
        p_role.paragraph_format.space_after = Pt(2)
        r_role = p_role.add_run(target_role)
        r_role.bold = True
        r_role.font.size = Pt(10.5)
        r_role.font.color.rgb = RGBColor(75, 85, 99)

    contacts = [str(cv_data.get(k) or "").strip() for k in ("location", "phone", "email", "linkedin", "portfolio") if str(cv_data.get(k) or "").strip()]
    if contacts:
        p_c = doc.add_paragraph()
        p_c.alignment = p_name.alignment
        p_c.paragraph_format.space_after = Pt(6)
        r_c = p_c.add_run(" | ".join(contacts))
        r_c.font.size = Pt(9)
        r_c.font.color.rgb = RGBColor(55, 65, 81)

    def _add_sec(title: str):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(title)
        run.bold = True
        run.font.size = Pt(10.5)
        run.font.color.rgb = accent_color
        _add_bottom_border(p, accent_hex)

    summary = str(cv_data.get("summary") or "").strip()
    if summary:
        _add_sec(labels["summary"])
        p = doc.add_paragraph(summary)
        p.paragraph_format.space_after = Pt(4)

    exps = cv_data.get("experience") or []
    if exps:
        _add_sec(labels["experience"])
        for exp in exps:
            p_h = doc.add_paragraph()
            p_h.paragraph_format.space_before = Pt(3)
            p_h.paragraph_format.space_after = Pt(1)
            title_s = " - ".join(p for p in (str(exp.get("role") or "").strip(), str(exp.get("company") or "").strip()) if p)
            if exp.get("location"):
                title_s += f" ({exp['location']})"
            r1 = p_h.add_run(title_s or "Pengalaman")
            r1.bold = True
            if exp.get("period"):
                r2 = p_h.add_run(f"   |   {exp['period']}")
                r2.font.size = Pt(9.5)
                r2.font.color.rgb = RGBColor(107, 114, 128)
            for b_txt in _split_bullets(exp.get("bullets") or ""):
                pb = doc.add_paragraph(style="List Bullet")
                pb.paragraph_format.space_after = Pt(1.5)
                pb.add_run(b_txt)

    edus = cv_data.get("education") or []
    if edus:
        _add_sec(labels["education"])
        for ed in edus:
            p_ed = doc.add_paragraph()
            p_ed.paragraph_format.space_before = Pt(2)
            p_ed.paragraph_format.space_after = Pt(1)
            r1 = p_ed.add_run(str(ed.get("school") or "").strip())
            r1.bold = True
            if ed.get("period"):
                r2 = p_ed.add_run(f"   |   {ed['period']}")
                r2.font.size = Pt(9.5)
                r2.font.color.rgb = RGBColor(107, 114, 128)
            sub_s = " | ".join(p for p in (str(ed.get("degree") or "").strip(), f"IPK: {ed['gpa']}" if ed.get("gpa") else "") if p)
            if sub_s:
                ps = doc.add_paragraph(sub_s)
                ps.paragraph_format.space_after = Pt(3)

    skills = [str(s).strip() for s in (cv_data.get("skills") or []) if str(s).strip()]
    if skills:
        _add_sec(labels["skills"])
        doc.add_paragraph(", ".join(skills))

    projs = cv_data.get("projects") or []
    if projs:
        _add_sec(labels["projects"])
        for pr in projs:
            if pr.get("name"):
                pp = doc.add_paragraph()
                pp.paragraph_format.space_after = Pt(1)
                rp = pp.add_run(str(pr["name"]))
                rp.bold = True
            if pr.get("detail"):
                pd = doc.add_paragraph(str(pr["detail"]))
                pd.paragraph_format.space_after = Pt(3)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


# ==============================================================================
# COVER LETTER PDF & DOCX GENERATORS
# ==============================================================================

def render_cover_letter_pdf(letter_data: Dict) -> bytes:
    """Merender Surat Lamaran Kerja A4 rapi siap kirim HRD."""
    full_name = str(letter_data.get("full_name") or "Pelamar").strip()
    contacts = [str(letter_data.get(k) or "").strip() for k in ("location", "phone", "email") if str(letter_data.get(k) or "").strip()]
    body_text = str(letter_data.get("body") or "").strip() or "Isi surat lamaran belum dilengkapi."

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.set_margins(20, 18, 20)
    pdf.add_page()

    if os.path.exists(SANS_REG) and os.path.exists(SANS_BOLD):
        pdf.add_font("Sans", "", SANS_REG)
        pdf.add_font("Sans", "B", SANS_BOLD)
        ff = "Sans"
    else:
        ff = "Helvetica"

    pdf.set_fill_color(21, 36, 71)
    pdf.rect(0, 0, 210, 5, style="F")

    pdf.set_font(ff, "B", 15)
    pdf.set_text_color(21, 36, 71)
    pdf.cell(0, 7, full_name, new_x="LMARGIN", new_y="NEXT")
    if contacts:
        pdf.set_font(ff, "", 9)
        pdf.set_text_color(75, 85, 99)
        pdf.cell(0, 5, "  |  ".join(contacts), new_x="LMARGIN", new_y="NEXT")

    pdf.ln(2)
    pdf.set_draw_color(124, 34, 72)
    pdf.set_line_width(0.45)
    pdf.line(20, pdf.get_y(), 190, pdf.get_y())
    pdf.ln(7)

    pdf.set_font(ff, "", 10)
    pdf.set_text_color(31, 41, 55)
    pdf.multi_cell(0, 5.4, body_text)

    return bytes(pdf.output())


def render_cover_letter_docx(letter_data: Dict) -> bytes:
    """Merender Surat Lamaran Kerja ke format Word (.docx)."""
    full_name = str(letter_data.get("full_name") or "Pelamar").strip()
    contacts = [str(letter_data.get(k) or "").strip() for k in ("location", "phone", "email") if str(letter_data.get(k) or "").strip()]
    body_text = str(letter_data.get("body") or "").strip() or "Isi surat lamaran belum dilengkapi."

    doc = Document()
    for sec in doc.sections:
        sec.top_margin = Inches(0.8)
        sec.bottom_margin = Inches(0.8)
        sec.left_margin = Inches(0.85)
        sec.right_margin = Inches(0.85)

    p_n = doc.add_paragraph()
    p_n.paragraph_format.space_after = Pt(2)
    rn = p_n.add_run(full_name)
    rn.bold = True
    rn.font.size = Pt(15)
    rn.font.color.rgb = RGBColor(21, 36, 71)

    if contacts:
        p_c = doc.add_paragraph(" | ".join(contacts))
        p_c.paragraph_format.space_after = Pt(8)
        _add_bottom_border(p_c, "7C2248")

    for block in body_text.split("\n\n"):
        p = doc.add_paragraph(block.strip())
        p.paragraph_format.space_after = Pt(8)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
