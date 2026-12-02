"""
ShedapCV — ATS-Friendly CV & Surat Lamaran Builder.
"""

from .constants import (
    CV_TEMPLATES,
    SECTION_LABELS,
    compute_ats_score,
    compose_cover_letter,
)
from .service import (
    CV_DIR,
    CV_DB_PATH,
    init_db,
    normalize_user_id,
    get_stats,
    list_cvs,
    get_cv,
    create_cv,
    update_cv,
    delete_cv,
    render_cv_pdf,
    render_cv_docx,
    render_cover_letter_pdf,
    render_cover_letter_docx,
)

__all__ = [
    "CV_TEMPLATES",
    "SECTION_LABELS",
    "compute_ats_score",
    "compose_cover_letter",
    "CV_DIR",
    "CV_DB_PATH",
    "init_db",
    "normalize_user_id",
    "get_stats",
    "list_cvs",
    "get_cv",
    "create_cv",
    "update_cv",
    "delete_cv",
    "render_cv_pdf",
    "render_cv_docx",
    "render_cover_letter_pdf",
    "render_cover_letter_docx",
]
