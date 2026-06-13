# Oracle (أوراكل) — AI Murder-Mystery Party Game

A real-time multiplayer (2–4 player) Arabic party game. An AI generates a unique
Arab-setting crime scenario; each player gets private clues, interrogates
AI-roleplayed suspects (each with an alibi, a secret, and lying rules), shares
clues in a group chat, then everyone votes on the killer. An "Oracle" narrator
injects timed hints, and the game ends with an AI-written newspaper epilogue.

لعبة حفلات عربية متعددة اللاعبين (٢–٤) في الوقت الحقيقي: الذكاء الاصطناعي يولّد
قضية جريمة فريدة، كل لاعب يحصل على أدلة خاصة ويستجوب مشتبهين يلعب الذكاء الاصطناعي
أدوارهم، ثم يصوّت الجميع على القاتل.

## Stack
- **Server:** Node.js + Express + Socket.IO (rooms, scenario engine, suspect roleplay, timed events)
- **Client:** React 18 + Vite + Tailwind + React Router (6 screens, RTL Arabic UI)
- **AI:** OpenRouter (`google/gemini-2.0-flash-exp:free`)

## Run locally
```bash
# 1. Server
cd server
cp .env.example .env        # then set OPENROUTER_API_KEY
npm install
npm run dev                 # http://localhost:3001

# 2. Client (separate terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Without an API key the game falls back to two built-in Arabic scenarios, but
live suspect interrogation needs a real `OPENROUTER_API_KEY`.

## Status
Full game loop implemented end-to-end (Landing → Waiting Room → Brief →
Investigation → Accusation → Reveal). In-memory room state.
