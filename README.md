# HCL Capital AI Employee Assistant

React (Vite + Tailwind) frontend and FastAPI backend. Answers questions about the Employee Code of Business Ethics and Conduct using real semantic RAG: Gemini embeddings, a precomputed vector index, cosine retrieval, Gemini generation, and page citations that are verified against the retrieved chunks.

## How it works
1. `scripts/build_index.py` extracts text from `handbook/*.pdf` (pypdf, physical page numbers), chunks per page (1000 chars, 200 overlap), embeds with `gemini-embedding-001` (`RETRIEVAL_DOCUMENT`, 768 dims, L2-normalised) and writes `data/vectors.json`.
2. At runtime only the user's question is embedded (`RETRIEVAL_QUERY`). Cosine similarity ranks chunks, the top 4 above `MIN_SCORE` are kept, plus adjacent context for the best hit.
3. Gemini (`gemini-flash-lite-latest`, temperature 0.1) returns structured JSON: `answer`, `grounded`, `used_chunk_ids`. Only chunk IDs that were actually retrieved become sources; invented IDs are dropped and unverifiable page numbers are flagged.
4. If nothing clears the threshold, Gemini is not called and the app says the answer is not in the handbook.

## Run locally
```bash
# 1. Backend deps (Python 3.11+)
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 2. Frontend deps
cd frontend && npm install && cd ..

# 3. Put your key in .env  (GEMINI_API_KEY=...). .env is git-ignored.

# 4. Build the vector index (calls the Gemini embedding API once)
python scripts/build_index.py
python scripts/build_index.py --probe     # optional: inspect similarity scores to tune MIN_SCORE

# 5. Run (two terminals)
uvicorn api.index:app --reload --port 8000
cd frontend && npm run dev                # http://localhost:5173 (proxies /api to :8000)
```

## Deploy to Vercel
1. `data/vectors.json` must exist and be committed (step 4 above). It is not git-ignored; `.env` is.
2. Push to GitHub, import the repo in Vercel (root directory = repo root, framework preset "Other").
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `MIN_SCORE`, ...) under Project Settings > Environment Variables.
4. Deploy, then check `https://<your-app>/api/health` returns `"rag_ready": true`.

`vercel.json` builds the frontend into `frontend/dist`, routes `/api/*` to the FastAPI function in `api/index.py`, falls back to `index.html` for React routes, and bundles `backend/`, `data/` and `handbook/` into the function.

## Replacing the handbook
Replace the PDF in `handbook/`, run `python scripts/build_index.py`, commit `data/vectors.json`, redeploy. The in-app upload box is a preview only and is deliberately disabled: Vercel's filesystem is not persistent and no authentication provider is configured.

## Tests
`pip install -r requirements-dev.txt && pytest tests`

These run offline with Gemini replaced by fakes. They verify PDF parsing, chunking, thresholding, citation verification, validation and error mapping. They do not measure answer quality.

## Known limitations
- Retrieval threshold `MIN_SCORE=0.45` is a starting value; calibrate it with `--probe` after building the index.
- Chat history lives in each browser's localStorage (not shared, not secure storage).
- No server-side rate limiting; serverless instances are stateless. Add Vercel firewall rules or an external limiter for public exposure.
- The directory is fictional sample data.
- The source document is dated 2012 (v1.0); answers carry a reminder to verify with HR.
