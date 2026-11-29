export default function StatusBadge({ health }) {
  let dot = 'bg-slate-400'
  let label = 'Checking…'
  if (health?.unreachable) { dot = 'bg-red-500'; label = 'Backend offline' }
  else if (health?.rag_ready) { dot = 'bg-emerald-400'; label = 'Gemini API · RAG Ready' }
  else if (health) { dot = 'bg-amber-400'; label = 'Setup needed' }
  return (
    <div className="flex items-center gap-2 font-mono text-xs text-slate-300" role="status">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </div>
  )
}
