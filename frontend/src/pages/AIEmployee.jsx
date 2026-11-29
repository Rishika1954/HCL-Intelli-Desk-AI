import { Navigate, useNavigate, useParams } from 'react-router-dom'
import ChatWindow from '../components/ChatWindow.jsx'

export default function AIEmployee({ store }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const conversation = store.convs.find((c) => c.id === id)
  if (id && !conversation) return <Navigate to="/" replace />

  const onSend = (text) => {
    const cid = store.send(id || null, text)
    if (!id) navigate(`/chat/${cid}`)
  }
  return (
    <div className="h-full">
      <ChatWindow key={id || 'new'} conversation={conversation} pending={!!(id && store.pending[id])}
        onSend={onSend} onRetry={(msgId) => store.retry(id, msgId)} />
    </div>
  )
}
