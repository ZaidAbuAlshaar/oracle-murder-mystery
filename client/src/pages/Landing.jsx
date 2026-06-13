import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import socket from '../socket.js'

export default function Landing() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState(searchParams.get('room') || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    socket.on('room-created', ({ code, inviteLink, players }) => {
      sessionStorage.setItem('roomCode', code)
      sessionStorage.setItem('inviteLink', inviteLink)
      sessionStorage.setItem('playerId', socket.id)
      sessionStorage.setItem('playerName', name)
      sessionStorage.setItem('isHost', 'true')
      sessionStorage.setItem('players', JSON.stringify(players))
      setLoading(false)
      navigate('/waiting')
    })

    socket.on('room-updated', ({ players, code }) => {
      sessionStorage.setItem('roomCode', code)
      sessionStorage.setItem('playerId', socket.id)
      sessionStorage.setItem('playerName', name)
      sessionStorage.setItem('isHost', 'false')
      sessionStorage.setItem('players', JSON.stringify(players))
      setLoading(false)
      navigate('/waiting')
    })

    socket.on('error', ({ message }) => {
      setError(message)
      setLoading(false)
    })

    return () => {
      socket.off('room-created')
      socket.off('room-updated')
      socket.off('error')
    }
  }, [navigate, name])

  function handleCreate() {
    if (!name.trim()) { setError('أدخل اسمك أولاً'); return }
    setError('')
    setLoading(true)
    socket.emit('create-room', { name: name.trim() })
  }

  function handleJoin() {
    if (!name.trim()) { setError('أدخل اسمك أولاً'); return }
    if (!roomCode.trim()) { setError('أدخل رمز الغرفة'); return }
    setError('')
    setLoading(true)
    socket.emit('join-room', { code: roomCode.trim().toUpperCase(), name: name.trim() })
  }

  return (
    <div className="min-h-screen bg-oracle-bg flex flex-col items-center justify-center px-4 font-arabic">
      {/* Logo */}
      <div className="mb-10 text-center">
        <div className="text-6xl font-bold tracking-widest mb-2" style={{ color: '#00F57A', letterSpacing: '0.2em' }}>
          أوراكل
        </div>
        <div className="text-oracle-muted text-sm tracking-wide">لعبة التحقيق والغموض</div>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-oracle-surface rounded-2xl p-6 space-y-5 border border-white/5 shadow-2xl">
        {/* Name input */}
        <div>
          <label className="block text-oracle-muted text-xs mb-2">اسمك في اللعبة</label>
          <input
            className="w-full bg-oracle-card border border-white/10 rounded-xl px-4 py-3 text-oracle-text placeholder-oracle-muted focus:outline-none focus:border-oracle-accent transition-colors"
            placeholder="مثلاً: سارة"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (roomCode ? handleJoin() : handleCreate())}
            maxLength={20}
          />
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-oracle-muted text-xs">أو</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Create button */}
        <button
          onClick={handleCreate}
          disabled={loading}
          className="w-full py-3 rounded-xl font-bold text-oracle-bg transition-all active:scale-95 disabled:opacity-50"
          style={{ background: '#00F57A' }}
        >
          {loading ? 'جارٍ الإنشاء...' : 'إنشاء غرفة جديدة'}
        </button>

        {/* Join section */}
        <div className="space-y-2">
          <label className="block text-oracle-muted text-xs">رمز الغرفة للانضمام</label>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-oracle-card border border-white/10 rounded-xl px-4 py-3 text-oracle-text placeholder-oracle-muted focus:outline-none focus:border-oracle-accent transition-colors text-center tracking-widest text-lg"
              placeholder="1234"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              maxLength={4}
            />
            <button
              onClick={handleJoin}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-oracle-accent text-oracle-accent font-bold transition-all active:scale-95 disabled:opacity-50 hover:bg-oracle-accent/10"
            >
              انضم
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="text-oracle-danger text-sm text-center bg-oracle-danger/10 rounded-lg py-2">
            {error}
          </div>
        )}
      </div>

      <div className="mt-8 text-oracle-muted text-xs text-center">
        لا حاجة لتحميل أي شيء · يعمل على الهاتف والحاسوب
      </div>
    </div>
  )
}
