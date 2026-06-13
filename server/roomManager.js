'use strict'

const rooms = new Map()

function generateCode() {
  let code
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString()
  } while (rooms.has(code))
  return code
}

function create(hostId, hostName) {
  const code = generateCode()
  rooms.set(code, {
    code,
    hostId,
    players: [{ id: hostId, name: hostName, role: null, clue: null, ready: false, score: 0 }],
    spectators: [],
    status: 'waiting',
    scenario: null,
    interrogationHistories: {},
    groupChatLog: [],
    revealedClues: [],
    votes: {},
    briefDone: new Set(),
    gameStartedAt: null,
    createdAt: Date.now()
  })
  return rooms.get(code)
}

function get(code) {
  return rooms.get(code) || null
}

function addPlayer(code, id, name) {
  const room = rooms.get(code)
  if (!room) return null
  if (room.players.length >= 4) return null
  if (room.players.find(p => p.id === id)) return room
  room.players.push({ id, name, role: null, clue: null, ready: false, score: 0 })
  return room
}

function addSpectator(code, id) {
  const room = rooms.get(code)
  if (!room) return null
  if (!room.spectators.includes(id)) room.spectators.push(id)
  return room
}

function findRoom(socketId) {
  for (const room of rooms.values()) {
    if (room.players.find(p => p.id === socketId)) return room
    if (room.spectators.includes(socketId)) return room
  }
  return null
}

function setPlayerReady(code, socketId) {
  const room = rooms.get(code)
  if (!room) return false
  const player = room.players.find(p => p.id === socketId)
  if (player) player.ready = true
  return true
}

function allReady(code) {
  const room = rooms.get(code)
  if (!room || room.players.length < 2) return false
  return room.players.every(p => p.ready)
}

function markBriefDone(code, socketId) {
  const room = rooms.get(code)
  if (!room) return false
  room.briefDone.add(socketId)
  return room.briefDone.size >= room.players.length
}

function removePlayer(code, socketId) {
  const room = rooms.get(code)
  if (!room) return
  room.players = room.players.filter(p => p.id !== socketId)
  room.spectators = room.spectators.filter(id => id !== socketId)
  if (room.players.length === 0) rooms.delete(code)
}

function deleteRoom(code) {
  rooms.delete(code)
}

module.exports = { create, get, addPlayer, addSpectator, findRoom, setPlayerReady, allReady, markBriefDone, removePlayer, deleteRoom }
