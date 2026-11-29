"""FastAPI entrypoint (Vercel serverless function and local uvicorn target)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi import FastAPI, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse  # noqa: E402

from backend import config  # noqa: E402
from backend.employees import load_employees  # noqa: E402
from backend.errors import AppError, IndexMissingError  # noqa: E402
from backend.models import ChatRequest, ChatResponse  # noqa: E402
from backend.vector_store import get_store  # noqa: E402

MAX_BODY_BYTES = 64 * 1024
app = FastAPI(title="HCL Capital AI Employee Assistant", docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def limit_body(request: Request, call_next):
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
        return JSONResponse(status_code=413, content={"detail": {"code": "too_large", "message": "Request too large."}})
    return await call_next(request)


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": {"code": exc.code, "message": exc.message}})


def _pdf_path():
    pdfs = sorted(config.HANDBOOK_DIR.glob("*.pdf"))
    return pdfs[0] if pdfs else None


def _index_meta() -> dict | None:
    try:
        return get_store().meta
    except IndexMissingError:
        return None


@app.get("/api/health")
def health():
    meta = _index_meta()
    key = config.get_api_key() is not None
    pdf = _pdf_path() is not None
    return {
        "status": "ok" if (key and meta and pdf) else "degraded",
        "gemini_key_configured": key,
        "pdf_present": pdf,
        "index_loaded": meta is not None,
        "rag_ready": bool(key and meta and pdf),
        "env": config.APP_ENV,
    }


@app.get("/api/employees")
def employees():
    return load_employees()


@app.get("/api/handbook")
def handbook():
    meta = _index_meta()
    pdf = _pdf_path()
    fp = None
    if pdf:
        from backend.document_loader import fingerprint

        fp = fingerprint(pdf)
    return {
        "title": meta.get("document_title") if meta else None,
        "source_file": pdf.name if pdf else None,
        "page_count": meta.get("page_count") if meta else None,
        "chunk_count": meta.get("chunk_count") if meta else None,
        "built_at": meta.get("built_at") if meta else None,
        "embedding_model": meta.get("embedding_model") if meta else config.EMBEDDING_MODEL,
        "generation_model": config.GEMINI_MODEL,
        "fingerprint": meta.get("fingerprint") if meta else fp,
        "pdf_available": pdf is not None,
        "index_available": meta is not None,
        "index_matches_pdf": bool(meta and fp and meta.get("fingerprint") == fp),
        "pdf_url": "/api/handbook/pdf",
        "upload_enabled": False,
        "upload_disabled_reason": (
            "Permanent replacement is disabled: this deployment has no authentication provider or "
            "persistent storage. Replace the PDF in handbook/, run the index build, and redeploy."
        ),
    }


@app.get("/api/handbook/pdf")
def handbook_pdf():
    pdf = _pdf_path()
    if not pdf:
        return JSONResponse(status_code=404, content={"detail": {"code": "pdf_missing", "message": "Handbook PDF not found."}})
    return FileResponse(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="{pdf.name}"'})


@app.get("/api/dashboard")
def dashboard():
    emp = load_employees()
    meta = _index_meta()
    key = config.get_api_key() is not None
    ready = lambda ok: "ready" if ok else "needs_setup"  # noqa: E731
    return {
        "employee_count": len(emp["employees"]),
        "department_count": len(emp["headcount"]),
        "headcount": emp["headcount"],
        "handbook": {
            "title": meta.get("document_title") if meta else None,
            "page_count": meta.get("page_count") if meta else None,
            "chunk_count": meta.get("chunk_count") if meta else 0,
            "embedding_model": meta.get("embedding_model") if meta else config.EMBEDDING_MODEL,
            "generation_model": config.GEMINI_MODEL,
            "built_at": meta.get("built_at") if meta else None,
        },
        "api_health": "ok" if (key and meta) else "degraded",
        "pipeline": [
            {"name": "FastAPI", "detail": "Request orchestration", "status": "ready"},
            {"name": "Gemini Embeddings", "detail": "Semantic vector generation", "status": ready(key)},
            {"name": "Vector Store", "detail": "Precomputed embeddings", "status": ready(meta is not None)},
            {"name": "Gemini Flash", "detail": "Grounded response generation", "status": ready(key)},
            {"name": "Source Attribution", "detail": "PDF page citations", "status": ready(meta is not None)},
        ],
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    from backend.rag_pipeline import answer_question

    history = [h.model_dump() for h in req.history]
    return answer_question(req.question, history)
