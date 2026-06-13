import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import socket from '../socket.js'
import QRCode from '../components/QRCode.jsx'

export default function WaitingRoom() {
  const navigate = useNavigate()
  const code = sessionStorage.getItem('roomCode') || ''
  const inviteLink = sessionStorage.getItem('inviteLink') || ''
  const isHost = sessionStorage.getItem('isHost') === 'true'
  const myId = sessionStorage.getItem('playerId') || ''

  const [players, setPlayers] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('players') || '[]') } catch { return [] }
  })
  const [ready, setReady] = useState(false)
  const [copied, setCopied] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  useEffect(() => {
    socket.on('room-updated', ({ players: p }) => {
      setPlayers(p)
      sessionStorage.setItem('players', JSON.stringify(p))
    })

    socket.on('game-starting', ({ message }) => {
      setStatusMsg(message)
      // Host triggers scenario generation after a short pause
      if (isHost) {
        setTimeout(() => socket.emit('start-game', { code }), 1500)
      }
    })

    socket.on('briefing-start', ({ clue, scenarioMeta }) => {
      sessionStorage.setItem('myClue', clue)
      if (scenarioMeta) sessionStorage.setItem('scenarioMeta', JSON.stringify(scenarioMeta))
      navigate('/brief')
    })

    socket.on('player-disconnected', ({ name, players: p }) => {
      setPlayers(p)
      sessionStorage.setItem('players', JSON.stringify(p))
      setStatusMsg(`${name} غادر الغرفة`)
    })

    socket.on('error', ({ message }) => setStatusMsg(message))

    return () => {
      socket.off('room-updated')
      socket.off('game-starting')
      socket.off('briefing-start')
      socket.off('player-disconnected')
      socket.off('error')
    }
  }, [navigate, code, isHost])

  function handleReady() {
    setReady(true)
    socket.emit('player-ready', { code })
  }

  function copyLink() {
    navigator.clipboard.writeText(inviteLink).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const myPlayer = players.find(p => p.id === myId)

  return (
    <div className="min-h-screen bg-oracle-bg flex flex-col items-center justify-center px-4 font-arabic">
      <div className="w-full max-w-sm space-y-6">
        {/* Room Code */}
        <div className="text-center">
          <div className="text-oracle-muted text-xs mb-1">رمز الغرفة</div>
          <div className="text-5xl font-bold tracking-[0.3em]" style={{ color: '#00F57A' }}>
            {code}
          </div>
        </div>

        {/* QR Code */}
        {inviteLink && (
          <div className="flex flex-col items-center gap-3">
            <QRCode value={inviteLink} size={160} />
            <button
              onClick={copyLink}
              className="text-oracle-muted text-xs hover:text-oracle-accent transition-colors"
            >
              {copied ? '✅ تم النسخ' : '📋 انسخ رابط الدعوة'}
            </button>
          </div>
        )}

        {/* Players List */}
        <div className="bg-oracle-surface rounded-2xl p-4 border border-white/5">
          <div className="text-oracle-muted text-xs mb-3">اللاعبون ({players.length}/4)</div>
          <div className="space-y-2">
            {players.map((p, i) => (
              <div key={p.id} className="flex items-center justify-between bg-oracle-card rounded-xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-oracle-muted text-xs">{i + 1}</span>
                  <span className="text-oracle-text font-medium">{p.name}</span>
                  {p.id === myId && <span className="text-oracle-accent text-xs">(أنت)</span>}
                </div>
                <div className={`w-2 h-2 rounded-full ${p.ready ? 'bg-oracle-accent' : 'bg-oracle-muted'}`} />
              </div>
            ))}
            {players.length < 4 && (
              <div className="flex items-center justify-center bg-oracle-card/50 rounded-xl px-4 py-3 border border-dashed border-white/10">
                <span className="text-oracle-muted text-sm">في انتظار المزيد...</span>
              </div>
            )}
          </div>
        </div>

        {/* Status */}
        {statusMsg && (
          <div className="text-center text-oracle-warn text-sm bg-oracle-warn/10 rounded-xl py-3">
            {statusMsg}
          </div>
        )}

        {/* Ready Button */}
        {!ready && myPlayer && !myPlayer.ready && (
          <button
            onClick={handleReady}
            className="w-full py-4 rounded-xl font-bold text-oracle-bg text-lg transition-all active:scale-95"
            style={{ background: '#00F57A' }}
          >
            أنا جاهز ✓
          </button>
        )}
        {(ready || myPlayer?.ready) && (
          <div className="text-center text-oracle-accent font-medium py-4">
            ✅ في انتظار بقية اللاعبين...
          </div>
        )}

        {players.length < 2 && (
          <div className="text-center text-oracle-muted text-xs">
            تحتاج لاعبَين على الأقل للبدء
          </div>
        )}
      </div>
    </div>
  )
}
