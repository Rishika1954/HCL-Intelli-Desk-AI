import { useEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import MessageBubble from './MessageBubble.jsx'

const SUGGESTIONS = [
  'What counts as a conflict of interest?',
  'What is insider trading?',
  'How do I report an ethics violation?',
  'Is there a whistleblower protection policy?',
  'What are the rules for company assets?',
]

export default function ChatWindow({ conversation, pending, onSend, onRetry }) {
  const [text, setText] = useState('')
  const endRef = useRef(null)
  const areaRef = useRef(null)
  const messages = conversation?.messages || []

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length, pending])
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }, [text])

  const submit = (value = text) => {
    const v = value.trim()
    if (!v || pending) return
    onSend(v)
    setText('')
  }

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-10">
            <p className="eyebrow">RAG · EMPLOYEE HANDBOOK</p>
            <p className="mt-1 text-sm text-slate-500">Ask the AI Employee</p>
            <h1 className="mt-4 text-3xl font-bold leading-tight text-navy-900 sm:text-4xl">Good to see you. What would you like to know about our Code of Conduct?</h1>
            <p className="mt-4 max-w-2xl text-slate-600">Ask questions about the employee handbook. Answers are generated using Gemini and grounded in relevant passages from the uploaded document, with page references.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => submit(s)} className="card px-4 py-3 text-left text-sm transition hover:border-hcl-blue hover:bg-hcl-soft">{s}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
            {messages.map((m) => <MessageBubble key={m.id} message={m} onRetry={() => onRetry(m.id)} />)}
            {pending && (
              <div className="flex items-center gap-3" aria-live="polite">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900" />
                <div className="typing flex gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-400"><span>●</span><span>●</span><span>●</span></div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>
      <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 focus-within:border-hcl-blue">
          <textarea ref={areaRef} rows={1} value={text} maxLength={2000} placeholder="Ask about the Code of Conduct…"
            aria-label="Your question"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
            className="max-h-40 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none" />
          <button onClick={() => submit()} disabled={!text.trim() || pending} aria-label="Send"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-hcl-blue text-white transition hover:bg-hcl-dark disabled:opacity-40"><ArrowUp size={18} /></button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-slate-500">Questions and handbook excerpts are processed by Google Gemini. Verify important decisions with HR or Compliance.</p>
      </div>
    </div>
  )
}
