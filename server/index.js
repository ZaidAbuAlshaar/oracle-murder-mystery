'use strict'
require('dotenv').config()

const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')
const path = require('path')

const roomManager = require('./roomManager')
const { generateScenario } = require('./scenarioEngine')
const { interrogate } = require('./characterEngine')
const { callAI } = require('./aiClient')
const oracleEvents = require('./oracleEvents')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
})

app.use(cors())
app.use(express.json())

// Serve client build in production
app.use(express.static(path.join(__dirname, '../client/dist')))
app.get(/^(?!\/socket\.io).*$/, (req, res) => {
  const indexPath = path.join(__dirname, '../client/dist/index.html')
  res.sendFile(indexPath, err => {
    if (err) res.status(404).send('Client not built yet. Run: cd client && npm run build')
  })
})

// ─── Socket.IO ───────────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[connect] ${socket.id}`)
  socket._lastInterrogation = 0

  // ── Create Room ──────────────────────────────────────────────────────────
  socket.on('create-room', ({ name }) => {
    const room = roomManager.create(socket.id, name || 'اللاعب 1')
    socket.join(room.code)
    const inviteLink = `${process.env.BASE_URL || 'http://localhost:5173'}?room=${room.code}`
    socket.emit('room-created', { code: room.code, inviteLink, players: room.players })
    console.log(`[room-created] ${room.code} by "${name}"`)
  })

  // ── Join Room ─────────────────────────────────────────────────────────────
  socket.on('join-room', ({ code, name }) => {
    const room = roomManager.get(code)
    if (!room) { socket.emit('error', { message: 'الغرفة غير موجودة' }); return }
    if (room.status !== 'waiting') { socket.emit('error', { message: 'اللعبة بدأت بالفعل' }); return }
    if (room.players.length >= 4) { socket.emit('error', { message: 'الغرفة ممتلئة' }); return }
    roomManager.addPlayer(code, socket.id, name || 'لاعب')
    socket.join(code)
    const updated = roomManager.get(code)
    io.to(code).emit('room-updated', { players: updated.players, code })
    console.log(`[join-room] "${name}" joined ${code}`)
  })

  // ── Join Spectator ────────────────────────────────────────────────────────
  socket.on('join-spectator', ({ code }) => {
    const room = roomManager.get(code)
    if (!room) { socket.emit('error', { message: 'الغرفة غير موجودة' }); return }
    roomManager.addSpectator(code, socket.id)
    socket.join(code)
    socket.emit('joined-as-spectator', { code })
  })

  // ── Player Ready ──────────────────────────────────────────────────────────
  socket.on('player-ready', ({ code }) => {
    const room = roomManager.get(code)
    if (!room) return
    roomManager.setPlayerReady(code, socket.id)
    const updated = roomManager.get(code)
    io.to(code).emit('room-updated', { players: updated.players, code })
    if (roomManager.allReady(code)) {
      io.to(code).emit('game-starting', { message: 'جميع اللاعبين جاهزون — جارٍ توليد السيناريو...' })
    }
  })

  // ── Start Game (host triggers after game-starting) ────────────────────────
  socket.on('start-game', async ({ code }) => {
    const room = roomManager.get(code)
    if (!room || room.hostId !== socket.id) return
    if (room.status !== 'waiting') return

    room.status = 'briefing'
    io.to(code).emit('generating-scenario', { message: 'أوراكل يبني الجريمة...' })

    try {
      const scenario = await generateScenario(room.players.length)
      room.scenario = scenario

      // Assign private clues round-robin
      room.players.forEach((player, i) => {
        player.clue = scenario.playerClues[i % scenario.playerClues.length]
      })

      const scenarioMeta = {
        title: scenario.title,
        setting: scenario.setting,
        victim: scenario.victim,
        suspects: scenario.suspects.map(s => ({ name: s.name, relation: s.relation }))
      }

      // Send private clue to each player
      room.players.forEach(player => {
        io.to(player.id).emit('briefing-start', {
          clue: player.clue,
          scenarioMeta
        })
      })

      console.log(`[start-game] Scenario ready for ${code}: "${scenario.title}"`)
    } catch (err) {
      console.error('[start-game] Error:', err)
      io.to(code).emit('error', { message: 'فشل توليد السيناريو، حاول مرة ثانية' })
      room.status = 'waiting'
    }
  })

  // ── Player done with Brief screen ─────────────────────────────────────────
  socket.on('player-brief-done', ({ code }) => {
    const room = roomManager.get(code)
    if (!room) return
    const allDone = roomManager.markBriefDone(code, socket.id)
    if (allDone) {
      room.status = 'investigating'
      room.gameStartedAt = Date.now()
      io.to(code).emit('game-started', { scenario: room.scenario })
      oracleEvents.startMonitoring(io, code, roomManager)
      console.log(`[game-started] ${code}`)
    }
  })

  // ── Interrogate Character ─────────────────────────────────────────────────
  socket.on('interrogate-character', async ({ code, characterIndex, question }) => {
    const room = roomManager.get(code)
    if (!room || room.status !== 'investigating') return
    if (!room.scenario) return

    // Rate limit: 1 question per 3 seconds per player
    const now = Date.now()
    if (now - socket._lastInterrogation < 3000) {
      socket.emit('interrogation-error', { message: 'انتظر ثانية قبل السؤال التالي' })
      return
    }
    socket._lastInterrogation = now

    const charIdx = parseInt(characterIndex)
    if (charIdx < 0 || charIdx >= room.scenario.suspects.length) return

    // Get or init history for this player + character
    if (!room.interrogationHistories[charIdx]) room.interrogationHistories[charIdx] = {}
    if (!room.interrogationHistories[charIdx][socket.id]) room.interrogationHistories[charIdx][socket.id] = []

    const history = room.interrogationHistories[charIdx][socket.id]

    // Save player question
    history.push({ role: 'user', content: question })

    const character = room.scenario.suspects[charIdx]
    socket.emit('interrogation-thinking', { characterName: character.name })

    try {
      const response = await interrogate({
        characterIndex: charIdx,
        scenario: room.scenario,
        history: history.slice(-20), // keep last 20 turns
        revealed: room.revealedClues,
        groupChatLog: room.groupChatLog.slice(-10).map(m => `${m.sender}: ${m.message}`),
        question
      })

      // Save character response
      history.push({ role: 'assistant', content: response })

      socket.emit('interrogation-response', {
        characterName: character.name,
        characterIndex: charIdx,
        response,
        question
      })
    } catch (err) {
      console.error('[interrogate] Error:', err)
      history.pop() // remove unsaved question
      socket.emit('interrogation-response', {
        characterName: character.name,
        characterIndex: charIdx,
        response: 'معلش، مش قادر أحكي هلق.',
        question
      })
    }
  })

  // ── Group Chat ────────────────────────────────────────────────────────────
  socket.on('group-chat', ({ code, message }) => {
    const room = roomManager.get(code)
    if (!room) return
    const player = room.players.find(p => p.id === socket.id)
    const sender = player ? player.name : 'مجهول'
    const entry = { sender, message, timestamp: Date.now() }
    room.groupChatLog.push(entry)
    if (room.groupChatLog.length > 50) room.groupChatLog.shift()
    io.to(code).emit('group-chat-update', entry)
  })

  // ── Reveal Clue (share to group) ─────────────────────────────────────────
  socket.on('reveal-clue', ({ code, clue }) => {
    const room = roomManager.get(code)
    if (!room) return
    if (!room.revealedClues.includes(clue)) room.revealedClues.push(clue)
    const player = room.players.find(p => p.id === socket.id)
    io.to(code).emit('clue-revealed', { clue, sharedBy: player?.name || 'لاعب' })
  })

  // ── Submit Accusation ─────────────────────────────────────────────────────
  socket.on('submit-accusation', ({ code, suspectIndex }) => {
    const room = roomManager.get(code)
    if (!room) return
    room.votes[socket.id] = parseInt(suspectIndex)
    const totalVotes = Object.keys(room.votes).length
    io.to(code).emit('votes-updated', { totalVotes, totalPlayers: room.players.length })

    if (totalVotes >= room.players.length) {
      room.status = 'revealing'
      oracleEvents.stopMonitoring(code)

      // Tally votes
      const tally = {}
      for (const v of Object.values(room.votes)) {
        tally[v] = (tally[v] || 0) + 1
      }
      const mostVoted = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0]
      const killerIndex = room.scenario.killer.suspectIndex
      const correct = parseInt(mostVoted) === killerIndex

      io.to(code).emit('all-accused', {
        votes: room.votes,
        tally,
        mostVotedIndex: parseInt(mostVoted),
        killerIndex,
        correct,
        killer: room.scenario.suspects[killerIndex],
        killerDetails: room.scenario.killer,
        suspects: room.scenario.suspects,
        redHerrings: room.scenario.redHerrings
      })

      // Generate newspaper article async
      generateNewspaper(room.scenario, correct).then(article => {
        if (article) io.to(code).emit('newspaper-ready', { article })
      })

      console.log(`[accusation] Room ${code}: mostVoted=${mostVoted} killer=${killerIndex} correct=${correct}`)
    }
  })

  // ── Disconnect ────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[disconnect] ${socket.id}`)
    const room = roomManager.findRoom(socket.id)
    if (!room) return
    const player = room.players.find(p => p.id === socket.id)
    const name = player ? player.name : 'لاعب'
    roomManager.removePlayer(room.code, socket.id)
    const updatedRoom = roomManager.get(room.code)
    io.to(room.code).emit('player-disconnected', {
      name,
      players: updatedRoom?.players || []
    })
    if (!updatedRoom) oracleEvents.stopMonitoring(room.code)
  })
})

// ─── Newspaper Generation ─────────────────────────────────────────────────────

async function generateNewspaper(scenario, correct) {
  try {
    const result = await callAI({
      system: 'أنت صحفي عربي محترف يكتب بأسلوب صحفي رسمي.',
      messages: [{
        role: 'user',
        content: `اكتب تقريراً صحفياً قصيراً (150 كلمة بالضبط) بالعربي عن هذه القضية:
الجريمة: ${scenario.title}
المكان: ${scenario.setting}
الضحية: ${scenario.victim.name}، ${scenario.victim.occupation}
القاتل: ${scenario.suspects[scenario.killer.suspectIndex].name}
الدافع: ${scenario.killer.motive}
الطريقة: ${scenario.killer.method}
نتيجة التحقيق: ${correct ? 'المحققون وصلوا للحقيقة وكشفوا القاتل' : 'المحققون أشاروا للشخص الخطأ لكن الحقيقة انكشفت لاحقاً'}

اكتب بصيغة خبر صحفي حقيقي بعنوان وفقرتين.`
      }],
      maxTokens: 400
    })
    return result
  } catch {
    return null
  }
}

// ─── Start ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001
server.listen(PORT, () => {
  console.log(`Oracle server running on http://localhost:${PORT}`)
})
