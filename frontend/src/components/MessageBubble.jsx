import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { AlertTriangle, Check, Copy, RotateCcw, Sparkles } from 'lucide-react'
import SourceCitation from './SourceCitation.jsx'

export default function MessageBubble({ message, onRetry }) {
  const [copied, setCopied] = useState(false)

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-hcl-blue px-4 py-3 text-[15px] text-white sm:max-w-[75%]">{message.content}</div>
      </div>
    )
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(message.content); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ }
  }

  return (
    <div className="flex gap-3">
      <div className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${message.error ? 'bg-red-500' : 'bg-navy-900'}`}>
        {message.error ? <AlertTriangle size={16} /> : <Sparkles size={16} />}
      </div>
      <div className="min-w-0 max-w-[85%]">
        <div className={`rounded-2xl rounded-tl-sm border px-4 py-3 text-[15px] leading-relaxed ${message.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-slate-200 bg-white'}`}>
          {message.error ? <p>{message.content}</p> : <div className="md"><ReactMarkdown>{message.content}</ReactMarkdown></div>}
          {message.grounded === false && !message.error && (
            <p className="mt-3 inline-block rounded-md bg-accent-soft px-2 py-1 text-xs text-amber-800">Not found in the handbook. Check with HR or Compliance.</p>
          )}
          <SourceCitation sources={message.sources} />
        </div>
        <div className="mt-1.5 flex items-center gap-3 pl-1 text-xs text-slate-500">
          {message.error ? (
            <button onClick={onRetry} className="inline-flex items-center gap-1 font-medium text-hcl-blue hover:underline"><RotateCcw size={12} /> Retry</button>
          ) : (
            <button onClick={copy} className="inline-flex items-center gap-1 hover:text-hcl-blue">
              {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy answer</>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
