"""Page-aware chunking. Chunks never span pages, so every citation is an exact page."""
from .config import CHUNK_OVERLAP, CHUNK_SIZE


def _hard_split(line: str, size: int) -> list[str]:
    out, cur = [], ""
    for word in line.split(" "):
        if len(cur) + len(word) + 1 > size and cur:
            out.append(cur)
            cur = word
        else:
            cur = f"{cur} {word}".strip()
    if cur:
        out.append(cur)
    return out


def chunk_page(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    units: list[str] = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        units.extend(_hard_split(line, size) if len(line) > size else [line])

    chunks: list[str] = []
    cur: list[str] = []
    cur_len = 0
    for unit in units:
        add = len(unit) + (1 if cur else 0)
        if cur and cur_len + add > size:
            chunks.append("\n".join(cur))
            # carry the tail of the previous chunk forward as overlap
            tail, tail_len = [], 0
            for u in reversed(cur):
                if tail_len + len(u) + 1 > overlap:
                    break
                tail.insert(0, u)
                tail_len += len(u) + 1
            cur, cur_len = tail, sum(len(u) + 1 for u in tail)
            add = len(unit) + (1 if cur else 0)
        cur.append(unit)
        cur_len += add
    if cur:
        last = "\n".join(cur)
        # avoid emitting a final chunk that is only overlap already contained in the previous one
        if not chunks or last not in chunks[-1]:
            chunks.append(last)
    return chunks


def chunk_document(pages, source: str, fingerprint: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP):
    out, n = [], 0
    for p in pages:
        for piece in chunk_page(p.text, size, overlap):
            n += 1
            out.append(
                {
                    "chunk_id": f"chunk_{n:03d}",
                    "page": p.page,
                    "source": source,
                    "text": piece,
                    "fingerprint": fingerprint,
                }
            )
    return out
