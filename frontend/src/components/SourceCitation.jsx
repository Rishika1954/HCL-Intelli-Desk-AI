import { FileText } from 'lucide-react'
import { pdfUrl } from '../lib/api.js'

export default function SourceCitation({ sources }) {
  if (!sources?.length) return null
  const pages = [...new Map(sources.map((s) => [s.page, s])).values()]
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Sources</span>
        {pages.map((s) => (
          <a key={s.page} href={pdfUrl(s.page)} target="_blank" rel="noreferrer" title="Open this page of the handbook PDF"
            className="inline-flex items-center gap-1 rounded-full border border-hcl-blue/30 bg-hcl-soft px-2.5 py-1 font-mono text-xs text-hcl-dark hover:border-hcl-blue">
            <FileText size={12} /> Page {s.page}
          </a>
        ))}
      </div>
      <details className="mt-2 text-xs text-slate-600">
        <summary className="cursor-pointer select-none text-slate-500 hover:text-hcl-blue">View retrieved passages</summary>
        <ul className="mt-2 space-y-2">
          {sources.map((s) => (
            <li key={s.chunk_id} className="rounded-lg border-l-2 border-accent bg-slate-50 p-2.5">
              <a href={pdfUrl(s.page)} target="_blank" rel="noreferrer" className="font-mono text-hcl-blue hover:underline">p. {s.page} · {s.chunk_id}</a>
              <p className="mt-1 whitespace-pre-line">{s.snippet}{s.snippet.length >= 320 ? '…' : ''}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
