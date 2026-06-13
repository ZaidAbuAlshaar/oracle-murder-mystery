import { useState, useEffect, useRef } from 'react'
import socket from '../socket.js'

export default function ChatWindow({ code, character, characterIndex }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const bottomRef = useRef(null)
  const myClue = sessionStorage.getItem('myClue') || ''

  // Reset messages when character changes
  useEffect(() => {
    setMessages([])
    setInput('')
    setThinking(false)
  }, [characterIndex])

  useEffect(() => {
    socket.on('interrogation-thinking', () => setThinking(true))

    socket.on('interrogation-response', ({ characterName, response, question, characterIndex: idx }) => {
      if (idx !== characterIndex) return
      setThinking(false)
      setMessages(prev => [...prev,
        { role: 'user', content: question },
        { role: 'assistant', content: response, name: characterName }
      ])
    })

    socket.on('interrogation-error', ({ message }) => {
      setThinking(false)
      setMessages(prev => [...prev, { role: 'system', content: message }])
    })

    return () => {
      socket.off('interrogation-thinking')
      socket.off('interrogation-response')
      socket.off('interrogation-error')
    }
  }, [characterIndex])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, thinking])

  function send() {
    const q = input.trim()
    if (!q || thinking) return
    socket.emit('interrogate-character', { code, characterIndex, question: q })
    setInput('')
  }

  function shareClue() {
    if (!myClue) return
    socket.emit('reveal-clue', { code, clue: myClue })
  }

  if (!character) {
    return (
      <div className="flex flex-col h-full bg-oracle-surface rounded-2xl border border-white/5 items-center justify-center">
        <div className="text-oracle-muted text-sm text-center px-6">
          اختر مشتبهاً من القائمة لبدء الاستجواب
        </div>
      </div>
    )
  }

  const avatarColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA']

  return (
    <div className="flex flex-col h-full bg-oracle-surface rounded-2xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-oracle-bg text-sm flex-shrink-0"
          style={{ background: avatarColors[characterIndex % avatarColors.length] }}
        >
          {character.name.charAt(0)}
        </div>
        <div>
          <div className="text-oracle-text font-bold text-sm">{character.name}</div>
          <div className="text-oracle-muted text-xs">{character.relation}</div>
        </div>
        <button
          onClick={shareClue}
          title="شارك دليلك مع الفريق"
          className="mr-auto text-xs text-oracle-muted hover:text-oracle-accent transition-colors px-2 py-1 rounded-lg hover:bg-oracle-accent/10"
        >
          🔍 شارك دليلي
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-oracle-muted text-xs text-center mt-6 leading-relaxed">
            ابدأ الاستجواب — اسأل {character.name} أي سؤال
            <br />
            <span className="text-oracle-accent/60">دليلك: {myClue}</span>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i}>
            {m.role === 'user' && (
              <div className="flex justify-start">
                <div className="bg-oracle-accent/20 text-oracle-text rounded-2xl rounded-tr-sm px-4 py-2 max-w-[85%] text-sm">
                  <div className="text-oracle-muted text-xs mb-1">أنت</div>
                  {m.content}
                </div>
              </div>
            )}
            {m.role === 'assistant' && (
              <div className="flex justify-end">
                <div className="bg-oracle-card text-oracle-text rounded-2xl rounded-tl-sm px-4 py-2 max-w-[85%] text-sm">
                  <div className="text-oracle-muted text-xs mb-1">{m.name}</div>
                  {m.content}
                </div>
              </div>
            )}
            {m.role === 'system' && (
              <div className="text-oracle-danger text-xs text-center">{m.content}</div>
            )}
          </div>
        ))}
        {thinking && (
          <div className="flex justify-end">
            <div className="bg-oracle-card rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-oracle-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-oracle-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-oracle-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 p-3 border-t border-white/5">
        <input
          className="flex-1 bg-oracle-card border border-white/10 rounded-xl px-3 py-2 text-oracle-text text-sm placeholder-oracle-muted focus:outline-none focus:border-oracle-accent transition-colors"
          placeholder={`اسأل ${character.name}...`}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          disabled={thinking}
          maxLength={300}
        />
        <button
          onClick={send}
          disabled={thinking}
          className="px-4 py-2 rounded-xl font-bold text-oracle-bg text-sm active:scale-95 transition-all disabled:opacity-50"
          style={{ background: '#00F57A' }}
        >
          اسأل
        </button>
      </div>
    </div>
  )
}
