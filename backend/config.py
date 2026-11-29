"""Central configuration. Secrets are read from the environment (backend only)."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HANDBOOK_DIR = ROOT / "handbook"
DATA_DIR = ROOT / "data"
VECTORS_PATH = DATA_DIR / "vectors.json"
EMPLOYEES_PATH = DATA_DIR / "employees.json"

try:  # .env is optional on Vercel, where variables come from project settings
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
except ImportError:  # pragma: no cover
    pass


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


def _float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except ValueError:
        return default


GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-flash-lite-latest")
GEMINI_FALLBACK_MODELS = [
    model.strip()
    for model in os.environ.get(
        "GEMINI_FALLBACK_MODELS",
        "gemini-3.1-flash-lite,gemini-3-flash-preview,gemini-flash-lite-latest",
    ).split(",")
    if model.strip()
]
EMBEDDING_MODEL = os.environ.get("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001")
EMBEDDING_DIM = _int("EMBEDDING_DIM", 768)

CHUNK_SIZE = _int("CHUNK_SIZE", 1000)
CHUNK_OVERLAP = _int("CHUNK_OVERLAP", 200)
TOP_K = _int("TOP_K", 4)
# Minimum cosine similarity for a chunk to count as relevant. Calibrate against
# your own document with `python scripts/build_index.py --probe`.
MIN_SCORE = _float("MIN_SCORE", 0.45)

MAX_QUESTION_CHARS = 2000
MAX_HISTORY_TURNS = 10
MAX_HISTORY_CHARS = 4000
REQUEST_TIMEOUT_MS = _int("REQUEST_TIMEOUT_MS", 45000)

APP_ENV = os.environ.get("APP_ENV", "development")
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]


def get_api_key() -> str | None:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key or key == "your_api_key_here":
        return None
    return key
