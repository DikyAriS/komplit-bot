"""
SHEDAPDOWNLOADER - Universal Social Media Media & Video Engine
Mendukung pengunduhan MP3 & MP4 (144p - 4K) dari YouTube, Instagram, TikTok, Facebook, dll.
"""
from .service import (
    DOWNLOADER_DIR,
    detect_platform,
    extract_media_info_sync,
    download_media_sync,
    start_download_task,
    get_task_status,
    cleanup_downloader_temp,
)

__all__ = [
    "DOWNLOADER_DIR",
    "detect_platform",
    "extract_media_info_sync",
    "download_media_sync",
    "start_download_task",
    "get_task_status",
    "cleanup_downloader_temp",
]
