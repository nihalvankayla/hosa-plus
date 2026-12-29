import { supabaseKey, supabaseUrl } from '../src/lib/supabaseConfig.js'

const apiKey = process.env.OPENROUTER_API_KEY
// Free models can be slow. Give up before the server is cut off, so students see a clear message.
export const config = { maxDuration: 60 }
const AI_TIMEOUT_MS = 50000
const MAX_CHARS = 40000
const MAX_HISTORY = 20
const MAX_ANSWER_TOKENS = 4000

// Tried in order until one answers. Picked for speed: other free models often took over 50 seconds.
// Free models come and go, so if the AI stops working, check openrouter.ai/models for new ones.
const FREE_MODELS = ['nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free']
const chosen = process.env.OPENROUTER_MODEL
const models = chosen && chosen !== 'openrouter/free' ? [chosen] : FREE_MODELS

// Counts this question against the student's daily limit. The database checks the login
// itself, so a missing, fake, or expired login gets no question.
// Returns { status, error } to stop, or { remaining } to go ahead.
async function claimQuestion(authorization) {
  if (!/^Bearer \S+$/.test(authorization || '')) return { status: 401, error: 'Please log in to use the AI.' }
  try {
    const response = await callDatabase('use_ai_question', authorization)
    if (response.status === 401 || response.status === 403) return { status: 401, error: 'Please log in to use the AI.' }
    if (!response.ok) return { status: 503, error: 'Could not check your login. Please try again.' }
    const result = await response.json()
    if (result.allowed) return { remaining: result.remaining }
    return {
      status: 429,
      error: result.reason === 'student'
        ? `You've used your ${result.limit} AI questions for today. You get more tomorrow. Flashcards and practice tests have no limit!`
        : OUT_FOR_TODAY
    }
  } catch {
    return { status: 503, error: 'Could not check your login. Please try again.' }
  }
}

const OUT_FOR_TODAY = "HOSA+ has used all of today's free AI questions. Please try again tomorrow. Flashcards and practice tests still work!"

function callDatabase(name, authorization) {
  return fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: supabaseKey, Authorization: authorization, 'Content-Type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(8000)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const authorization = req.headers.authorization
  let claimed = false
  // Students shouldn't lose a question when the AI fails.
  const fail = async (status, error) => {
    if (claimed) await callDatabase('refund_ai_question', authorization).catch(() => {})
    return res.status(status).json({ error })
  }

  try {
    const { prompt, systemInstruction = '', history = [] } = req.body || {}

    if (!apiKey) {
      return res.status(500).json({ error: 'Missing OPENROUTER_API_KEY' })
    }

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt' })
    }

    // Only plain text gets through, so the size check below can't be dodged.
    const isText = (value) => typeof value === 'string'
    if (!isText(systemInstruction) || !Array.isArray(history) || history.length > MAX_HISTORY || history.some((msg) => msg?.content && !isText(msg.content))) {
      return res.status(400).json({ error: 'That question could not be read. Refresh the page and try again.' })
    }

    const size = prompt.length + systemInstruction.length + JSON.stringify(history).length
    if (size > MAX_CHARS) {
      return res.status(413).json({ error: 'That is too much text for one question. Try something shorter.' })
    }

    const claim = await claimQuestion(authorization)
    if (claim.error) return res.status(claim.status).json({ error: claim.error })
    claimed = true

    const messages = []

    if (systemInstruction) {
      messages.push({ role: 'system', content: systemInstruction })
    }

    for (const msg of history) {
      if (!msg?.content) continue
      messages.push({ role: msg.role === 'user' ? 'user' : 'assistant', content: msg.content })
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
        max_tokens: MAX_ANSWER_TOKENS,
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
      return fail(429, isDailyLimit ? OUT_FOR_TODAY : 'The AI is busy right now. Please wait a minute and try again.')
    }

    if (!response.ok) {
      console.error('OpenRouter error:', response.status, data?.error?.message)
      return fail(502, 'The AI is having trouble right now. Please try again in a minute.')
    }

    const text = data?.choices?.[0]?.message?.content
    if (!text?.trim()) return fail(502, 'The AI sent back an empty answer. Please try again.')
    return res.status(200).json({ text, remaining: claim.remaining })
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return fail(504, 'The AI took too long to answer. Please try again.')
    }
    console.error('Error in OpenRouter API route:', error)
    return fail(500, 'The AI is having trouble right now. Please try again in a minute.')
  }
}
