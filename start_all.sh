#!/usr/bin/env bash
set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo "=================================================="
echo "🚀 MEMULAI SHEDAP OS SUITE (API + BOT + TUNNEL)"
echo "=================================================="

# 1. Bersihkan sesi lama
tmux kill-session -t shedap 2>/dev/null || true
pkill -f "cloudflared" 2>/dev/null || true
pkill -f "api.py" 2>/dev/null || true
pkill -f "main.py" 2>/dev/null || true
rm -f "$PROJECT_DIR/cloudflared.log"
sleep 1

# 2. Buat sesi Tmux baru
tmux new-session -d -s shedap -n "Backend" -c "$PROJECT_DIR"

# Window 1: Cloudflare Tunnel
tmux new-window -t shedap -n "Tunnel" -c "$PROJECT_DIR" "cloudflared tunnel --url http://127.0.0.1:5000 --no-autoupdate --logfile $PROJECT_DIR/cloudflared.log"

echo "⏳ Menunggu URL Cloudflare Quick Tunnel..."
TUNNEL_URL=""
for i in {1..35}; do
    # 1. Ambil langsung dari file log (bebas limit lebar terminal / unwrap)
    if [ -f "$PROJECT_DIR/cloudflared.log" ]; then
        TUNNEL_URL=$(grep -o 'https://[a-zA-Z0-9.-]*\.trycloudflare\.com' "$PROJECT_DIR/cloudflared.log" | head -n 1 || true)
    fi
    # 2. Fallback baca dari pane tmux dengan flag -J (join wrapped lines)
    if [ -z "$TUNNEL_URL" ]; then
        TUNNEL_URL=$(tmux capture-pane -pt shedap:Tunnel -S -200 -J 2>/dev/null | grep -o 'https://[a-zA-Z0-9.-]*\.trycloudflare\.com' | head -n 1 || true)
    fi
    if [ -n "$TUNNEL_URL" ]; then
        break
    fi
    sleep 1
done

if [ -z "$TUNNEL_URL" ]; then
    echo "⚠️ Belum mendapatkan URL otomatis dalam 35 detik. Silakan cek 'tmux attach -t shedap'."
else
    echo "✅ Cloudflare Tunnel aktif: $TUNNEL_URL"
    if [ ! -f .env ]; then
        touch .env
    fi
    if grep -q "^WEBAPP_URL=" .env; then
        sed -i "s|^WEBAPP_URL=.*|WEBAPP_URL=\"$TUNNEL_URL\"|" .env
    else
        echo "WEBAPP_URL=\"$TUNNEL_URL\"" >> .env
    fi
    echo "✅ .env diperbarui dengan WEBAPP_URL=\"$TUNNEL_URL\""
fi

# Window 0 Pane 0: Flask API
tmux select-window -t shedap:Backend
tmux send-keys -t shedap:Backend.0 "cd $PROJECT_DIR && export WEBAPP_URL=\"$TUNNEL_URL\" && ./.venv/bin/python api.py" C-m

# Window 0 Pane 1: Telegram Bot
tmux split-window -h -t shedap:Backend.0 -c "$PROJECT_DIR"
tmux send-keys -t shedap:Backend.1 "cd $PROJECT_DIR && export WEBAPP_URL=\"$TUNNEL_URL\" && ./.venv/bin/python main.py" C-m

# 3. Buka jendela terminal Konsole di desktop pengguna
echo "🪟 Membuka jendela Konsole baru..."
if [ -n "$DISPLAY" ] || [ -n "$WAYLAND_DISPLAY" ]; then
    DISPLAY=${DISPLAY:-:1} WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-wayland-0} nohup konsole --qwindowtitle "Shedap OS - Backend & Bot" -e tmux attach-session -t shedap >/dev/null 2>&1 &
    echo "✅ Jendela terminal Konsole telah dibuka!"
fi

echo "=================================================="
echo "🎉 SHEDAP SUITE BERHASIL DIJALANKAN!"
echo "🌐 Web App URL: $TUNNEL_URL"
echo "📺 Monitoring : tmux attach -t shedap"
echo "=================================================="
