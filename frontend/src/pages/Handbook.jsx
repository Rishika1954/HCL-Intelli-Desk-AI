import { useEffect, useRef, useState } from 'react'
import { ExternalLink, FileUp, Lock } from 'lucide-react'
import { api, formatDate, pdfUrl } from '../lib/api.js'

const STEPS = [
  ['Question', 'Employee asks in natural language.'],
  ['Embed', 'Gemini converts the question into a vector.'],
  ['Retrieve', 'Vector similarity search finds relevant chunks.'],
  ['Augment', 'Retrieved passages are added to the prompt.'],
  ['Generate', 'Gemini writes a grounded answer.'],
  ['Cite', 'The response includes verified page references.'],
]

export default function Handbook() {
  const [h, setH] = useState(null)
  const [err, setErr] = useState('')
  const [file, setFile] = useState(null)
  const [fileErr, setFileErr] = useState('')
  const [drag, setDrag] = useState(false)
  const input = useRef(null)

  useEffect(() => { api.handbook().then(setH).catch((e) => setErr(e.message)) }, [])

  const pick = (f) => {
    setFileErr('')
    if (!f) return
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) { setFile(null); return setFileErr('Choose a PDF file.') }
    if (f.size > 25 * 1024 * 1024) { setFile(null); return setFileErr('That file is over 25 MB.') }
    setFile(f)
  }

  if (err) return <div className="p-8 text-red-700">{err}</div>
  if (!h) return <div className="p-8 text-slate-500">Loading handbook…</div>

  const rows = [
    ['Title', h.title || 'Index not built'],
    ['Pages', h.page_count ?? '—'],
    ['Chunks', h.chunk_count ?? '—'],
    ['Index built', formatDate(h.built_at)],
    ['Embedding model', h.embedding_model],
    ['Fingerprint', h.fingerprint || '—'],
  ]

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <p className="eyebrow">KNOWLEDGE BASE</p>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Handbook & RAG</h1>

      <section className="card mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-navy-900">Current Handbook</h2>
          {h.pdf_available && <a className="btn-primary" href={pdfUrl()} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Open PDF</a>}
        </div>
        {!h.index_available && <p className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-amber-800">The vector index has not been built. Run <code className="font-mono">python scripts/build_index.py</code>, then restart the server.</p>}
        {h.index_available && !h.index_matches_pdf && <p className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-amber-800">The PDF has changed since the index was built. Rebuild the index.</p>}
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className="mt-6">
        <h2 className="font-bold text-navy-900">How RAG Works</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="card flex gap-3 p-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm text-accent">{i + 1}</span>
              <div><p className="font-bold">{t}</p><p className="text-sm text-slate-600">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="card mt-6 p-5">
        <h2 className="font-bold text-navy-900">Replace the handbook</h2>
        <div className="mt-3 flex gap-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <Lock size={18} className="mt-0.5 shrink-0 text-slate-500" />
          <div>
            <p>{h.upload_disabled_reason}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 font-mono text-xs">
              <li>Replace the PDF inside <b>handbook/</b></li>
              <li>Run <b>python scripts/build_index.py</b></li>
              <li>Commit <b>data/vectors.json</b> and redeploy</li>
            </ol>
          </div>
        </div>
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }}
          onClick={() => input.current?.click()} role="button" tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed p-8 text-center text-sm ${drag ? 'border-hcl-blue bg-hcl-soft' : 'border-slate-300'}`}>
          <FileUp className="text-slate-400" />
          <p className="mt-2">{file ? <><b>{file.name}</b> ({(file.size / 1024).toFixed(0)} KB)</> : 'Drop a PDF here or click to choose'}</p>
          <p className="mt-1 text-xs text-slate-500">Preview only. Nothing is uploaded or saved.</p>
          <input ref={input} type="file" accept="application/pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {fileErr && <p className="mt-2 text-sm text-red-600">{fileErr}</p>}
        <button className="btn-primary mt-4" disabled title={h.upload_disabled_reason}>Upload and re-index (disabled)</button>
      </section>
    </div>
  )
}
