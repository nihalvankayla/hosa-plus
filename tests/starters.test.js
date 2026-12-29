import assert from 'node:assert/strict'
import test from 'node:test'
import { PROJECTS } from '../src/data/projects.js'
import { GUIDES, LETTER_EXAMPLES, LETTER_PLAN, PLANS } from '../src/data/starters.js'
import { projectState, STORY_LIMITS } from '../src/lib/project.js'
import { checkCaption } from '../src/lib/safeMessaging.js'

test('every talk and storyboard has a starting plan that fits its time limit', () => {
  for (const [id, project] of Object.entries(PROJECTS)) for (const [tab] of project.tabs) {
    const limit = tab === 'talk' ? project.talk * 60 : STORY_LIMITS[tab]
    if (!limit) continue
    const beats = PLANS[id]?.[tab]
    assert.ok(beats?.length >= 5, `${id} needs a plan for ${tab}`)
    const total = beats.reduce((sum, [, seconds]) => sum + seconds, 0)
    assert.ok(total <= limit && total >= limit * 0.85, `${id} ${tab}: ${total} of ${limit}`)
    assert.equal(new Set(beats.map(([title]) => title)).size, beats.length)
    assert.ok(beats.every(([title, , tip]) => title.length <= 80 && tip))
  }
})
test('every written section shows what strong looks like', () => {
  for (const [id, project] of Object.entries(PROJECTS)) for (const [key, name, , extra = {}] of project.sections || []) {
    if (['title', 'refs', 'outside'].includes(extra.kind) || ['references', 'thanks', 'photo'].includes(key)) continue
    const [questions, weak, strong, why] = GUIDES[id]?.[key] || []
    assert.ok(questions?.length >= 3 && weak && strong && why, `${id}: ${name}`)
  }
  assert.equal(LETTER_PLAN.reduce((sum, [minutes]) => sum + minutes, 0), 60)
  assert.ok(LETTER_EXAMPLES.length >= 4)
})
test('using a plan does not count as finished work', () => {
  const event = { id: 'prepared-speaking' }
  const cards = PLANS['prepared-speaking'].talk.map(([title, seconds]) => ({ id: title, beat: title, title, notes: '', seconds }))
  const share = (list) => projectState({ event, project: PROJECTS['prepared-speaking'], space: { sections: { talk: { body: JSON.stringify({ cards: list }) } }, log: [] }, stats: { runs: [], checks: {} } }).tabs[0].share
  assert.equal(share(cards), 0)
  assert.ok(share(cards.map((card) => ({ ...card, notes: 'key words' }))) >= 0.6)
})
test('caption checker', () => {
  const problems = (text) => checkCaption(text).filter((item) => !item.ok).map((item) => item.text).join(' | ')
  assert.match(problems('He committed suicide last year.'), /died by suicide/)
  assert.match(problems('Just be happy! Good vibes only.'), /choice/)
  assert.match(problems('1 in 5 teens feel this way. Talk to a trusted adult. You are not alone.'), /number comes from/)
  assert.match(problems('My sister is so OCD about her desk, reach out for support'), /slang/)
  assert.equal(problems('Bad day? You’re not alone. Take a walk, text a friend, and talk with a trusted adult. Call or text 988 any time.'), '')
  assert.equal(problems('According to the CDC, 2 in 5 students felt sad for weeks. Small steps help. Reach out to your school counselor.'), '')
  assert.deepEqual(checkCaption(''), [])
})
