import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import test from 'node:test'
import { chatToSave } from '../src/lib/aiHub.js'
import { supabaseUrl } from '../src/lib/supabaseConfig.js'

const { headers } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)))
const sent = Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value]))
test('the site refuses outside code and being framed, but can still reach its database', () => {
  const policy = sent['Content-Security-Policy']
  assert.ok(!/script-src[^;]*('unsafe-inline'|'unsafe-eval'|\*)/.test(policy))
  assert.match(policy, /frame-ancestors 'none'/)
  assert.ok(policy.includes(supabaseUrl))
  assert.match(sent['Permissions-Policy'], /camera=\(self\), microphone=\(self\)/)
})
process.env.OPENROUTER_API_KEY = 'test'
const { default: handler } = await import('../api/gemini.js')
const ask = async (body, { method = 'POST', authorization = 'Bearer x.y.z' } = {}) => {
  const calls = []
  const real = globalThis.fetch
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(options.body) })
    return Response.json(String(url).includes('use_ai_question') ? { allowed: true, remaining: 4 } : { choices: [{ message: { content: 'Hi' } }] })
  }
  const result = { calls }
  const res = { setHeader() {}, status(code) { result.status = code; return this }, json(data) { result.data = data; return this } }
  try { await handler({ method, headers: { authorization }, body }, res) } finally { globalThis.fetch = real }
  return result
}
test('the AI only takes plain, short text from people who are logged in', async () => {
  const fine = await ask({ prompt: 'What is a cell?', systemInstruction: 'Be kind', history: [{ role: 'user', content: 'Hi' }] })
  assert.equal(fine.status, 200)
  assert.ok(fine.calls.at(-1).body.max_tokens <= 4000)
  const blocked = [
    [{ prompt: 'x'.repeat(50000) }, 413], [{ prompt: 'x', systemInstruction: { big: 'x'.repeat(90000) } }, 400], [{ prompt: ['x'] }, 400], [{}, 400], [undefined, 400],
    [{ prompt: 'x', history: [{ role: 'user', content: [{ type: 'image_url' }] }] }, 400], [{ prompt: 'x', history: Array(200).fill({ role: 'user', content: 'a' }) }, 400], [{ prompt: 'x', history: 'x' }, 400],
  ]
  for (const [body, status] of blocked) {
    const result = await ask(body)
    assert.equal(result.status, status, JSON.stringify(body)?.slice(0, 80))
    assert.equal(result.calls.length, 0, 'nothing should reach the database or the AI')
  }
  assert.equal((await ask({ prompt: 'x' }, { authorization: '' })).status, 401)
  assert.equal((await ask({ prompt: 'x' }, { method: 'GET' })).status, 405)
})
test('a long AI chat keeps its newest messages and never outgrows the save limit', () => {
  const long = Array.from({ length: 80 }, (_, i) => ({ role: i % 2 ? 'model' : 'user', content: `${i} ${'x'.repeat(16000)}` }))
  const saved = chatToSave([...long, { role: 'model', content: 'oops', error: true }])
  assert.ok(JSON.stringify(saved).length < 200000)
  assert.equal(saved.at(-1), long.at(-1))
  assert.equal(chatToSave(long.map((m) => ({ ...m, content: 'short' }))).length, 60)
})
