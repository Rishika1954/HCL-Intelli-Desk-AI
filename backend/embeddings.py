"""Gemini embeddings with batching, retry/backoff and L2 normalisation."""
import time

import numpy as np

from .config import EMBEDDING_DIM, EMBEDDING_MODEL, REQUEST_TIMEOUT_MS, get_api_key
from .errors import ConfigError, RateLimitError, UpstreamError

DOC_TASK = "RETRIEVAL_DOCUMENT"
QUERY_TASK = "RETRIEVAL_QUERY"
_client = None


def get_client():
    global _client
    key = get_api_key()
    if not key:
        raise ConfigError("GEMINI_API_KEY is not configured on the server.")
    if _client is None:
        from google import genai
        from google.genai import types

        _client = genai.Client(
            api_key=key, http_options=types.HttpOptions(timeout=REQUEST_TIMEOUT_MS)
        )
    return _client


def translate_error(exc: Exception) -> Exception:
    code = getattr(exc, "code", None)
    if code == 429:
        return RateLimitError("The Gemini API rate limit was reached. Please retry in a moment.")
    if code in (401, 403):
        return ConfigError("The Gemini API rejected the configured key (check GEMINI_API_KEY).")
    return UpstreamError("The Gemini API request failed. Please try again.")


def _normalize(vectors: list[list[float]]) -> np.ndarray:
    arr = np.asarray(vectors, dtype=np.float32)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    return arr / norms


def embed_texts(texts: list[str], task_type: str, batch_size: int = 50, retries: int = 5) -> np.ndarray:
    from google.genai import types

    client = get_client()
    out: list[list[float]] = []
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        for attempt in range(retries):
            try:
                resp = client.models.embed_content(
                    model=EMBEDDING_MODEL,
                    contents=batch,
                    config=types.EmbedContentConfig(
                        task_type=task_type, output_dimensionality=EMBEDDING_DIM
                    ),
                )
                out.extend(e.values for e in resp.embeddings)
                break
            except Exception as exc:  # noqa: BLE001
                code = getattr(exc, "code", None)
                if code in (429, 500, 503) and attempt < retries - 1:
                    time.sleep(min(2**attempt * 2, 30))
                    continue
                raise translate_error(exc) from exc
    return _normalize(out)


def embed_query(text: str) -> np.ndarray:
    return embed_texts([text], QUERY_TASK)[0]
