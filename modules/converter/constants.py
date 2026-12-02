# Matriks format file yang didukung oleh Multi File Converter

SUPPORTED_CONVERSIONS = {
    # Dokumen, Presentasi, Spreadsheet & Markup
    "pdf": ["docx", "odt", "pptx", "txt", "png", "jpg"],
    "docx": ["pdf", "odt", "txt", "html", "md", "rtf"],
    "doc": ["docx", "pdf", "odt", "txt", "rtf"],
    "pptx": ["pdf", "docx", "odp", "txt"],
    "ppt": ["pptx", "pdf", "odp"],
    "odt": ["docx", "pdf", "txt", "html", "md", "rtf"],
    "odp": ["pptx", "pdf", "docx", "txt"],
    "ods": ["xlsx", "csv", "pdf", "txt"],
    "xlsx": ["pdf", "csv", "ods", "txt"],
    "xls": ["xlsx", "pdf", "csv", "ods"],
    "csv": ["xlsx", "ods", "pdf", "txt"],
    "rtf": ["docx", "pdf", "txt", "odt"],
    "txt": ["pdf", "docx", "odt", "html", "md", "rtf"],
    "md": ["docx", "pdf", "html", "txt", "odt"],
    "html": ["docx", "pdf", "txt", "md"],
    "htm": ["docx", "pdf", "txt", "md"],
    
    # Gambar
    "jpg": ["png", "webp", "pdf", "bmp", "ico", "tiff", "gif"],
    "jpeg": ["png", "webp", "pdf", "bmp", "ico", "tiff", "gif"],
    "png": ["jpg", "webp", "pdf", "bmp", "ico", "tiff", "gif"],
    "webp": ["jpg", "png", "pdf", "bmp", "ico", "tiff", "gif"],
    "bmp": ["jpg", "png", "webp", "pdf", "ico", "tiff", "gif"],
    "tiff": ["jpg", "png", "webp", "bmp", "ico", "pdf", "gif"],
    "tif": ["jpg", "png", "webp", "bmp", "ico", "pdf", "gif"],
    "ico": ["png", "jpg"],

    # Audio
    "mp3": ["m4a", "wav", "ogg", "flac", "aac"],
    "m4a": ["mp3", "wav", "ogg", "flac", "aac"],
    "wav": ["mp3", "m4a", "ogg", "flac", "aac"],
    "ogg": ["mp3", "m4a", "wav", "flac", "aac"],
    "flac": ["mp3", "m4a", "wav", "ogg", "aac"],
    "aac": ["mp3", "m4a", "wav", "ogg", "flac"],

    # Video & Animasi
    "mp4": ["mp3", "wav", "m4a", "flac", "gif", "webm", "mkv"],
    "mkv": ["mp4", "mp3", "wav", "m4a", "flac", "gif", "webm"],
    "webm": ["mp4", "mkv", "mp3", "wav", "m4a", "flac", "gif"],
    "mov": ["mp4", "mkv", "webm", "mp3", "wav", "m4a", "flac", "gif"],
    "avi": ["mp4", "mkv", "webm", "mp3", "wav", "m4a", "flac", "gif"],
    "flv": ["mp4", "mkv", "webm", "mp3", "wav", "m4a", "flac", "gif"],
    "gif": ["mp4", "webp", "png", "jpg", "pdf"],
}

# Label tampilan format yang ramah pengguna
FORMAT_LABELS = {
    # Dokumen, Presentasi, Spreadsheet
    "docx": "Word Document (.docx)",
    "doc": "Word 97-2003 (.doc)",
    "pdf": "PDF Document (.pdf)",
    "pptx": "Presentasi PowerPoint (.pptx)",
    "ppt": "PowerPoint 97-2003 (.ppt)",
    "odt": "OpenDocument Text (.odt)",
    "odp": "Presentasi OpenDocument (.odp)",
    "ods": "Spreadsheet OpenDocument (.ods)",
    "xlsx": "Excel Spreadsheet (.xlsx)",
    "xls": "Excel 97-2003 (.xls)",
    "csv": "Tabel Data CSV (.csv)",
    "rtf": "Rich Text Format (.rtf)",
    "txt": "Plain Text (.txt)",
    "md": "Dokumen Markdown (.md)",
    "html": "Halaman Web HTML (.html)",
    "htm": "Halaman Web HTML (.htm)",

    # Gambar
    "jpg": "Gambar JPEG (.jpg)",
    "jpeg": "Gambar JPEG (.jpeg)",
    "png": "Gambar PNG (.png)",
    "webp": "Gambar WEBP (.webp)",
    "bmp": "Bitmap Image (.bmp)",
    "ico": "Icon File (.ico)",
    "tiff": "Gambar TIFF (.tiff)",
    "tif": "Gambar TIFF (.tif)",

    # Audio
    "mp3": "Audio MP3 (.mp3)",
    "m4a": "Audio M4A / AAC (.m4a)",
    "wav": "Audio WAV Uncompressed (.wav)",
    "ogg": "Audio OGG (.ogg)",
    "flac": "Audio Lossless FLAC (.flac)",
    "aac": "Audio AAC (.aac)",

    # Video & Animasi
    "mp4": "Video MP4 (.mp4)",
    "gif": "Animasi GIF (.gif)",
    "webm": "Video WEBM (.webm)",
    "mkv": "Video MKV (.mkv)",
    "mov": "Video QuickTime (.mov)",
    "avi": "Video AVI (.avi)",
    "flv": "Video Flash (.flv)",
}

