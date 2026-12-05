"""
English (Duolingo Edition) Blueprint: Neural TTS, HLR Spaced Repetition, Adaptive Difficulty, Live Leaderboard SSE.
"""
import asyncio
import hashlib
import json
import os
import queue
import random
import re
import sqlite3
import threading
import time
from typing import List, Optional

from flask import Blueprint, Response, jsonify, make_response, request, send_file

from config import BASE_DIR
from routes.common import get_logger

bp = Blueprint("english", __name__)
logger = get_logger()

DUO_TTS_CACHE_DIR = BASE_DIR / "cache" / "duo_tts"
DUO_DB_PATH = BASE_DIR / "cache" / "duo_srs.db"

DUO_CHARACTER_VOICES = {
    "junior": {"voice": "en-US-AnaNeural", "rate": "+8%", "pitch": "+10Hz"},
    "zari": {"voice": "en-US-AriaNeural", "rate": "+10%", "pitch": "+5Hz"},
    "oscar": {"voice": "en-US-GuyNeural", "rate": "-2%", "pitch": "-6Hz"},
    "lily": {"voice": "en-US-JennyNeural", "rate": "-8%", "pitch": "-10Hz"},
    "bea": {"voice": "en-US-AvaNeural", "rate": "+3%", "pitch": "+2Hz"},
    "duo": {"voice": "en-US-AndrewMultilingualNeural", "rate": "+4%", "pitch": "+4Hz"},
    "eddy": {"voice": "en-US-EricNeural", "rate": "+2%", "pitch": "+0Hz"},
    "lin": {"voice": "en-US-EmmaMultilingualNeural", "rate": "-2%", "pitch": "-2Hz"},
}

_duo_db_ready = False
_duo_db_lock = threading.Lock()


