import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'

function Stat({ label, value, hint }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-navy-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export default function Dashboard({ answered }) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.dashboard().then(setD).catch((e) => setErr(e.message)) }, [])

  if (err) return <div className="p-8 text-red-700">{err}</div>
  if (!d) return <div className="p-8 text-slate-500">Loading dashboard…</div>
  const max = Math.max(...d.headcount.map((h) => h.count), 1)
  const hb = d.handbook

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <p className="eyebrow">OVERVIEW</p>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Dashboard</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Employees" value={d.employee_count} hint="Sample directory" />
        <Stat label="Departments" value={d.department_count} />
        <Stat label="Handbook chunks indexed" value={hb.chunk_count || 0} hint={hb.chunk_count ? '' : 'Index not built'} />
        <Stat label="Questions answered" value={answered} hint="In this browser" />
      </div>

      <section className="card mt-6 p-5">
        <h2 className="font-bold text-navy-900">RAG Pipeline Status</h2>
        <ol className="mt-3 divide-y divide-slate-100">
          {d.pipeline.map((s) => (
            <li key={s.name} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-slate-500">{s.detail}</p>
              </div>
              {s.status === 'ready'
                ? <span className="flex items-center gap-1 text-sm text-emerald-600"><CheckCircle2 size={16} /> Ready</span>
                : <span className="flex items-center gap-1 text-sm text-amber-600"><CircleAlert size={16} /> Needs setup</span>}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold text-navy-900">Department Headcount</h2>
          <div className="mt-4 space-y-3">
            {d.headcount.map((h) => (
              <div key={h.department} className="flex items-center gap-3 text-sm">
                <span className="w-36 shrink-0 truncate">{h.department}</span>
                <div className="h-5 flex-1 rounded bg-slate-100">
                  <div className="h-5 rounded bg-hcl-blue" style={{ width: `${(h.count / max) * 100}%` }} />
                </div>
                <span className="w-6 text-right font-mono">{h.count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-bold text-navy-900">Handbook and models</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ['Document', hb.title || 'Index not built'],
              ['PDF pages', hb.page_count ?? '—'],
              ['Chunks', hb.chunk_count || '—'],
              ['Embedding model', hb.embedding_model],
              ['Generation model', hb.generation_model],
              ['Index built', formatDate(hb.built_at)],
              ['API health', d.api_health === 'ok' ? 'OK' : 'Degraded (see pipeline)'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
                <dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  )
}
