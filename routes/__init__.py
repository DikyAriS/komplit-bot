"""
Flask Blueprint registry for ShedapBot API.
"""
from routes.dompet import bp as dompet_bp
from routes.english import bp as english_bp
from routes.habit import bp as habit_bp
from routes.media_tools import bp as media_tools_bp
from routes.music import bp as music_bp
from routes.pasfoto import bp as pasfoto_bp
from routes.pdf import bp as pdf_bp
from routes.qr import bp as qr_bp
from routes.shedapbackground import bp as shedapbackground_bp
from routes.system import bp as system_bp
from routes.transcribe import bp as transcribe_bp

BLUEPRINTS = (
    music_bp,
    media_tools_bp,
    english_bp,
    system_bp,
    transcribe_bp,
    shedapbackground_bp,
    dompet_bp,
    qr_bp,
    pdf_bp,
    pasfoto_bp,
    habit_bp,
)


def register_blueprints(app) -> None:
    """Register all feature blueprints on the Flask app."""
    for blueprint in BLUEPRINTS:
        app.register_blueprint(blueprint)
