"""Usage:
    python scripts/build_index.py            # build data/vectors.json
    python scripts/build_index.py --probe    # build nothing; print similarity scores for sample queries
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.errors import AppError  # noqa: E402


def probe() -> None:
    from backend.embeddings import embed_query
    from backend.vector_store import VectorStore

    store = VectorStore.load()
    for q in ["What is insider trading?", "How do I report an ethics violation?",
              "What is the annual leave entitlement?", "Best pizza toppings"]:
        hits = store.search(embed_query(q), 3)
        print(f"\n{q}")
        for i, s in hits:
            c = store.chunks[i]
            print(f"  {s:.3f}  p.{c['page']}  {c['chunk_id']}")
    print("\nSet MIN_SCORE just below the lowest score of queries that should match.")


if __name__ == "__main__":
    try:
        if "--probe" in sys.argv:
            probe()
        else:
            from backend.ingest import build_index

            build_index()
    except (AppError, RuntimeError, FileNotFoundError) as exc:
        sys.exit(f"Error: {getattr(exc, 'message', exc)}")
