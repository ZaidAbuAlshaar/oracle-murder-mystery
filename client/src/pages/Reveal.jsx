import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import socket from '../socket.js'

export default function Reveal() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState(0) // 0=suspense, 1=reveal, 2=details, 3=newspaper
  const [newspaper, setNewspaper] = useState('')

  const result = (() => {
    try { return JSON.parse(sessionStorage.getItem('accusationResult') || 'null') } catch { return null }
  })()

  const scenario = (() => {
    try { return JSON.parse(sessionStorage.getItem('scenario') || 'null') } catch { return null }
  })()

  useEffect(() => {
    socket.on('newspaper-ready', ({ article }) => setNewspaper(article))
    return () => socket.off('newspaper-ready')
  }, [])

  // Dramatic reveal sequence
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 2000)
    const t2 = setTimeout(() => setPhase(2), 4500)
    const t3 = setTimeout(() => setPhase(3), 7000)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])

  function restart() {
    sessionStorage.clear()
    navigate('/')
  }

  if (!result || !scenario) {
    return (
      <div className="min-h-screen bg-oracle-bg flex items-center justify-center font-arabic">
        <button onClick={restart} className="text-oracle-accent">ارجع للبداية</button>
      </div>
    )
  }

  const { killerIndex, correct, killerDetails, suspects, redHerrings } = result
  const killer = suspects?.[killerIndex] || scenario.suspects?.[killerIndex]
  const avatarColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA']

  return (
    <div className="min-h-screen bg-oracle-bg font-arabic pb-12">
      {/* Phase 0: Suspense */}
      {phase === 0 && (
        <div className="min-h-screen flex flex-col items-center justify-center">
          <div className="text-oracle-muted text-lg animate-pulse">أوراكل يكشف الحقيقة...</div>
        </div>
      )}

      {/* Phase 1+: Reveal */}
      {phase >= 1 && (
        <div className="flex flex-col items-center px-4 pt-12 space-y-8">
          {/* Verdict banner */}
          <div className={`w-full max-w-md text-center py-6 rounded-3xl border-2 transition-all ${
            correct ? 'border-oracle-accent bg-oracle-accent/10' : 'border-oracle-danger bg-oracle-danger/10'
          }`}>
            <div className="text-4xl mb-2">{correct ? '🎯' : '❌'}</div>
            <div className={`text-2xl font-bold ${correct ? 'text-oracle-accent' : 'text-oracle-danger'}`}>
              {correct ? 'أصبتم!' : 'أخطأتم!'}
            </div>
            <div className="text-oracle-muted text-sm mt-1">
              {correct ? 'حددتم القاتل الحقيقي' : 'أشارت أصابعكم للشخص الخطأ'}
            </div>
          </div>

          {/* Killer card */}
          {killer && (
            <div className="w-full max-w-md bg-oracle-surface border border-oracle-danger/40 rounded-3xl p-6 text-center space-y-3">
              <div className="text-oracle-muted text-sm">القاتل الحقيقي</div>
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center font-bold text-oracle-bg text-3xl mx-auto"
                style={{ background: avatarColors[killerIndex % avatarColors.length] }}
              >
                {killer.name.charAt(0)}
              </div>
              <div className="text-oracle-text text-2xl font-bold">{killer.name}</div>
              <div className="text-oracle-muted text-sm">{killer.relation}</div>
            </div>
          )}

          {/* Phase 2+: Full details */}
          {phase >= 2 && killerDetails && (
            <div className="w-full max-w-md space-y-4">
              <div className="bg-oracle-card rounded-2xl p-5 space-y-4 border border-white/5">
                <div className="text-oracle-text font-bold text-base mb-2">كيف حدثت الجريمة</div>
                <div className="space-y-3">
                  <div>
                    <div className="text-oracle-muted text-xs mb-1">الدافع</div>
                    <div className="text-oracle-text text-sm">{killerDetails.motive}</div>
                  </div>
                  <div>
                    <div className="text-oracle-muted text-xs mb-1">الطريقة</div>
                    <div className="text-oracle-text text-sm">{killerDetails.method}</div>
                  </div>
                  <div>
                    <div className="text-oracle-muted text-xs mb-1">توقيت الجريمة</div>
                    <div className="text-oracle-text text-sm">{killerDetails.timeOfCrime}</div>
                  </div>
                </div>
              </div>

              {/* Red herrings */}
              {redHerrings?.length > 0 && (
                <div className="bg-oracle-card rounded-2xl p-5 border border-white/5">
                  <div className="text-oracle-warn font-bold text-sm mb-3">🎭 خيوط الإيهام</div>
                  <div className="space-y-2">
                    {redHerrings.map((r, i) => (
                      <div key={i} className="text-oracle-muted text-sm flex gap-2">
                        <span className="text-oracle-warn flex-shrink-0">•</span>
                        <span>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suspect truths */}
              <div className="bg-oracle-card rounded-2xl p-5 border border-white/5">
                <div className="text-oracle-text font-bold text-sm mb-3">الحقيقة الكاملة</div>
                <div className="space-y-3">
                  {(suspects || scenario.suspects).map((s, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-oracle-bg text-xs flex-shrink-0 mt-0.5"
                        style={{ background: avatarColors[i % avatarColors.length] }}
                      >
                        {s.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-oracle-text text-sm font-medium flex items-center gap-2">
                          {s.name}
                          {i === killerIndex && <span className="text-oracle-danger text-xs">القاتل</span>}
                        </div>
                        <div className="text-oracle-muted text-xs mt-0.5">{s.truth}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Phase 3+: Newspaper */}
          {phase >= 3 && newspaper && (
            <div className="w-full max-w-md bg-oracle-surface border border-white/10 rounded-2xl p-6">
              <div className="text-center mb-4">
                <div className="text-oracle-warn text-xs tracking-widest mb-1">📰 جريدة المساء</div>
                <div className="border-t border-b border-oracle-warn/30 py-1">
                  <div className="text-oracle-warn text-xs">الطبعة الخاصة</div>
                </div>
              </div>
              <div className="text-oracle-text text-sm leading-relaxed whitespace-pre-wrap">
                {newspaper}
              </div>
            </div>
          )}

          {/* Action buttons */}
          {phase >= 2 && (
            <div className="w-full max-w-md flex gap-3">
              <button
                onClick={restart}
                className="flex-1 py-4 rounded-xl font-bold text-oracle-bg transition-all active:scale-95"
                style={{ background: '#00F57A' }}
              >
                العب مرة ثانية
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
