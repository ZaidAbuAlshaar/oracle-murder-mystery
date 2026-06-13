'use strict'

const intervals = new Map()

const HINTS = [
  'أوراكل: 🔍 ركّز على من كان يعرف تفاصيل المكتب الداخلية...',
  'أوراكل: ⏰ الوقت يمشي — هل تحققت من أليبي كل المشتبهين؟',
  'أوراكل: 💡 بعض الأسرار لا تُكشف إلا إذا سألت السؤال الصحيح...',
  'أوراكل: 🕯️ الكذب له علامات — انتبه لمن يحوّل الموضوع باستمرار',
  'أوراكل: 📋 قارن الأدلة التي عندكم معاً في المجموعة'
]

const PRESSURE = [
  'أوراكل: ⚠️ مصدر موثوق أبلغ عن شاهد جديد — سيصل للشرطة قريباً. عجّلوا!',
  'أوراكل: 🚨 المحقق الرسمي سيغلق الملف خلال دقائق — هل أنتم جاهزون للاتهام؟',
  'أوراكل: 📰 الصحافة حصلت على معلومات — إذا لم تتصرفوا الآن قد تضيع الأدلة'
]

const ESCALATION = [
  'أوراكل: 👁️ أحد المشتبهين لاحظ اهتمامكم... الضغط يزيد على الجميع',
  'أوراكل: 🔥 مصدر داخلي يقول إن أحد المشتبهين يحاول مغادرة البلاد الليلة!',
  'أوراكل: 💬 وصلت معلومة جديدة: شاهد رأى شخصاً يحرق أوراقاً قرب مسرح الجريمة'
]

function startMonitoring(io, code, roomManager) {
  if (intervals.has(code)) return

  let tickCount = 0
  let lastInterrogationCount = 0
  let stuckTicks = 0

  const id = setInterval(() => {
    tickCount++
    const room = roomManager.get(code)
    if (!room || room.status !== 'investigating') {
      stopMonitoring(code)
      return
    }

    // Count total interrogations across all characters and players
    let totalInterrogations = 0
    for (const charHistory of Object.values(room.interrogationHistories)) {
      for (const history of Object.values(charHistory)) {
        totalInterrogations += history.filter(m => m.role === 'user').length
      }
    }

    // Detect stuck (no new questions in last tick)
    if (totalInterrogations === lastInterrogationCount) {
      stuckTicks++
    } else {
      stuckTicks = 0
    }
    lastInterrogationCount = totalInterrogations

    // Check if killer's name is mentioned in group chat
    const killerIndex = room.scenario?.killer?.suspectIndex ?? -1
    const killerName = killerIndex >= 0 ? room.scenario.suspects[killerIndex]?.name : ''
    const chatText = room.groupChatLog.map(m => m.message).join(' ')
    const killerMentioned = killerName && chatText.includes(killerName.split(' ')[0])

    // Emit events based on state
    if (killerMentioned && tickCount % 4 === 0) {
      const msg = ESCALATION[Math.floor(Math.random() * ESCALATION.length)]
      io.to(code).emit('oracle-event', { type: 'witness-update', message: msg })
    } else if (stuckTicks >= 4) {
      // Stuck for 2 min (4 × 30s)
      const msg = HINTS[Math.floor(Math.random() * HINTS.length)]
      io.to(code).emit('oracle-event', { type: 'oracle-hint', message: msg })
      stuckTicks = 0
    } else if (tickCount === 20) {
      // 10 minutes elapsed
      const msg = PRESSURE[Math.floor(Math.random() * PRESSURE.length)]
      io.to(code).emit('oracle-event', { type: 'time-pressure', message: msg })
    }
  }, 30000)

  intervals.set(code, id)
  console.log(`[oracle] Monitoring started for room ${code}`)
}

function stopMonitoring(code) {
  const id = intervals.get(code)
  if (id) {
    clearInterval(id)
    intervals.delete(code)
    console.log(`[oracle] Monitoring stopped for room ${code}`)
  }
}

module.exports = { startMonitoring, stopMonitoring }
