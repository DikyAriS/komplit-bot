"""
Konstanta template ATS CV, kamus seksi bilingual, skor ATS objektif,
dan penyusun surat lamaran kerja otomatis untuk ShedapCV.
"""

import re
from datetime import datetime
from typing import Dict, List

CV_TEMPLATES: Dict[str, Dict] = {
    "harvard": {
        "id": "harvard",
        "label": "Harvard Classic",
        "desc": "Serif akademis & korporat tradisional paling ramah mesin ATS",
        "accent_hex": "#111827",
        "accent_rgb": (17, 24, 39),
    },
    "executive": {
        "id": "executive",
        "label": "Executive Cobalt",
        "desc": "Sans modern beraksen Oxford Cobalt yang tegas & profesional",
        "accent_hex": "#152447",
        "accent_rgb": (21, 36, 71),
    },
    "minimal": {
        "id": "minimal",
        "label": "Modern Minimal",
        "desc": "Tipografi lapang bersih cocok untuk startup, tech & kreatif",
        "accent_hex": "#334155",
        "accent_rgb": (51, 65, 85),
    },
}

SECTION_LABELS: Dict[str, Dict[str, str]] = {
    "id": {
        "summary": "RINGKASAN PROFESIONAL",
        "experience": "PENGALAMAN KERJA & MAGANG",
        "education": "PENDIDIKAN",
        "skills": "KEAHLIAN",
        "projects": "PROYEK & SERTIFIKASI",
    },
    "en": {
        "summary": "PROFESSIONAL SUMMARY",
        "experience": "WORK EXPERIENCE",
        "education": "EDUCATION",
        "skills": "SKILLS",
        "projects": "PROJECTS & CERTIFICATIONS",
    },
}


def compute_ats_score(cv_data: Dict) -> Dict:
    """Menghitung skor kesiapan ATS (0-100) serta daftar rekomendasi perbaikan konkret."""
    score = 0
    tips: List[str] = []

    full_name = str(cv_data.get("full_name") or "").strip()
    target_role = str(cv_data.get("target_role") or "").strip()
    email = str(cv_data.get("email") or "").strip()
    phone = str(cv_data.get("phone") or "").strip()
    location = str(cv_data.get("location") or "").strip()
    linkedin = str(cv_data.get("linkedin") or "").strip()
    summary = str(cv_data.get("summary") or "").strip()
    exp_list = cv_data.get("experience") if isinstance(cv_data.get("experience"), list) else []
    edu_list = cv_data.get("education") if isinstance(cv_data.get("education"), list) else []
    skills = cv_data.get("skills") if isinstance(cv_data.get("skills"), list) else []
    projects = cv_data.get("projects") if isinstance(cv_data.get("projects"), list) else []

    # 1. Contact & Target Role (20 pts)
    if full_name:
        score += 6
    else:
        tips.append("Isi nama lengkap Anda.")
    if email and phone:
        score += 8
    else:
        tips.append("Lengkapi email aktif dan nomor telepon/WhatsApp.")
    if target_role:
        score += 4
    else:
        tips.append("Cantumkan posisi kerja yang dituju agar relevan di ATS.")
    if location or linkedin:
        score += 2

    # 2. Professional Summary (15 pts)
    words_sum = len(summary.split()) if summary else 0
    if words_sum >= 20:
        score += 15
    elif words_sum >= 8:
        score += 9
        tips.append("Perkaya ringkasan profesional (ideal 20-45 kata) dengan keahlian inti.")
    else:
        tips.append("Tambahkan ringkasan profesional singkat di bagian atas CV.")

    # 3. Experience + Quantifiable Impact (30 pts)
    valid_exp = [e for e in exp_list if isinstance(e, dict) and (str(e.get("role") or "").strip() or str(e.get("company") or "").strip())]
    if valid_exp:
        score += 18
        joined_bullets = " ".join(str(e.get("bullets") or "") for e in valid_exp)
        has_metrics = bool(re.search(r"\d+%|\d+\+?|\brp\b", joined_bullets.lower()))
        if has_metrics and len(joined_bullets.strip()) >= 30:
            score += 12
        else:
            score += 5
            tips.append("Tambahkan angka pencapaian terukur (mis. menaikkan penjualan 25%, mengelola 50+ klien).")
    else:
        tips.append("Tambahkan minimal 1 pengalaman kerja, magang, atau organisasi.")

    # 4. Education (15 pts)
    valid_edu = [ed for ed in edu_list if isinstance(ed, dict) and (str(ed.get("school") or "").strip() or str(ed.get("degree") or "").strip())]
    if valid_edu:
        score += 15
    else:
        tips.append("Isi riwayat pendidikan terakhir (Universitas/Sekolah & Jurusan).")

    # 5. Skills (12 pts)
    clean_skills = [str(s).strip() for s in skills if str(s).strip()]
    if len(clean_skills) >= 6:
        score += 12
    elif len(clean_skills) >= 3:
        score += 8
        tips.append("Tambahkan minimal 6 kata kunci keahlian yang sesuai lowongan.")
    else:
        tips.append("Tambahkan daftar keahlian (hard skill & soft skill) agar lolos filter kata kunci ATS.")

    # 6. Projects / Certifications (8 pts)
    valid_proj = [p for p in projects if isinstance(p, dict) and str(p.get("name") or "").strip()]
    if valid_proj:
        score += 8
    else:
        tips.append("Sertakan 1-2 proyek unggulan atau sertifikasi untuk nilai tambah.")

    score = max(0, min(100, score))
    if score >= 85:
        status_label = "Sangat Siap ATS"
    elif score >= 65:
        status_label = "Cukup Baik"
    else:
        status_label = "Perlu Dilengkapi"

    return {
        "score": score,
        "status_label": status_label,
        "tips": tips[:4],
    }


