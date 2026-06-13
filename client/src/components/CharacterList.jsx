export default function CharacterList({ suspects, onSelect, selectedIndex, assessments, onAssess }) {
  const avatarColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA']

  return (
    <div className="space-y-3">
      <div className="text-oracle-muted text-xs px-1 mb-4">المشتبهون — اضغط لاستجواب</div>
      {suspects.map((s, i) => (
        <div
          key={i}
          onClick={() => onSelect(i)}
          className={`rounded-2xl p-4 cursor-pointer transition-all active:scale-95 border ${
            selectedIndex === i
              ? 'border-oracle-accent bg-oracle-accent/10'
              : 'border-white/5 bg-oracle-card hover:border-white/20'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            {/* Avatar */}
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-oracle-bg text-sm flex-shrink-0"
              style={{ background: avatarColors[i % avatarColors.length] }}
            >
              {s.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="text-oracle-text font-bold text-sm truncate">{s.name}</div>
              <div className="text-oracle-muted text-xs truncate">{s.relation}</div>
            </div>
          </div>

          {/* Assessment buttons */}
          <div className="flex gap-2" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => onAssess(i, 'suspect')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                assessments[i] === 'suspect'
                  ? 'bg-oracle-danger/80 text-white'
                  : 'bg-oracle-danger/10 text-oracle-danger hover:bg-oracle-danger/20'
              }`}
            >
              مشتبه ⚠️
            </button>
            <button
              onClick={() => onAssess(i, 'innocent')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                assessments[i] === 'innocent'
                  ? 'bg-oracle-accent/80 text-oracle-bg'
                  : 'bg-oracle-accent/10 text-oracle-accent hover:bg-oracle-accent/20'
              }`}
            >
              بريء ✓
            </button>
          </div>

          {selectedIndex === i && (
            <div className="mt-2 text-oracle-accent text-xs text-center">▼ جارٍ الاستجواب</div>
          )}
        </div>
      ))}
    </div>
  )
}
