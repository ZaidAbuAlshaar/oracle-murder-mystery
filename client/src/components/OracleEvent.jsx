import { useState, useEffect } from 'react'
import socket from '../socket.js'

export default function OracleEvent() {
  const [events, setEvents] = useState([])

  useEffect(() => {
    socket.on('oracle-event', ({ type, message }) => {
      const id = Date.now()
      setEvents(prev => [...prev, { id, type, message }])
      if (navigator.vibrate) navigator.vibrate(200)
      setTimeout(() => setEvents(prev => prev.filter(e => e.id !== id)), 8000)
    })
    return () => socket.off('oracle-event')
  }, [])

  const typeStyle = {
    'oracle-hint': 'border-oracle-accent text-oracle-accent',
    'time-pressure': 'border-oracle-danger text-oracle-danger',
    'witness-update': 'border-oracle-warn text-oracle-warn',
    'new-evidence': 'border-purple-400 text-purple-400'
  }

  if (!events.length) return null

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 space-y-2 pointer-events-none">
      {events.map(e => (
        <div
          key={e.id}
          className={`bg-oracle-surface border rounded-xl px-4 py-3 text-sm font-medium shadow-xl animate-pulse ${typeStyle[e.type] || 'border-oracle-muted text-oracle-muted'}`}
        >
          {e.message}
        </div>
      ))}
    </div>
  )
}
