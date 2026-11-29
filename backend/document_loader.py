"""PDF discovery and text extraction (build-time only; pypdf is imported lazily)."""
import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from .config import HANDBOOK_DIR


@dataclass
class PageText:
    page: int  # physical, 1-based PDF page number
    text: str


@dataclass
class LoadedDocument:
    path: Path
    title: str
    fingerprint: str
    page_count: int
    pages: list[PageText]


_BOILERPLATE = [
    re.compile(r"^W\.e\.f\b", re.I),
    re.compile(r"HCL Technologies Ltd\.?-Confidential", re.I),
    re.compile(r"^Employee Code\s+of Business Ethics and Conduct\s*,\s*Global", re.I),
    re.compile(r"^Ver\s?\d+(\.\d+)?$", re.I),
]


def find_pdf() -> Path:
    pdfs = sorted(HANDBOOK_DIR.glob("*.pdf"))
    if not pdfs:
        raise FileNotFoundError(
            f"No PDF found in {HANDBOOK_DIR}. Place the handbook PDF there and rebuild the index."
        )
    return pdfs[0]


def fingerprint(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()[:16]


def _clean_page(raw: str, page_no: int) -> str:
    lines = []
    raw = re.sub(r"[\ue000-\uf8ff]", "", raw.replace("\x00", ""))  # private-use bullet glyphs
    for line in raw.splitlines():
        s = re.sub(r"[ \t]+", " ", line).strip()
        if not s:
            continue
        if s == str(page_no) or any(p.search(s) for p in _BOILERPLATE):
            continue
        lines.append(s)
    return "\n".join(lines)


def _guess_title(first_page_text: str, path: Path) -> str:
    parts = []
    for line in first_page_text.splitlines():
        if not line.strip():
            continue
        if re.search(r"HCL Technologies|all rights|©", line, re.I):
            break
        parts.append(line.strip())
        if len(parts) >= 4:
            break
    title = " ".join(parts).strip()
    return title or path.stem.replace("-", " ").replace("_", " ").title()


def load_pdf(path: Path | None = None) -> LoadedDocument:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    path = path or find_pdf()
    try:
        reader = PdfReader(str(path))
        raw_pages = [(p.extract_text() or "") for p in reader.pages]
    except (PdfReadError, ValueError, OSError) as exc:
        raise RuntimeError(f"Could not read PDF '{path.name}': {exc}") from exc

    pages = []
    for i, raw in enumerate(raw_pages, start=1):
        text = _clean_page(raw, i)
        if text:  # skip empty / image-only pages safely
            pages.append(PageText(page=i, text=text))
    if not pages:
        raise RuntimeError(
            f"'{path.name}' has no selectable text (it may be a scanned PDF). OCR is not supported."
        )
    title = _guess_title(raw_pages[0], path)
    return LoadedDocument(path, title, fingerprint(path), len(raw_pages), pages)
