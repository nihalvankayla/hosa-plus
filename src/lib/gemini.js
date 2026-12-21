import { supabase } from './supabaseClient.js'

/**
 * Sends a message to the server-side Gemini proxy.
 * @param {string} prompt - The user prompt/message.
 * @param {string} systemInstruction - Instruction defining model behavior.
 * @param {Array<{role: string, content: string}>} history - Previous messages.
 */
export async function askGemini(prompt, systemInstruction = '', history = []) {
  const { data: auth } = await supabase.auth.getSession()
  const token = auth.session?.access_token
  if (!token) throw new Error('Please log in to use the AI.')

  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ prompt, systemInstruction, history })
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error || 'Gemini request failed')
    error.status = response.status
    throw error
  }

  if (!data.text?.trim()) throw Object.assign(new Error('The AI sent back an empty answer. Please try again.'), { status: 502 })
  return data.text
}

// Messages from our server and our own checks are written for students; hide anything else.
export function getAiErrorMessage(error) {
  return error?.readable || [401, 413, 429, 502, 503, 504].includes(error?.status)
    ? error.message
    : "The AI couldn't answer that one. Please try again in a minute."
}
