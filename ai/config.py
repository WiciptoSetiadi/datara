"""Konfigurasi service rekomendasi click-item & RAG chatbot Reza Catering."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

ARTIFACT_PATH = BASE_DIR / "artifacts" / "recommender_click_item.joblib"
FALLBACK_ARTIFACT_PATH = (
    BASE_DIR.parent
    / "data-science"
    / "artifacts_rekomendasi"
    / "recommender_click_item.joblib"
)
# Opsional: sumber harga jika artefak belum menyimpan kolom harga.
KATALOG_CSV_PATH = BASE_DIR.parent / "data-science" / "katalog_menu" / "katalog_menu.csv"

# Sumber katalog relasional 5 tabel untuk indexing RAG.
CATALOG_PERIOD = (os.getenv("CATALOG_PERIOD") or "2027").strip()
CATALOG_MENU_DIR = (
    BASE_DIR.parent / "data-science" / "katalog_menu" / CATALOG_PERIOD
)

HOST = "0.0.0.0"
PORT = int(os.getenv("PORT") or "5000")

# Bobot default model hybrid.
ALPHA = 0.15
BETA = 0.75
GAMMA = 0.10
DECAY = 0.7

DEFAULT_TOP_K = 6
MIN_TOP_K = 1
MAX_TOP_K = 20
DEFAULT_KATALOG_LIMIT = 50


def _env_bool(env_name: str, default: bool) -> bool:
    raw = (os.getenv(env_name) or "").strip().lower()
    if not raw:
        return default
    return raw in {"1", "true", "yes", "y", "on"}


def _resolve_rag_path(env_name: str, default_value: str) -> Path:
    raw = (os.getenv(env_name) or default_value).strip()
    path = Path(raw)
    if path.is_absolute():
        return path
    if path.parts and path.parts[0] == "ai":
        return (BASE_DIR.parent / path).resolve()
    return (BASE_DIR / path).resolve()


# Konfigurasi Gemini & RAG chatbot.
GEMINI_API_KEY = (os.getenv("GEMINI_API_KEY") or "").strip()
GEMINI_CHAT_MODEL = (os.getenv("GEMINI_CHAT_MODEL") or "gemini-2.5-flash").strip()

# Vertex AI (default). Set USE_VERTEX_AI=false untuk fallback ke GEMINI_API_KEY.
USE_VERTEX_AI = _env_bool(
    "USE_VERTEX_AI", _env_bool("GOOGLE_GENAI_USE_VERTEXAI", True)
)
GOOGLE_CLOUD_PROJECT = (os.getenv("GOOGLE_CLOUD_PROJECT") or "").strip()
GOOGLE_CLOUD_LOCATION = (os.getenv("GOOGLE_CLOUD_LOCATION") or "us-central1").strip()
# Opsional: path Service Account JSON; kosong = Application Default Credentials.
GOOGLE_APPLICATION_CREDENTIALS = (
    os.getenv("GOOGLE_APPLICATION_CREDENTIALS") or ""
).strip()
RAG_EMBED_MODEL = (
    os.getenv("RAG_EMBED_MODEL")
    or "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
).strip()
RAG_INDEX_PATH = _resolve_rag_path("RAG_INDEX_PATH", "ai/artifacts/rag_faiss.index")
RAG_DOCS_PATH = _resolve_rag_path("RAG_DOCS_PATH", "ai/artifacts/rag_docs.json")
RAG_TOP_K = 5
CHAT_MAX_HISTORY = 6
CHAT_MAX_MESSAGE_LENGTH = 500
RAG_EMBED_BATCH_SIZE = 32


def resolve_artifact_path() -> Path:
    """Pilih artefak di ai/artifacts, fallback ke artefak data-science."""
    if ARTIFACT_PATH.exists():
        return ARTIFACT_PATH
    if FALLBACK_ARTIFACT_PATH.exists():
        return FALLBACK_ARTIFACT_PATH
    raise FileNotFoundError(
        f"Artefak tidak ditemukan di {ARTIFACT_PATH} maupun {FALLBACK_ARTIFACT_PATH}"
    )
