import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import AIEmployee from './pages/AIEmployee.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Directory from './pages/Directory.jsx'
import Handbook from './pages/Handbook.jsx'
import { api } from './lib/api.js'
import { useConversations } from './lib/useConversations.js'

export default function App() {
  const store = useConversations()
  const [menuOpen, setMenuOpen] = useState(false)
  const [health, setHealth] = useState(null)
  const { pathname } = useLocation()

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ unreachable: true }))
  }, [])
  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <div className="flex h-full">
      <Sidebar store={store} health={health} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button className="rounded-md p-1 hover:bg-slate-100" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <span className="font-bold">HCL Capital</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<AIEmployee store={store} />} />
            <Route path="/chat/:id" element={<AIEmployee store={store} />} />
            <Route path="/dashboard" element={<Dashboard answered={store.answeredCount} />} />
            <Route path="/directory" element={<Directory />} />
            <Route path="/handbook" element={<Handbook />} />
            <Route path="*" element={<AIEmployee store={store} />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