# Label tombol inline keyboard bergaya native app icon
FORMAT_BUTTON_LABELS = {
    # Dokumen, Presentasi, Spreadsheet
    "docx": "📄 Word (.docx)",
    "doc": "📄 Word 97 (.doc)",
    "pdf": "📑 PDF (.pdf)",
    "pptx": "📊 Slide (.pptx)",
    "ppt": "📊 Slide 97 (.ppt)",
    "odt": "📝 OpenDoc (.odt)",
    "odp": "📽️ Slide (.odp)",
    "ods": "📈 Sheet (.ods)",
    "xlsx": "📊 Excel (.xlsx)",
    "xls": "📊 Excel 97 (.xls)",
    "csv": "📋 CSV (.csv)",
    "rtf": "📄 RTF (.rtf)",
    "txt": "📝 Teks (.txt)",
    "md": "📑 Markdown (.md)",
    "html": "🌐 HTML (.html)",
    "htm": "🌐 HTM (.htm)",

    # Gambar
    "jpg": "🖼️ JPG",
    "jpeg": "🖼️ JPEG",
    "png": "🖼️ PNG",
    "webp": "🖼️ WEBP",
    "bmp": "🖼️ BMP",
    "ico": "🏷️ ICO",
    "tiff": "🖼️ TIFF",
    "tif": "🖼️ TIF",

    # Audio
    "mp3": "🎵 MP3",
    "m4a": "🎧 M4A",
    "wav": "🔊 WAV",
    "ogg": "📻 OGG",
    "flac": "💎 FLAC",
    "aac": "🎙️ AAC",

    # Video & Animasi
    "mp4": "🎬 Video MP4",
    "gif": "🎞️ Animasi GIF",
    "webm": "📽️ Video WEBM",
    "mkv": "🎞️ Video MKV",
    "mov": "🎥 Video MOV",
    "avi": "🎬 Video AVI",
    "flv": "🎞️ Video FLV",
}

# Ringkasan informasi per kategori untuk menu bantuan
CATEGORY_DETAILS = {
    "doc": {
        "title": "📄 Dokumen, Presentasi & Spreadsheet",
        "description": (
            "• <code>PDF</code> ➔ DOCX, ODT, PPTX, TXT, Gambar (PNG/JPG)\n"
            "• <code>DOCX</code> (Word) ➔ PDF, ODT, TXT, HTML, MD, RTF\n"
            "• <code>PPTX</code> (PowerPoint) ➔ PDF, DOCX, ODP, TXT\n"
            "• <code>ODT</code> (ODF Text) ➔ DOCX, PDF, TXT, HTML, MD, RTF\n"
            "• <code>ODP</code> (ODF Slide) ➔ PPTX, PDF, DOCX, TXT\n"
            "• <code>ODS</code> (ODF Sheet) ➔ XLSX, CSV, PDF, TXT\n"
            "• <code>XLSX</code> (Excel) ➔ PDF, CSV, ODS, TXT\n"
            "• <code>CSV</code> (Data Tabel) ➔ XLSX, ODS, PDF, TXT\n"
            "• <code>RTF</code> (Rich Text) ➔ DOCX, PDF, TXT, ODT\n"
            "• <code>TXT</code> (Plain Text) ➔ PDF, DOCX, ODT, HTML, MD, RTF\n"
            "• <code>MD</code> (Markdown) ➔ DOCX, PDF, HTML, TXT, ODT\n"
            "• <code>HTML</code> (Web Page) ➔ DOCX, PDF, TXT, MD"
        )
    },
    "img": {
        "title": "🖼️ Gambar & Grafis",
        "description": (
            "• <code>JPG / JPEG</code> ➔ PNG, WEBP, PDF, BMP, ICO, TIFF, GIF\n"
            "• <code>PNG</code> ➔ JPG, WEBP, PDF, BMP, ICO, TIFF, GIF\n"
            "• <code>WEBP</code> ➔ JPG, PNG, PDF, BMP, ICO, TIFF, GIF\n"
            "• <code>BMP / TIFF</code> ➔ JPG, PNG, WEBP, PDF, ICO, GIF\n"
            "• <code>ICO</code> ➔ PNG, JPG"
        )
    },
    "audio": {
        "title": "🎵 Audio & Suara",
        "description": (
            "• <code>MP3</code> ➔ M4A, WAV, OGG, FLAC, AAC\n"
            "• <code>M4A</code> ➔ MP3, WAV, OGG, FLAC, AAC\n"
            "• <code>WAV</code> ➔ MP3, M4A, OGG, FLAC, AAC\n"
            "• <code>OGG / OPUS</code> ➔ MP3, M4A, WAV, FLAC, AAC\n"
            "• <code>FLAC</code> ➔ MP3, M4A, WAV, OGG, AAC\n"
            "• <code>AAC</code> ➔ MP3, M4A, WAV, OGG, FLAC"
        )
    },
    "video": {
        "title": "🎬 Video & Animasi",
        "description": (
            "• <code>MP4 / MKV / WEBM / MOV / AVI / FLV</code> ➔ Animasi GIF\n"
            "• <code>MP4 / MKV / WEBM / MOV / AVI / FLV</code> ➔ Ekstrak Audio (MP3 / WAV / M4A / FLAC)\n"
            "• <code>MP4 ➔ MKV ➔ WEBM</code> ➔ Transcode Format Video\n"
            "• <code>GIF</code> ➔ Video MP4, Gambar WEBP / PNG / JPG / PDF"
        )
    }
}
