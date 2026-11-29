"""Build data/vectors.json from the PDF in handbook/ using real Gemini embeddings."""
import json
from datetime import datetime, timezone

from .chunker import chunk_document
from .config import (CHUNK_OVERLAP, CHUNK_SIZE, EMBEDDING_DIM, EMBEDDING_MODEL, GEMINI_MODEL,
                     VECTORS_PATH)
from .document_loader import load_pdf
from .embeddings import DOC_TASK, embed_texts, get_client


def verify_models() -> None:
    """Fail early if a configured model is unavailable instead of silently substituting one."""
    client = get_client()
    for name in (EMBEDDING_MODEL, GEMINI_MODEL):
        try:
            client.models.get(model=name)
        except Exception as exc:  # noqa: BLE001
            raise SystemExit(f"Model '{name}' could not be verified: {exc}") from exc


def build_index(verbose: bool = True) -> dict:
    verify_models()
    doc = load_pdf()
    chunks = chunk_document(doc.pages, doc.title, doc.fingerprint)
    if verbose:
        print(f"PDF: {doc.path.name} | pages: {doc.page_count} | text pages: {len(doc.pages)} | chunks: {len(chunks)}")
    vectors = embed_texts([c["text"] for c in chunks], DOC_TASK)
    for c, v in zip(chunks, vectors):
        c["embedding"] = [round(float(x), 6) for x in v]
    meta = {
        "document_title": doc.title,
        "source_file": doc.path.name,
        "fingerprint": doc.fingerprint,
        "page_count": doc.page_count,
        "chunk_count": len(chunks),
        "embedding_model": EMBEDDING_MODEL,
        "embedding_dim": EMBEDDING_DIM,
        "chunk_size": CHUNK_SIZE,
        "chunk_overlap": CHUNK_OVERLAP,
        "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    VECTORS_PATH.parent.mkdir(parents=True, exist_ok=True)
    VECTORS_PATH.write_text(json.dumps({"meta": meta, "chunks": chunks}, separators=(",", ":")), encoding="utf-8")
    if verbose:
        print(f"Wrote {VECTORS_PATH} ({VECTORS_PATH.stat().st_size / 1024:.0f} KB)")
    return meta