def compose_cover_letter(
    cv_data: Dict,
    company: str = "",
    role: str = "",
    hr_name: str = "",
    source: str = "",
    tone: str = "formal",
    lang: str = "id",
) -> str:
    """Menyusun teks surat lamaran kerja rapi secara otomatis dari profil CV pengguna."""
    name = str(cv_data.get("full_name") or "Pelamar").strip() or "Pelamar"
    target_role = (role or str(cv_data.get("target_role") or "")).strip() or ("Posisi Terkait" if lang != "en" else "the Open Position")
    comp = (company or "").strip() or ("Perusahaan Tujuan" if lang != "en" else "Hiring Company")
    hr = (hr_name or "").strip()
    skills = [str(s).strip() for s in (cv_data.get("skills") or []) if str(s).strip()][:5]
    skills_txt = ", ".join(skills) if skills else ("komunikasi, kerja tim, dan pemecahan masalah" if lang != "en" else "problem-solving, collaboration, and execution")

    exp_list = cv_data.get("experience") or []
    first_exp = exp_list[0] if exp_list and isinstance(exp_list[0], dict) else {}
    last_role = str(first_exp.get("role") or "").strip()
    last_comp = str(first_exp.get("company") or "").strip()
    src_text = (source or "").strip()

    if lang == "en":
        recipient = f"Dear {hr}," if hr else "Dear Hiring Manager,"
        via = f" I found via {src_text}" if src_text else ""
        if tone == "freshgrad":
            p1 = (
                f"I am writing to express my strong interest in the {target_role} position at {comp}{via}. "
                f"As a motivated graduate eager to contribute from day one, I bring strong foundations in {skills_txt}."
            )
        elif tone == "modern":
            p1 = (
                f"I am excited to apply for the {target_role} role at {comp}{via}. "
                f"With hands-on capabilities in {skills_txt}, I thrive in fast-paced teams focused on measurable outcomes."
            )
        else:
            p1 = (
                f"With this letter, I would like to submit my application for the {target_role} position at {comp}{via}. "
                f"My background aligns closely with the qualifications required for this role."
            )

        p2 = (
            f"In my previous experience as {last_role} at {last_comp}, I strengthened my practical expertise in {skills_txt} while delivering reliable results on schedule."
            if last_role and last_comp
            else f"Throughout my academic projects and professional preparation, I have developed solid proficiency in {skills_txt}, enabling me to adapt quickly and solve real operational challenges."
        )
        p3 = (
            f"I welcome the opportunity to discuss how my skills and dedication can add value to {comp}. "
            f"Thank you very much for your time and consideration."
        )
        return f"{recipient}\n\n{p1}\n\n{p2}\n\n{p3}\n\nSincerely,\n{name}"

    # Bahasa Indonesia
    salam_tujuan = f"Kepada Yth.\n{hr}\n{comp}" if hr else f"Kepada Yth.\nTim Rekrutmen / HRD\n{comp}"
    via_id = f" yang saya ketahui melalui {src_text}" if src_text else ""

    if tone == "freshgrad":
        p1 = (
            f"Dengan hormat,\n\nSaya bermaksud mengajukan lamaran kerja untuk posisi {target_role} di {comp}{via_id}. "
            f"Sebagai lulusan yang antusias dan cepat beradaptasi, saya memiliki bekal kuat di bidang {skills_txt} serta siap memberikan kontribusi terbaik sejak hari pertama."
        )
    elif tone == "modern":
        p1 = (
            f"Dengan hormat,\n\nSaya sangat antusias melamar posisi {target_role} di {comp}{via_id}. "
            f"Berbekal keahlian inti di bidang {skills_txt}, saya terbiasa bekerja kolaboratif dan berorientasi pada target yang terukur."
        )
    else:
        p1 = (
            f"Dengan hormat,\n\nSehubungan dengan informasi lowongan pekerjaan yang tersedia{via_id}, saya bermaksud mengajukan lamaran untuk posisi {target_role} di {comp}."
        )

    if last_role and last_comp:
        p2 = (
            f"Pada pengalaman sebelumnya sebagai {last_role} di {last_comp}, saya terbiasa menangani tanggung jawab secara profesional serta mengasah kemampuan {skills_txt} guna mendukung pencapaian target tim."
        )
    else:
        p2 = (
            f"Melalui berbagai proyek dan pengalaman pengembangan diri, saya telah melatih kompetensi {skills_txt} dengan ketelitian tinggi, kedisiplinan, dan kemampuan komunikasi yang efektif."
        )

    p3 = (
        f"Besar harapan saya untuk dapat berdiskusi lebih lanjut pada tahap wawancara mengenai bagaimana keahlian saya dapat memberi nilai tambah bagi {comp}. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.\n\nHormat saya,\n{name}"
    )

    today_id = datetime.now().strftime("%d-%m-%Y")
    return f"Tanggal: {today_id}\n\n{salam_tujuan}\n\nPerihal: Lamaran Kerja — {target_role}\n\n{p1}\n\n{p2}\n\n{p3}"
