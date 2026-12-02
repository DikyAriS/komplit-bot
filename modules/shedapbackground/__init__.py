"""
Modul SHEDAPBACKGROUND (AI Background Remover Studio).
"""

from .constants import (
    MODELS_DIR,
    TEMP_DIR,
    SUPPORTED_EXTENSIONS,
    SUPPORTED_MIME_TYPES,
    MAX_FILE_SIZE_BYTES,
    MODEL_SPECS,
    DEFAULT_MODEL_ID,
)
from .service import (
    ensure_directories,
    validate_image_file,
    remove_background,
    create_composite_image,
    save_temp_result,
    get_temp_file_path,
    cleanup_temp_files,
    get_available_models_status,
    get_onnx_session,
)

# Inisialisasi direktori cache dan temp
ensure_directories()

__all__ = [
    "MODELS_DIR",
    "TEMP_DIR",
    "SUPPORTED_EXTENSIONS",
    "SUPPORTED_MIME_TYPES",
    "MAX_FILE_SIZE_BYTES",
    "MODEL_SPECS",
    "DEFAULT_MODEL_ID",
    "ensure_directories",
    "validate_image_file",
    "remove_background",
    "create_composite_image",
    "save_temp_result",
    "get_temp_file_path",
    "cleanup_temp_files",
    "get_available_models_status",
    "get_onnx_session",
]
