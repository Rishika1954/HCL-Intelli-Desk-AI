"""Read-only, precomputed vector index loaded from data/vectors.json."""
import json
from functools import lru_cache
from pathlib import Path

import numpy as np

from .config import VECTORS_PATH
from .errors import IndexMissingError


class VectorStore:
    def __init__(self, meta: dict, chunks: list[dict], matrix: np.ndarray):
        self.meta, self.chunks, self.matrix = meta, chunks, matrix
        self.by_id = {c["chunk_id"]: i for i, c in enumerate(chunks)}

    @classmethod
    def load(cls, path: Path | None = None) -> "VectorStore":
        path = path or VECTORS_PATH
        if not path.exists():
            raise IndexMissingError(
                "The vector index (data/vectors.json) is missing. Run `python scripts/build_index.py`."
            )
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
            chunks = raw["chunks"]
            matrix = np.asarray([c["embedding"] for c in chunks], dtype=np.float32)
        except (KeyError, ValueError, json.JSONDecodeError) as exc:
            raise IndexMissingError(f"The vector index is unreadable: {exc}") from exc
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        matrix = matrix / norms
        slim = [{k: v for k, v in c.items() if k != "embedding"} for c in chunks]
        return cls(raw.get("meta", {}), slim, matrix)

    def search(self, query_vec: np.ndarray, k: int) -> list[tuple[int, float]]:
        scores = self.matrix @ (query_vec / (np.linalg.norm(query_vec) or 1.0))
        order = np.argsort(-scores)[:k]
        return [(int(i), float(scores[i])) for i in order]


@lru_cache(maxsize=1)
def get_store() -> VectorStore:
    return VectorStore.load()


def reset_store_cache() -> None:
    get_store.cache_clear()
