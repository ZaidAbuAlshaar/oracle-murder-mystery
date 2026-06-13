import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import socket from '../socket.js'

export default function Brief() {
  const navigate = useNavigate()
  const clue = sessionStorage.getItem('myClue') || 'جارٍ تحميل معلومتك...'
  const code = sessionStorage.getItem('roomCode') || ''
  const [done, setDone] = useState(false)
  const [waitingCount, setWaitingCount] = useState(0)

  const scenarioMeta = (() => {
    try { return JSON.parse(sessionStorage.getItem('scenarioMeta') || 'null') } catch { return null }
  })()

  useEffect(() => {
    socket.on('game-started', ({ scenario }) => {
      if (scenario) sessionStorage.setItem('scenario', JSON.stringify(scenario))
      navigate('/investigation')
    })

    socket.on('room-updated', ({ players }) => {
      const readyCount = players.filter(p => p.ready).length
      setWaitingCount(readyCount)
    })

    return () => {
      socket.off('game-started')
      socket.off('room-updated')
    }
  }, [navigate])

  function handleReady() {
    setDone(true)
    socket.emit('player-brief-done', { code })
  }

  return (
    <div className="min-h-screen bg-oracle-bg flex flex-col font-arabic">
      {/* Scenario context bar */}
      {scenarioMeta && (
        <div className="bg-oracle-surface border-b border-white/5 px-4 py-3">
          <div className="text-oracle-accent text-sm font-bold">{scenarioMeta.title}</div>
          <div className="text-oracle-muted text-xs mt-0.5">{scenarioMeta.setting}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-md space-y-8">
          {/* Victim info */}
          {scenarioMeta?.victim && (
            <div className="bg-oracle-card border border-oracle-danger/20 rounded-2xl p-4 text-center">
              <div className="text-oracle-danger text-xs mb-2">🔴 الضحية</div>
              <div className="text-oracle-text font-bold">{scenarioMeta.victim.name}</div>
              <div className="text-oracle-muted text-sm">{scenarioMeta.victim.occupation}</div>
            </div>
          )}

          {/* Private clue */}
          <div className="text-center">
            <div className="text-oracle-muted text-xs tracking-widest mb-4">معلومتك السرية</div>
            <div className="bg-oracle-surface border border-oracle-accent/40 rounded-2xl p-6 shadow-xl shadow-oracle-accent/5">
              <div className="text-oracle-warn text-xs mb-4">⚠️ لا تشاركها بصوت عالٍ — للتحقيق فقط</div>
              <p className="text-oracle-text text-lg leading-relaxed font-medium">{clue}</p>
            </div>
            <div className="text-oracle-muted text-xs mt-4">
              استخدمها لمواجهة المشتبهين في الاستجواب
            </div>
          </div>

          {/* Suspects preview */}
          {scenarioMeta?.suspects && (
            <div className="bg-oracle-card rounded-2xl p-4 border border-white/5">
              <div className="text-oracle-muted text-xs mb-3">المشتبهون الذين ستستجوبهم</div>
              <div className="space-y-2">
                {scenarioMeta.suspects.map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span className="text-oracle-muted text-xs w-5 text-center">{i + 1}</span>
                    <span className="text-oracle-text font-medium">{s.name}</span>
                    <span className="text-oracle-muted">—</span>
                    <span className="text-oracle-muted text-xs">{s.relation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CTA */}
          {!done ? (
            <button
              onClick={handleReady}
              className="w-full py-4 rounded-xl font-bold text-oracle-bg text-lg transition-all active:scale-95"
              style={{ background: '#00F57A' }}
            >
              فهمت — ابدأ التحقيق
            </button>
          ) : (
            <div className="text-center">
              <div className="text-oracle-accent font-medium mb-2">✅ جاهز!</div>
              <div className="text-oracle-muted text-sm animate-pulse">
                في انتظار بقية اللاعبين...
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
