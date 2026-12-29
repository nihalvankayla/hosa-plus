// Run with: npm test. Checks that every event's cards, plans, and cases fit together.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { CASES, NOTE_PARTS } from '../src/data/cases.js'
import { SQT1_EVENTS } from '../src/data/events.js'

const file = (folder, id) => new URL(`../src/data/${folder}/${id}.js`, import.meta.url)
const unique = (list) => new Set(list).size === list.length

test('event ids are unique and saveable', () => {
  assert.ok(unique(SQT1_EVENTS.map((event) => event.id)))
  // The database only accepts ids in this shape.
  SQT1_EVENTS.forEach((event) => assert.match(event.id, /^[a-z0-9-]{3,60}$/))
})

for (const event of SQT1_EVENTS) {
  test(event.name, async () => {
    const { default: deck } = await import(file('decks', event.id))
    const cards = Object.values(deck).flat()
    assert.ok(cards.length >= 18, 'too few cards')
    assert.ok(unique(cards.map(([front]) => front)), 'two cards have the same front')
    cards.forEach(([front, back, wrong]) => {
      assert.ok(front && back, `empty card: ${front}`)
      if (Array.isArray(wrong)) assert.ok(wrong.length === 3 && unique([back, ...wrong]), `bad choices: ${front}`)
    })
    if (event.plan) {
      assert.equal(event.plan.reduce((sum, [, percent]) => sum + percent, 0), 100, 'test plan must add to 100%')
      event.plan.forEach(([topic]) => assert.ok(deck[topic], `no cards for "${topic}"`))
      // A full test is 50 questions. Every topic needs at least two tests' worth, so students don't just memorize.
      event.plan.forEach(([topic, percent]) => assert.ok(deck[topic].length >= Math.ceil(percent), `"${topic}" has ${deck[topic].length} cards for ${percent}% of the test`))
    }

    const hasSkills = existsSync(file('skills', event.id))
    if (event.round2) assert.ok(hasSkills && event.round2.tab, 'round two needs activities and a tab name')
    if (!hasSkills) return assert.notEqual(event.kind, 'project')
    const { default: skills, rubrics, drafts } = await import(file('skills', event.id))
    assert.ok(unique(skills.map((skill) => skill.id)))
    skills.forEach((skill) => assert.ok(skill.name && skill.steps.length, skill.id))
    if (event.kind !== 'project') return undefined
    assert.ok(event.rounds.length && rubrics.length && skills.some((skill) => skill.minutes))
    drafts.forEach((draft) => assert.ok(draft.minutes, draft.id))
    return undefined
  })
}

test('scenario cases', () => {
  assert.ok(unique(CASES.map((item) => item.id)))
  CASES.forEach((item) => {
    item.questions.forEach((question) => assert.ok(question.options.length === 4 && unique(question.options) && question.why, question.q))
    NOTE_PARTS.forEach(([part]) => assert.ok(item.note[part].length, `${item.id} ${part}`))
  })
})

test('the right answer is not easy to spot by its length', async () => {
  let total = 0
  let longest = 0
  const obvious = []
  for (const event of SQT1_EVENTS) {
    const { default: deck, kind } = await import(file('decks', event.id))
    if (kind === 'spelling') continue
    for (const [front, back, wrong] of Object.values(deck).flat()) {
      if (!Array.isArray(wrong)) continue
      const next = Math.max(...wrong.map((option) => option.length))
      total += 1
      if (back.length > next) longest += 1
      if (back.length > next * 1.3 && back.length - next >= 7) obvious.push(`${event.id}: ${front}`)
    }
  }
  assert.ok(obvious.length <= total * 0.02, `${obvious.length} right answers stand out:\n${obvious.slice(0, 20).join('\n')}`)
  assert.ok(longest / total < 0.45, `the longest choice is right ${Math.round((longest / total) * 100)}% of the time`)
})
