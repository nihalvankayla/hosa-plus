import { supabaseKey, supabaseUrl } from '../src/lib/supabaseConfig.js'

const apiKey = process.env.OPENROUTER_API_KEY
// Free models can be slow. Give up before the server is cut off, so students see a clear message.
export const config = { maxDuration: 60 }
const AI_TIMEOUT_MS = 50000
const MAX_CHARS = 40000

// Tried in order until one answers. Picked for speed: other free models often took over 50 seconds.
// Free models come and go, so if the AI stops working, check openrouter.ai/models for new ones.
const FREE_MODELS = ['nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free']
const chosen = process.env.OPENROUTER_MODEL
const models = chosen && chosen !== 'openrouter/free' ? [chosen] : FREE_MODELS

// Asks Supabase whether the caller's login token is genuine and current.
// Returns 200 for a valid login, 401 for a bad one, 503 if it can't be checked.
async function checkLogin(req) {
  const authorization = req.headers.authorization || ''
  if (!/^Bearer \S+$/.test(authorization)) return 401

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseKey, Authorization: authorization },
      signal: AbortSignal.timeout(8000)
    })
    if (response.ok) return 200
    return response.status >= 500 || response.status === 429 ? 503 : 401
  } catch {
    return 503
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const loginStatus = await checkLogin(req)
  if (loginStatus !== 200) {
    return res.status(loginStatus).json({
      error: loginStatus === 401 ? 'Please log in to use the AI.' : 'Could not check your login. Please try again.'
    })
  }

  try {
    const { prompt, systemInstruction = '', history = [] } = req.body || {}

    if (!apiKey) {
      return res.status(500).json({ error: 'Missing OPENROUTER_API_KEY' })
    }

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt' })
    }

    const size = prompt.length + String(systemInstruction).length + JSON.stringify(history).length
    if (size > MAX_CHARS) {
      return res.status(413).json({ error: 'That is too much text for one question. Try something shorter.' })
    }

    const messages = []

    if (systemInstruction) {
      messages.push({ role: 'system', content: systemInstruction })
    }

    if (Array.isArray(history)) {
      for (const msg of history) {
        if (!msg?.content) continue
        messages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        })
      }
    }

    messages.push({ role: 'user', content: prompt })

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://hosa-plus.vercel.app',
        'X-OpenRouter-Title': 'HOSA Plus'
      },
      body: JSON.stringify({
        models,
        reasoning: { enabled: false }, // long hidden reasoning is what made answers so slow
        messages
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS)
    })

    const data = await response.json().catch((error) => {
      if (error.name === 'TimeoutError') throw error
      return {}
    })

    if (response.status === 429) {
      const isDailyLimit = /per-day/i.test(data?.error?.message || '')
      return res.status(429).json({
        error: isDailyLimit
          ? "HOSA+ has used all of today's free AI questions. Please try again tomorrow. Flashcards and quizzes still work!"
          : 'The AI is busy right now. Please wait a minute and try again.'
      })
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || data?.message || 'OpenRouter request failed'
      })
    }

    const text = data?.choices?.[0]?.message?.content
    return res.status(200).json({ text: text || '' })
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return res.status(504).json({ error: 'The AI took too long to answer. Please try again.' })
    }
    console.error('Error in OpenRouter API route:', error)
    return res.status(500).json({ error: error.message || 'OpenRouter request failed' })
  }
}
