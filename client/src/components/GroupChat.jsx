import { useState, useEffect, useRef } from 'react'
import socket from '../socket.js'

export default function GroupChat({ code, timeLeft }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const myName = sessionStorage.getItem('playerName') || 'أنت'

  useEffect(() => {
    socket.on('group-chat-update', (entry) => {
      setMessages(prev => [...prev, entry])
    })
    socket.on('clue-revealed', ({ clue, sharedBy }) => {
      setMessages(prev => [...prev, {
        sender: '🔍 دليل جديد',
        message: `${sharedBy} شارك: "${clue}"`,
        timestamp: Date.now(),
        isClue: true
      }])
    })
    return () => {
      socket.off('group-chat-update')
      socket.off('clue-revealed')
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function send() {
    const msg = input.trim()
    if (!msg) return
    socket.emit('group-chat', { code, message: msg })
    setInput('')
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })
  }

  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const timerColor = timeLeft < 120 ? 'text-oracle-danger' : timeLeft < 300 ? 'text-oracle-warn' : 'text-oracle-accent'

  return (
    <div className="flex flex-col h-full bg-oracle-surface rounded-2xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <span className="text-oracle-text font-bold text-sm">💬 غرفة التداول</span>
        <span className={`font-mono font-bold text-sm ${timerColor}`}>
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 min-h-0">
        {messages.length === 0 && (
          <div className="text-oracle-muted text-xs text-center mt-4">
            شارك ما اكتشفته مع الفريق...
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-xl px-3 py-2 text-sm ${m.isClue
              ? 'bg-oracle-accent/10 border border-oracle-accent/30 text-oracle-accent'
              : m.sender === myName
                ? 'bg-oracle-accent/20 text-oracle-text mr-4'
                : 'bg-oracle-card text-oracle-text ml-4'
            }`}
          >
            {m.sender !== myName && (
              <div className="text-oracle-muted text-xs mb-1">{m.sender}</div>
            )}
            <div>{m.message}</div>
            <div className="text-oracle-muted text-xs mt-1">{formatTime(m.timestamp)}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 p-3 border-t border-white/5">
        <input
          className="flex-1 bg-oracle-card border border-white/10 rounded-xl px-3 py-2 text-oracle-text text-sm placeholder-oracle-muted focus:outline-none focus:border-oracle-accent transition-colors"
          placeholder="شارك اكتشافك..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          maxLength={200}
        />
        <button
          onClick={send}
          className="px-4 py-2 rounded-xl font-bold text-oracle-bg text-sm active:scale-95 transition-all"
          style={{ background: '#00F57A' }}
        >
          إرسال
        </button>
      </div>
    </div>
  )
}
