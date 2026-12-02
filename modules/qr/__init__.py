"""
ShedapQR — QR Code Studio & Smart Scanner Module.
"""

from .constants import (
    QR_TYPES,
    STYLE_PRESETS,
    DOT_STYLES,
    EYE_STYLES,
    FRAME_STYLES,
    ECC_LEVELS,
    parse_qr_payload,
)
from .service import (
    QR_DIR,
    QR_DB_PATH,
    init_db,
    normalize_user_id,
    get_stats,
    list_items,
    create_item,
    update_item,
    delete_item,
    generate_matrix,
    render_qr_png,
)

__all__ = [
    "QR_TYPES",
    "STYLE_PRESETS",
    "DOT_STYLES",
    "EYE_STYLES",
    "FRAME_STYLES",
    "ECC_LEVELS",
    "parse_qr_payload",
    "QR_DIR",
    "QR_DB_PATH",
    "init_db",
    "normalize_user_id",
    "get_stats",
    "list_items",
    "create_item",
    "update_item",
    "delete_item",
    "generate_matrix",
    "render_qr_png",
]
