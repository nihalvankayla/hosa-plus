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

  return data.text
}

// Login, limit and outage messages from our server are written for students; hide anything else.
export function getAiErrorMessage(error) {
  return [401, 429, 503].includes(error?.status)
    ? error.message
    : "The AI couldn't answer that one. Please try again in a minute."
}
