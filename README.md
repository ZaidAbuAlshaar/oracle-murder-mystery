# Oracle (أوراكل) — AI Murder-Mystery Party Game

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socket.io&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![OpenRouter](https://img.shields.io/badge/AI-OpenRouter-000000)

> لعبة حفلات عربية فورية متعددة اللاعبين (٢–٤): الذكاء الاصطناعي يولّد جريمة فريدة، اللاعبون يستجوبون مشتبهين، ثم يصوّتون على القاتل.

## Overview

Oracle is a real-time multiplayer (2–4 player) Arabic party game. An AI generates a unique, Arab-setting murder case, and each player receives their own private clues before interrogating AI-roleplayed suspects — each with a fixed alibi, a hidden secret, and per-character lying rules. Players compare findings in a shared group chat, then everyone votes on who they believe is the killer, and the round closes with an AI-written newspaper epilogue revealing the truth.

The entire flow is server-authoritative: room state, scenario generation, suspect responses, and vote tallying all run on the backend, so clients stay thin and consistent.

## Key Features

- **Server-authoritative real-time rooms** with 4-digit join codes, host control, ready-up flow, and live player presence over Socket.IO.
- **AI scenario generator** that produces a fresh crime (victim, suspects, motives, per-player clues, and red herrings) as structured JSON, with built-in offline Arabic fallback scenarios when no API key or network is available.
- **AI suspect roleplay** where each suspect answers in-character in Arabic, constrained by per-character lie rules so they stay consistent, deflect under pressure, and only crack when confronted with hard evidence.
- **Timed "Oracle" narrator events** that inject hints when players stall, time-pressure prompts as the round runs long, and escalation messages when the real killer is being closed in on.
- **Six-screen RTL Arabic flow:** Landing → Waiting Room → Brief → Investigation → Accusation → Reveal.

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Server** | Node.js, Express, Socket.IO |
| **Client** | React 18, Vite, Tailwind CSS, React Router (RTL) |
| **AI** | OpenRouter (configurable model) |

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- An [OpenRouter](https://openrouter.ai/) API key (optional — the game falls back to built-in Arabic scenarios without one, though live suspect interrogation requires a real key)

### 1. Server

```bash
cd server
cp .env.example .env        # then set OPENROUTER_API_KEY
npm install
npm run dev                 # http://localhost:3001
```

Environment variables (`server/.env`):

| Variable | Description | Default |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | OpenRouter API key for AI generation and roleplay | — |
| `PORT` | Server port | `3001` |
| `BASE_URL` | Public client URL used to build invite links | `http://localhost:5173` |
| `AI_MODEL` | OpenRouter model id | `google/gemini-2.0-flash-exp:free` |

### 2. Client

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/socket.io` traffic to the backend on port `3001`, so run both processes side by side.

## Testing

The client builds clean:

```bash
cd client
npm run build
```

## Project Structure

```
oracle-murder-mystery/
├── server/                 # Node.js + Express + Socket.IO backend
│   ├── index.js            # HTTP + Socket.IO entry; room/game event handlers
│   ├── roomManager.js      # In-memory rooms, players, votes, game state
│   ├── scenarioEngine.js   # AI crime generator + offline Arabic fallbacks
│   ├── characterEngine.js  # AI suspect roleplay with per-character lie rules
│   ├── oracleEvents.js     # Timed narrator hints / pressure / escalation
│   ├── aiClient.js         # OpenRouter chat-completions client
│   └── .env.example        # Environment template
└── client/                 # React 18 + Vite + Tailwind frontend (RTL)
    ├── src/
    │   ├── App.jsx         # React Router: the six game screens
    │   ├── socket.js       # Socket.IO client connection
    │   ├── pages/          # Landing, WaitingRoom, Brief, Investigation,
    │   │                   #   Accusation, Reveal
    │   └── components/     # CharacterList, ChatWindow, GroupChat,
    │                       #   OracleEvent, QRCode
    └── vite.config.js      # Dev server + Socket.IO proxy
```

## Status

The full game loop is implemented end-to-end (Landing → Waiting Room → Brief → Investigation → Accusation → Reveal) with live AI scenario generation, suspect interrogation, group chat, voting, and the newspaper reveal. Room state is held in memory, which suits a party/demo setting; persistence and horizontal scaling would be the natural next steps for a production deployment.
