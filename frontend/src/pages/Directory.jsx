import { useEffect, useMemo, useState } from 'react'
import { MapPin, Mail, Search, X } from 'lucide-react'
import { api } from '../lib/api.js'

const initials = (n) => n.split(' ').map((p) => p[0]).slice(0, 2).join('')

export default function Directory() {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('All')
  const [selected, setSelected] = useState(null)

  useEffect(() => { api.employees().then(setData).catch((e) => setErr(e.message)) }, [])
  const departments = useMemo(() => (data ? [...new Set(data.employees.map((e) => e.department))] : []), [data])
  const list = useMemo(() => {
    if (!data) return []
    const t = q.trim().toLowerCase()
    return data.employees.filter((e) =>
      (dept === 'All' || e.department === dept) &&
      (!t || [e.name, e.designation, e.department, e.location].some((f) => f.toLowerCase().includes(t))))
  }, [data, q, dept])

  if (err) return <div className="p-8 text-red-700">{err}</div>
  if (!data) return <div className="p-8 text-slate-500">Loading directory…</div>

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
      <p className="eyebrow">PEOPLE</p>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Employee Directory</h1>
      <p className="mt-1 text-sm text-slate-500">{data.notice}</p>

      <div className="relative mt-6">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, designation, department or city"
          aria-label="Search employees" className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-hcl-blue" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {['All', ...departments].map((d) => (
          <button key={d} onClick={() => setDept(d)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${dept === d ? 'border-hcl-blue bg-hcl-blue text-white' : 'border-slate-300 bg-white hover:border-hcl-blue'}`}>{d}</button>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-500">{list.length} {list.length === 1 ? 'person' : 'people'}</p>

      {list.length === 0 ? (
        <div className="card mt-4 p-10 text-center text-slate-500">No one matches “{q}”{dept !== 'All' && ` in ${dept}`}. Clear the search or pick another department.</div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <button key={e.id} onClick={() => setSelected(e)} className="card p-4 text-left transition hover:border-hcl-blue">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{initials(e.name)}</div>
                <div className="min-w-0">
                  <p className="truncate font-bold">{e.name}</p>
                  <p className="truncate text-sm text-slate-500">{e.designation}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="rounded-full bg-hcl-soft px-2 py-1 text-hcl-dark">{e.department}</span>
                <span className="flex items-center gap-1 text-slate-500"><MapPin size={12} /> {e.location}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-label={selected.name} className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-900 text-lg font-bold text-white">{initials(selected.name)}</div>
                <div><p className="text-lg font-bold">{selected.name}</p><p className="text-sm text-slate-500">{selected.designation}</p></div>
              </div>
              <button aria-label="Close" onClick={() => setSelected(null)} className="rounded p-1 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              {[['Employee ID', selected.id], ['Department', selected.department], ['Location', selected.location]].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
              <div className="flex justify-between"><dt className="text-slate-500">Email</dt>
                <dd><a className="flex items-center gap-1 font-medium text-hcl-blue" href={`mailto:${selected.email}`}><Mail size={14} /> {selected.email}</a></dd></div>
            </dl>
          </div>
        </div>
      )}
    </div>
  )
}
