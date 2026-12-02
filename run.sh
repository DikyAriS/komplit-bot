#!/usr/bin/env bash
# ==============================================================================
# Universal Runner Script (Debian / Linux / Termux)
# ==============================================================================

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BASE_DIR"

# Prioritaskan virtual environment (.venv atau venv), fallback ke python sistem
if [ -f "$BASE_DIR/.venv/bin/python" ]; then
    PYTHON_CMD="$BASE_DIR/.venv/bin/python"
elif [ -f "$BASE_DIR/venv/bin/python" ]; then
    PYTHON_CMD="$BASE_DIR/venv/bin/python"
elif command -v python3 >/dev/null 2>&1; then
    PYTHON_CMD="python3"
elif command -v python >/dev/null 2>&1; then
    PYTHON_CMD="python"
else
    echo "❌ Error: Python tidak ditemukan di sistem!"
    exit 1
fi

echo "=================================================="
echo "🚀 Menjalankan ShedapBot menggunakan: $PYTHON_CMD"
echo "=================================================="
exec "$PYTHON_CMD" "$BASE_DIR/main.py" "$@"
