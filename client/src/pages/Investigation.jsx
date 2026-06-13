import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import socket from '../socket.js'
import CharacterList from '../components/CharacterList.jsx'
import ChatWindow from '../components/ChatWindow.jsx'
import GroupChat from '../components/GroupChat.jsx'
import OracleEvent from '../components/OracleEvent.jsx'

const GAME_DURATION = 15 * 60 // 15 minutes in seconds

export default function Investigation() {
  const navigate = useNavigate()
  const code = sessionStorage.getItem('roomCode') || ''

  const scenario = (() => {
    try { return JSON.parse(sessionStorage.getItem('scenario') || 'null') } catch { return null }
  })()

  const [selectedChar, setSelectedChar] = useState(null)
  const [assessments, setAssessments] = useState({})
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [activeTab, setActiveTab] = useState('characters') // mobile tabs
  const [votesUpdated, setVotesUpdated] = useState(null)

  useEffect(() => {
    // Timer
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(interval); navigate('/accusation'); return 0 }
        return prev - 1
      })
    }, 1000)

    socket.on('all-accused', (data) => {
      sessionStorage.setItem('accusationResult', JSON.stringify(data))
      navigate('/reveal')
    })

    socket.on('votes-updated', setVotesUpdated)

    return () => {
      clearInterval(interval)
      socket.off('all-accused')
      socket.off('votes-updated')
    }
  }, [navigate])

  function handleAssess(index, value) {
    setAssessments(prev => ({ ...prev, [index]: prev[index] === value ? null : value }))
  }

  function goAccuse() {
    navigate('/accusation')
  }

  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const timerColor = timeLeft < 120 ? 'text-oracle-danger animate-pulse' : timeLeft < 300 ? 'text-oracle-warn' : 'text-oracle-accent'

  if (!scenario) {
    return (
      <div className="min-h-screen bg-oracle-bg flex items-center justify-center font-arabic text-oracle-muted">
        لم يتم تحميل السيناريو. <a href="/" className="text-oracle-accent mr-2">ارجع للبداية</a>
      </div>
    )
  }

  const suspects = scenario.suspects || []
  const selectedCharacter = selectedChar !== null ? suspects[selectedChar] : null

  // ── Desktop: 3-column layout ─────────────────────────────────────────────
  return (
    <div className="h-screen bg-oracle-bg flex flex-col font-arabic overflow-hidden">
      <OracleEvent />

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
        <div className="text-oracle-muted text-xs truncate max-w-[40%]">
          🔍 {scenario.title}
        </div>
        <div className={`font-mono font-bold text-lg ${timerColor}`}>
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>
        <button
          onClick={goAccuse}
          className="px-4 py-2 rounded-xl text-sm font-bold border border-oracle-danger text-oracle-danger hover:bg-oracle-danger/10 active:scale-95 transition-all"
        >
          اتهم الآن
        </button>
      </div>

      {/* Mobile tabs */}
      <div className="flex md:hidden border-b border-white/5 flex-shrink-0">
        {[
          { key: 'characters', label: 'المشتبهون' },
          { key: 'chat', label: 'الاستجواب' },
          { key: 'group', label: 'المجموعة' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 text-xs font-medium transition-colors ${
              activeTab === tab.key ? 'text-oracle-accent border-b-2 border-oracle-accent' : 'text-oracle-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        {/* Mobile: single tab view */}
        <div className="flex md:hidden h-full">
          {activeTab === 'characters' && (
            <div className="flex-1 overflow-y-auto p-4">
              <CharacterList
                suspects={suspects}
                onSelect={i => { setSelectedChar(i); setActiveTab('chat') }}
                selectedIndex={selectedChar}
                assessments={assessments}
                onAssess={handleAssess}
              />
            </div>
          )}
          {activeTab === 'chat' && (
            <div className="flex-1 p-4">
              <ChatWindow
                code={code}
                character={selectedCharacter}
                characterIndex={selectedChar}
              />
            </div>
          )}
          {activeTab === 'group' && (
            <div className="flex-1 p-4">
              <GroupChat code={code} timeLeft={timeLeft} />
            </div>
          )}
        </div>

        {/* Desktop: 3-column */}
        <div className="hidden md:grid md:grid-cols-[260px_1fr_280px] h-full gap-4 p-4">
          {/* Left: characters */}
          <div className="overflow-y-auto">
            <CharacterList
              suspects={suspects}
              onSelect={setSelectedChar}
              selectedIndex={selectedChar}
              assessments={assessments}
              onAssess={handleAssess}
            />
          </div>

          {/* Center: interrogation */}
          <ChatWindow
            code={code}
            character={selectedCharacter}
            characterIndex={selectedChar}
          />

          {/* Right: group chat */}
          <GroupChat code={code} timeLeft={timeLeft} />
        </div>
      </div>
    </div>
  )
}
