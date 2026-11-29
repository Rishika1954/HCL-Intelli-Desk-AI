async function request(path, options) {
  let res
  try {
    res = await fetch(path, options)
  } catch {
    const e = new Error('Cannot reach the server. Check that the backend is running.')
    e.status = 0
    throw e
  }
  let data = null
  try { data = await res.json() } catch { /* non-JSON body */ }
  if (!res.ok) {
    const d = data?.detail
    const msg = typeof d === 'string' ? d : d?.message || (Array.isArray(d) ? 'Your message was not valid. Shorten it and try again.' : `Request failed (${res.status})`)
    const e = new Error(msg)
    e.status = res.status
    e.code = d?.code
    throw e
  }
  return data
}

export const api = {
  health: () => request('/api/health'),
  dashboard: () => request('/api/dashboard'),
  employees: () => request('/api/employees'),
  handbook: () => request('/api/handbook'),
  chat: (question, history) =>
    request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history }),
    }),
}

export const pdfUrl = (page) => `/api/handbook/pdf${page ? `#page=${page}` : ''}`

export function formatDate(iso) {
  if (!iso) return 'Not built yet'
  const d = new Date(iso)
  return isNaN(d) ? iso : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
