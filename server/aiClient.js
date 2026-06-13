'use strict'

const BASE_URL = 'https://openrouter.ai/api/v1'

async function callAI({ system, messages, maxTokens = 500 }) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  try {
    const { default: fetch } = await import('node-fetch')
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://oracle-game.app',
        'X-Title': 'Oracle Game'
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'google/gemini-2.0-flash-exp:free',
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          ...messages
        ]
      }),
      signal: controller.signal
    })

    const data = await res.json()
    return data.choices?.[0]?.message?.content || ''
  } catch (err) {
    if (err.name === 'AbortError') console.error('[AI] Request timed out')
    else console.error('[AI] Error:', err.message)
    return ''
  } finally {
    clearTimeout(timeout)
  }
}

module.exports = { callAI }