def init_duo_srs_db():
    """Menginisialisasi tabel Spaced Repetition System (SRS) Half-Life Regression."""
    global _duo_db_ready
    if _duo_db_ready:
        return
    with _duo_db_lock:
        if _duo_db_ready:
            return
        try:
            DUO_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(str(DUO_DB_PATH))
            cursor = conn.cursor()
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS user_vocab_srs (
                    user_id TEXT NOT NULL,
                    vocab_id TEXT NOT NULL,
                    half_life REAL DEFAULT 24.0,
                    consecutive_correct INTEGER DEFAULT 0,
                    total_correct INTEGER DEFAULT 0,
                    total_wrong INTEGER DEFAULT 0,
                    requeue_in INTEGER DEFAULT 0,
                    last_reviewed REAL DEFAULT 0,
                    next_review REAL DEFAULT 0,
                    PRIMARY KEY (user_id, vocab_id)
                );
            """)
            conn.commit()
            conn.close()
            _duo_db_ready = True
            logger.info("[DuoSRS] Database SQLite Spaced Repetition System siap.")
        except Exception as e:
            logger.error(f"[DuoSRS] Gagal inisialisasi database SRS: {e}")


@bp.route("/api/duo/tts", methods=["GET"])
def duo_tts_endpoint():
    """Microsoft Azure Custom Neural Voice TTS Engine untuk Duolingo Characters."""
    raw_text = request.args.get("text", "").strip()
    if not raw_text:
        return jsonify({"status": "error", "message": "Parameter text diperlukan."}), 400

    clean_text = re.sub(r"<[^>]+>", "", raw_text).strip().strip("\"'")
    if not clean_text:
        return jsonify({"status": "error", "message": "Teks tidak valid."}), 400

    if len(clean_text) > 500:
        clean_text = clean_text[:500]

    char_key = request.args.get("character", "duo").lower().strip()
    char_info = DUO_CHARACTER_VOICES.get(char_key, DUO_CHARACTER_VOICES["duo"])
    voice = char_info["voice"]

    is_slow = request.args.get("slow", "0") in ("1", "true", "True")
    rate = "-28%" if is_slow else char_info["rate"]
    pitch = char_info["pitch"]

    norm_hash_text = re.sub(r"\s+", " ", clean_text.lower())
    hash_key = hashlib.md5(f"{voice}_{rate}_{pitch}_{norm_hash_text}".encode("utf-8")).hexdigest()
    DUO_TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_path = DUO_TTS_CACHE_DIR / f"{hash_key}.mp3"

    if not cache_path.exists() or cache_path.stat().st_size == 0:
        tmp_path = DUO_TTS_CACHE_DIR / f"{hash_key}_{os.getpid()}_{threading.get_ident()}_{int(time.time()*1000)}.tmp"
        try:
            import edge_tts

            async def _synthesize():
                communicate = edge_tts.Communicate(clean_text, voice, rate=rate, pitch=pitch)
                await asyncio.wait_for(communicate.save(str(tmp_path)), timeout=12.0)

            asyncio.run(_synthesize())
            if tmp_path.exists() and tmp_path.stat().st_size > 0:
                os.replace(str(tmp_path), str(cache_path))
            else:
                raise RuntimeError("Empty audio output generated")
        except Exception as e:
            if tmp_path.exists():
                try:
                    tmp_path.unlink()
                except Exception:
                    pass
            logger.error(f"[DuoTTS] Azure synthesis error ({voice}): {e}")
            return jsonify({"status": "error", "message": f"TTS synthesis failed: {str(e)}"}), 500

    response = make_response(send_file(
        str(cache_path),
        mimetype="audio/mpeg",
        as_attachment=False,
        conditional=True,
    ))
    response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    response.headers["Accept-Ranges"] = "bytes"
    return response


def record_srs_review(user_id: str, vocab_id: str, is_correct: bool) -> dict:
    """Algoritma Spaced Repetition Duolingo HLR (Half-Life Regression)."""
    init_duo_srs_db()
    vocab_key = vocab_id.strip().lower()
    now = time.time()
    conn = sqlite3.connect(str(DUO_DB_PATH))
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT half_life, consecutive_correct, total_correct, total_wrong, requeue_in FROM user_vocab_srs WHERE user_id = ? AND vocab_id = ?",
            (user_id, vocab_key),
        )
        row = cursor.fetchone()
        if row:
            hl, consec, t_corr, t_wrong, req_in = row
        else:
            hl, consec, t_corr, t_wrong, req_in = 24.0, 0, 0, 0, 0

        if is_correct:
            consec += 1
            t_corr += 1
            req_in = 0
            if consec >= 3:
                next_rev = now + (3 * 86400)
                hl = max(72.0, hl * 2.5)
            else:
                hl = max(4.0, hl * 1.8)
                next_rev = now + (hl * 3600)
        else:
            consec = 0
            t_wrong += 1
            hl = max(1.0, hl * 0.5)
            req_in = 2
            next_rev = now

        cursor.execute("""
            INSERT INTO user_vocab_srs (user_id, vocab_id, half_life, consecutive_correct, total_correct, total_wrong, requeue_in, last_reviewed, next_review)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, vocab_id) DO UPDATE SET
                half_life = excluded.half_life,
                consecutive_correct = excluded.consecutive_correct,
                total_correct = excluded.total_correct,
                total_wrong = excluded.total_wrong,
                requeue_in = excluded.requeue_in,
                last_reviewed = excluded.last_reviewed,
                next_review = excluded.next_review
        """, (user_id, vocab_key, hl, consec, t_corr, t_wrong, req_in, now, next_rev))
        conn.commit()

        return {
            "vocab_id": vocab_key,
            "half_life_hours": round(hl, 2),
            "consecutive_correct": consec,
            "total_correct": t_corr,
            "total_wrong": t_wrong,
            "requeue_in": req_in,
            "next_review": next_rev,
            "is_cooling_down_3days": consec >= 3 and next_rev > now,
        }
    finally:
        conn.close()


@bp.route("/api/duo/srs/record", methods=["POST"])
def duo_srs_record_endpoint():
    """Mencatat evaluasi soal pengguna ke database HLR Spaced Repetition."""
    data = request.get_json(silent=True) or {}
    user_id = str(data.get("user_id", "default_user")).strip()
    vocab_id = str(data.get("vocab_id", "")).strip()
    is_correct = bool(data.get("is_correct", False))

    if not vocab_id:
        return jsonify({"status": "error", "message": "vocab_id diperlukan"}), 400

    result = record_srs_review(user_id, vocab_id, is_correct)
    return jsonify({"status": "ok", "record": result})


@bp.route("/api/duo/srs/curate_lesson", methods=["POST"])
def duo_srs_curate_lesson_endpoint():
    """Mengkurasi dan mengurutkan soal secara cerdas dengan HLR."""
    init_duo_srs_db()
    data = request.get_json(silent=True) or {}
    user_id = str(data.get("user_id", "default_user")).strip()
    words = data.get("words", [])
    now = time.time()

    if not isinstance(words, list) or not words:
        return jsonify({"status": "ok", "words": []})

    conn = sqlite3.connect(str(DUO_DB_PATH))
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT vocab_id, half_life, consecutive_correct, requeue_in, next_review FROM user_vocab_srs WHERE user_id = ?",
            (user_id,),
        )
        records = {row[0]: {"hl": row[1], "consec": row[2], "req_in": row[3], "next_rev": row[4]} for row in cursor.fetchall()}
    finally:
        conn.close()

    due_words = []
    ready_words = []
    cooling_words = []

    for w in words:
        w_en = (w.get("en") or "").strip().lower()
        rec = records.get(w_en)
        if rec:
            w_copy = dict(w)
            w_copy["_srs"] = rec
            if rec["req_in"] > 0:
                due_words.insert(0, w_copy)
            elif rec["next_rev"] <= now:
                due_words.append(w_copy)
            elif rec["consec"] >= 3 and rec["next_rev"] > now:
                cooling_words.append(w_copy)
            else:
                ready_words.append(w_copy)
        else:
            ready_words.append(w)

    curated = due_words + ready_words
    if len(curated) < 5 and cooling_words:
        curated.extend(cooling_words[: 5 - len(curated)])

    return jsonify({
        "status": "ok",
        "total": len(curated),
        "due_count": len(due_words),
        "cooling_count": len(cooling_words),
        "words": curated,
    })


@bp.route("/api/duo/adaptive/format", methods=["POST"])
def duo_adaptive_format_endpoint():
    """Adaptive Difficulty Engine endpoint."""
    data = request.get_json(silent=True) or {}
    combo = int(data.get("combo", 0))
    hearts = int(data.get("hearts", 5))
    just_wrong = bool(data.get("just_wrong", False))

    if combo > 5:
        mode = "typing_recall"
        difficulty = "hard"
        badge = "🔥 MODE TANTANGAN KETIK MANUAL (COMBO > 5)"
        require_keyboard = True
        hide_word_bank = True
        is_visual = False
    elif hearts <= 1 or just_wrong:
        mode = "visual_choice"
        difficulty = "easy"
        badge = "🛡️ MODE BANTUAN MORAL: PILIHAN BERGAMBAR"
        require_keyboard = False
        hide_word_bank = False
        is_visual = True
    else:
        mode = "standard"
        difficulty = "normal"
        badge = "Latihan Standar"
        require_keyboard = False
        hide_word_bank = False
        is_visual = False

    return jsonify({
        "status": "ok",
        "mode": mode,
        "difficulty": difficulty,
        "badge": badge,
        "require_keyboard": require_keyboard,
        "hide_word_bank": hide_word_bank,
        "is_visual": is_visual,
    })


LEADERBOARD_PLAYERS = [
    {"name": "Budi Santoso", "xp": 480, "avatar": "🦊", "isUser": False},
    {"name": "Siti Rahma", "xp": 450, "avatar": "🐼", "isUser": False},
    {"name": "Kamu (Juara)", "xp": 390, "avatar": "🦉", "isUser": True},
    {"name": "Rian Pratama", "xp": 365, "avatar": "🐯", "isUser": False},
    {"name": "Dewi Lestari", "xp": 330, "avatar": "🐰", "isUser": False},
    {"name": "Andi Wijaya", "xp": 305, "avatar": "🦁", "isUser": False},
    {"name": "Maya Putri", "xp": 280, "avatar": "🐨", "isUser": False},
    {"name": "Fajar Nugraha", "xp": 260, "avatar": "🐶", "isUser": False},
    {"name": "Rina Nose", "xp": 235, "avatar": "🐱", "isUser": False},
    {"name": "Gilang Ramadhan", "xp": 210, "avatar": "🐵", "isUser": False},
    {"name": "Dimas Anggara", "xp": 185, "avatar": "🐸", "isUser": False},
    {"name": "Tiara Andini", "xp": 170, "avatar": "🦄", "isUser": False},
    {"name": "Reza Rahadian", "xp": 155, "avatar": "🐺", "isUser": False},
    {"name": "Alya Rohali", "xp": 140, "avatar": "🦊", "isUser": False},
    {"name": "Bambang Pamungkas", "xp": 125, "avatar": "🦅", "isUser": False},
    {"name": "Cinta Laura", "xp": 110, "avatar": "🦋", "isUser": False},
    {"name": "Darius Sinathrya", "xp": 95, "avatar": "🐻", "isUser": False},
    {"name": "Eka Gustiwana", "xp": 80, "avatar": "🦉", "isUser": False},
    {"name": "Febby Rastanty", "xp": 70, "avatar": "🦚", "isUser": False},
    {"name": "Gading Marten", "xp": 60, "avatar": "🦁", "isUser": False},
]

_leaderboard_subscribers: List[queue.Queue] = []
_leaderboard_lock = threading.Lock()
_leaderboard_sim_thread: Optional[threading.Thread] = None


def _broadcast_leaderboard_event(event_type: str, payload: dict):
    """Mengirim event real-time ke semua klien Telegram WebApp yang sedang aktif."""
    data_str = f"event: {event_type}\ndata: {json.dumps(payload)}\n\n"
    with _leaderboard_lock:
        dead_subscribers = []
        for q in _leaderboard_subscribers:
            try:
                q.put_nowait(data_str)
            except Exception:
                dead_subscribers.append(q)
        for dead in dead_subscribers:
            if dead in _leaderboard_subscribers:
                _leaderboard_subscribers.remove(dead)


def _duo_leaderboard_simulator():
    """Simulator rival liga real-time Duolingo."""
    time.sleep(3)
    rival_names = [p["name"] for p in LEADERBOARD_PLAYERS if not p.get("isUser")]
    while True:
        try:
            time.sleep(random.uniform(7.0, 14.0))
            if not _leaderboard_subscribers:
                continue

            with _leaderboard_lock:
                chosen_name = random.choice(rival_names)
                added_xp = random.choice([10, 15, 20, 25, 30])
                for p in LEADERBOARD_PLAYERS:
                    if p["name"] == chosen_name:
                        p["xp"] += added_xp
                        updated_player = dict(p)
                        updated_player["added_xp"] = added_xp
                        break
                else:
                    continue

                LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
                current_snapshot = [dict(p) for p in LEADERBOARD_PLAYERS]

            _broadcast_leaderboard_event("rival_update", {
                "rival": updated_player,
                "players": current_snapshot,
            })
        except Exception as e:
            logger.debug(f"[LeaderboardSimulator] Loop error: {e}")
            time.sleep(5)


def ensure_leaderboard_simulator():
    """Start leaderboard simulator thread lazily when needed."""
    global _leaderboard_sim_thread
    with _leaderboard_lock:
        if _leaderboard_sim_thread is None or not _leaderboard_sim_thread.is_alive():
            _leaderboard_sim_thread = threading.Thread(target=_duo_leaderboard_simulator, daemon=True)
            _leaderboard_sim_thread.start()


@bp.route("/api/duo/leaderboard/stream", methods=["GET"])
def duo_leaderboard_stream():
    """Server-Sent Events (SSE) streaming untuk pembaruan papan peringkat liga real-time."""
    ensure_leaderboard_simulator()
    user_xp = request.args.get("xp", None)
    if user_xp is not None:
        try:
            uxp = int(user_xp)
            with _leaderboard_lock:
                for p in LEADERBOARD_PLAYERS:
                    if p.get("isUser"):
                        p["xp"] = uxp
                LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
        except Exception:
            pass

    client_queue = queue.Queue(maxsize=50)
    with _leaderboard_lock:
        _leaderboard_subscribers.append(client_queue)
        initial_players = [dict(p) for p in LEADERBOARD_PLAYERS]

    init_event = f"event: initial_state\ndata: {json.dumps({'players': initial_players})}\n\n"
    client_queue.put_nowait(init_event)

    def event_generator():
        try:
            while True:
                try:
                    data = client_queue.get(timeout=25.0)
                    yield data
                except queue.Empty:
                    yield ": ping\n\n"
        except GeneratorExit:
            with _leaderboard_lock:
                if client_queue in _leaderboard_subscribers:
                    _leaderboard_subscribers.remove(client_queue)

    response = Response(event_generator(), mimetype="text/event-stream")
    response.headers["Cache-Control"] = "no-cache, no-transform"
    response.headers["X-Accel-Buffering"] = "no"
    response.headers["Connection"] = "keep-alive"
    return response


@bp.route("/api/duo/leaderboard/xp", methods=["POST"])
def duo_leaderboard_xp_endpoint():
    """Menerima penambahan XP pengguna saat menyelesaikan pelajaran dan menyiarkan ke rival."""
    data = request.get_json(silent=True) or {}
    try:
        xp_added = int(float(data.get("xp_added", 15)))
    except (TypeError, ValueError):
        xp_added = 15

    total_xp = data.get("total_xp", None)
    if total_xp is not None:
        try:
            total_xp = int(float(total_xp))
        except (TypeError, ValueError):
            total_xp = None

    with _leaderboard_lock:
        for p in LEADERBOARD_PLAYERS:
            if p.get("isUser"):
                if total_xp is not None:
                    p["xp"] = int(total_xp)
                else:
                    p["xp"] += xp_added
                user_player = dict(p)
                user_player["added_xp"] = xp_added
                break
        else:
            user_player = {"name": "Kamu (Juara)", "xp": xp_added, "avatar": "🦉", "isUser": True, "added_xp": xp_added}
            LEADERBOARD_PLAYERS.append(user_player)

        LEADERBOARD_PLAYERS.sort(key=lambda x: x["xp"], reverse=True)
        current_snapshot = [dict(p) for p in LEADERBOARD_PLAYERS]

    _broadcast_leaderboard_event("rival_update", {
        "rival": user_player,
        "players": current_snapshot,
    })

    return jsonify({"status": "ok", "user": user_player, "players": current_snapshot})
