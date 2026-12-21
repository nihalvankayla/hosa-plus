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
    }

    const hasSkills = existsSync(file('skills', event.id))
    if (event.round2) assert.ok(hasSkills && event.round2.tab, 'round two needs activities and a tab name')
    if (!hasSkills) return assert.notEqual(event.kind, 'project')
    const { default: skills, rubrics, drafts } = await import(file('skills', event.id))
    assert.ok(unique(skills.map((skill) => skill.id)))
    skills.forEach((skill) => assert.ok(skill.name && skill.steps.length, skill.id))
    if (event.kind !== 'project') return undefined
    assert.ok(event.rounds.length && rubrics.length && drafts.length)
    assert.ok(skills.some((skill) => skill.weeks) && skills.some((skill) => skill.minutes), 'needs a project plan and a rehearsal')
    drafts.forEach((draft) => assert.ok(draft.words || draft.minutes, draft.id))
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
