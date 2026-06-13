import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import socket from '../socket.js'

export default function Accusation() {
  const navigate = useNavigate()
  const code = sessionStorage.getItem('roomCode') || ''
  const scenario = (() => {
    try { return JSON.parse(sessionStorage.getItem('scenario') || 'null') } catch { return null }
  })()

  const [voted, setVoted] = useState(null)
  const [votesInfo, setVotesInfo] = useState({ totalVotes: 0, totalPlayers: 1 })

  useEffect(() => {
    socket.on('votes-updated', (info) => setVotesInfo(info))
    socket.on('all-accused', (data) => {
      sessionStorage.setItem('accusationResult', JSON.stringify(data))
      navigate('/reveal')
    })
    return () => {
      socket.off('votes-updated')
      socket.off('all-accused')
    }
  }, [navigate])

  function vote(index) {
    if (voted !== null) return
    setVoted(index)
    socket.emit('submit-accusation', { code, suspectIndex: index })
    if (navigator.vibrate) navigator.vibrate([100, 50, 200])
  }

  const suspects = scenario?.suspects || []
  const avatarColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA']

  return (
    <div className="min-h-screen bg-oracle-bg flex flex-col items-center justify-center px-4 font-arabic">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-3xl font-bold text-oracle-text">من هو القاتل؟</div>
          <div className="text-oracle-muted text-sm">{scenario?.title}</div>
          {voted !== null && (
            <div className="text-oracle-accent text-sm mt-2">
              ✅ صوّتك سُجِّل — في انتظار بقية اللاعبين
            </div>
          )}
        </div>

        {/* Votes counter */}
        <div className="flex items-center justify-center gap-2">
          <div className="flex gap-1">
            {Array.from({ length: votesInfo.totalPlayers }).map((_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full transition-all ${
                  i < votesInfo.totalVotes ? 'bg-oracle-accent' : 'bg-oracle-muted/30'
                }`}
              />
            ))}
          </div>
          <span className="text-oracle-muted text-sm">
            {votesInfo.totalVotes}/{votesInfo.totalPlayers} صوّتوا
          </span>
        </div>

        {/* Suspect cards */}
        <div className="space-y-3">
          {suspects.map((s, i) => (
            <button
              key={i}
              onClick={() => vote(i)}
              disabled={voted !== null}
              className={`w-full rounded-2xl p-4 text-right transition-all active:scale-95 border ${
                voted === i
                  ? 'border-oracle-danger bg-oracle-danger/20'
                  : voted !== null
                    ? 'border-white/5 bg-oracle-card opacity-50 cursor-not-allowed'
                    : 'border-white/10 bg-oracle-card hover:border-oracle-danger/50 hover:bg-oracle-danger/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-oracle-bg text-lg flex-shrink-0"
                  style={{ background: avatarColors[i % avatarColors.length] }}
                >
                  {s.name.charAt(0)}
                </div>
                <div className="text-right flex-1">
                  <div className="text-oracle-text font-bold">{s.name}</div>
                  <div className="text-oracle-muted text-sm">{s.relation}</div>
                </div>
                {voted === i && <div className="text-oracle-danger text-xl">⚠️</div>}
              </div>
            </button>
          ))}
        </div>

        <div className="text-oracle-muted text-xs text-center">
          اختر الشخص الذي تعتقد أنه القاتل
        </div>
      </div>
    </div>
  )
}
