#!/usr/bin/env bash
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo "=================================================="
echo "🛑 MEMATIKAN SHEDAP OS SUITE (API + BOT + TUNNEL)"
echo "=================================================="

# 1. Hentikan sesi tmux 'shedap'
if tmux has-session -t shedap 2>/dev/null; then
    tmux kill-session -t shedap
    echo "✅ Sesi tmux 'shedap' berhasil dimatikan."
else
    echo "ℹ️ Sesi tmux 'shedap' tidak ditemukan."
fi

# 2. Pastikan tidak ada sisa proses di background
pkill -f "cloudflared.*--url" 2>/dev/null || pkill -f "cloudflared" 2>/dev/null || true
pkill -f "api.py" 2>/dev/null || true
pkill -f "main.py" 2>/dev/null || true

echo "✅ Semua proses backend, bot, dan tunnel telah dihentikan."
echo "=================================================="
