import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, LayoutDashboard, MessageSquare, Plus, Sparkles, Trash2, Users, X } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

const NAV = [
  { to: '/', label: 'AI Employee', icon: Sparkles, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/directory', label: 'Directory', icon: Users },
  { to: '/handbook', label: 'Handbook & RAG', icon: BookOpen },
]

export default function Sidebar({ store, health, open, onClose }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeId = pathname.startsWith('/chat/') ? pathname.split('/')[2] : null

  const confirmDelete = (e, c) => {
    e.stopPropagation()
    if (window.confirm(`Delete “${c.title}”?`)) {
      store.remove(c.id)
      if (activeId === c.id) navigate('/')
    }
  }

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-navy-900 text-white transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-start justify-between px-5 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-hcl-blue text-lg font-bold">H</div>
            <div>
              <div className="text-base font-bold leading-tight">HCL Capital</div>
              <div className="text-xs text-slate-300">AI Employee Assistant</div>
            </div>
          </div>
          <button className="rounded p-1 hover:bg-white/10 lg:hidden" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
        </div>

        <nav className="px-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive && (to !== '/' || !activeId) ? 'bg-hcl-blue font-medium text-white' : 'text-slate-300 hover:bg-white/10'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 flex items-center justify-between px-5">
          <span className="font-mono text-[11px] tracking-wider text-slate-400">CONVERSATIONS</span>
        </div>
        <div className="px-3 pt-2">
          <button onClick={() => navigate('/')} className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10">
            <Plus size={16} /> New Chat
          </button>
        </div>
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {store.convs.length === 0 && <p className="px-2 py-3 text-xs text-slate-400">No conversations yet. Ask your first question.</p>}
          {store.convs.map((c) => (
            <div key={c.id} role="button" tabIndex={0}
              onClick={() => navigate(`/chat/${c.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/chat/${c.id}`)}
              className={`group mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ${activeId === c.id ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/10'}`}>
              <MessageSquare size={14} className="shrink-0 opacity-70" />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
              <button aria-label={`Delete ${c.title}`} onClick={(e) => confirmDelete(e, c)}
                className="rounded p-1 opacity-0 hover:bg-white/10 focus:opacity-100 group-hover:opacity-100"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 px-5 py-4"><StatusBadge health={health} /></div>
      </aside>
    </>
  )
}
