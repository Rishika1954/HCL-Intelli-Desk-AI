import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'

const KEY = 'hcl-capital-conversations-v1'
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function useConversations() {
  const [convs, setConvs] = useState(load)
  const [pending, setPending] = useState({}) // conversationId -> true while awaiting reply
  const ref = useRef(convs)
  ref.current = convs

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(convs)) } catch { /* storage full/blocked */ }
  }, [convs])

  const patch = useCallback((id, fn) => {
    setConvs((all) => all.map((c) => (c.id === id ? { ...fn(c), updatedAt: Date.now() } : c)))
  }, [])

  const ask = useCallback(async (id, question, history) => {
    setPending((p) => ({ ...p, [id]: true }))
    try {
      const res = await api.chat(question, history)
      patch(id, (c) => ({
        ...c,
        messages: [...c.messages, { id: uid(), role: 'assistant', content: res.answer, sources: res.sources, grounded: res.grounded, model: res.model }],
      }))
    } catch (err) {
      patch(id, (c) => ({
        ...c,
        messages: [...c.messages, { id: uid(), role: 'assistant', content: err.message, error: true }],
      }))
    } finally {
      setPending((p) => { const n = { ...p }; delete n[id]; return n })
    }
  }, [patch])

  const toHistory = (messages) =>
    messages.filter((m) => !m.error).slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))

  /** Sends a question; creates the conversation when id is null. Returns the conversation id. */
  const send = useCallback((id, text) => {
    const question = text.trim()
    if (!question) return id
    const msg = { id: uid(), role: 'user', content: question }
    const existing = ref.current.find((c) => c.id === id)
    const history = existing ? toHistory(existing.messages) : []
    let cid = id
    if (existing) {
      patch(id, (c) => ({ ...c, messages: [...c.messages, msg] }))
    } else {
      cid = uid()
      const title = question.length > 48 ? question.slice(0, 48).trimEnd() + '…' : question
      setConvs((all) => [{ id: cid, title, createdAt: Date.now(), updatedAt: Date.now(), messages: [msg] }, ...all])
    }
    ask(cid, question, history)
    return cid
  }, [ask, patch])

  const retry = useCallback((id, errorMsgId) => {
    const c = ref.current.find((x) => x.id === id)
    if (!c) return
    const idx = c.messages.findIndex((m) => m.id === errorMsgId)
    const userMsg = c.messages[idx - 1]
    if (idx < 1 || userMsg?.role !== 'user') return
    const history = toHistory(c.messages.slice(0, idx - 1))
    patch(id, (x) => ({ ...x, messages: x.messages.filter((m) => m.id !== errorMsgId) }))
    ask(id, userMsg.content, history)
  }, [ask, patch])

  const remove = useCallback((id) => setConvs((all) => all.filter((c) => c.id !== id)), [])

  const answeredCount = convs.reduce(
    (n, c) => n + c.messages.filter((m) => m.role === 'assistant' && !m.error).length, 0)

  return { convs, pending, send, retry, remove, answeredCount }
}
