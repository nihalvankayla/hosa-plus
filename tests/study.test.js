import assert from 'node:assert/strict'
import test from 'node:test'
import { COMPETITION } from '../src/lib/competition.js'
import { addDays, applyAnswer, makeTest, mergeLogs } from '../src/lib/studyEngine.js'
import { buildWeeks } from '../src/lib/studyPlan.js'

test('dates cross months and years', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2027-03-01', -1), '2027-02-28')
})

test('a right answer waits longer than a wrong one', () => {
  const ids = { userId: 'u', eventId: 'e', cardId: 'c' }
  const on = (day) => ({ ...ids, now: new Date(2027, 0, day, 12) })
  const first = applyAnswer(undefined, 'correct', on(5))
  const right = applyAnswer(first, 'correct', on(6))
  const wrong = applyAnswer(first, 'wrong', on(6))
  assert.equal(first.next_review_date, '2027-01-06')
  assert.ok(right.next_review_date > wrong.next_review_date)
  assert.equal(wrong.times_seen, 2)
  assert.equal(wrong.next_review_date, '2027-01-07')
})

test('merging two devices keeps the newest draft and every checklist', () => {
  const phone = { drafts: { a: { at: '2027-01-02', text: 'new' } }, checks: { x: { at: '2027-01-01', done: [1] } } }
  const laptop = { drafts: { a: { at: '2027-01-01', text: 'old' } }, checks: { y: { at: '2027-01-01', done: [2] } } }
  for (const merged of [mergeLogs(phone, laptop), mergeLogs(laptop, phone)]) {
    assert.equal(merged.drafts.a.text, 'new')
    assert.deepEqual(Object.keys(merged.checks).sort(), ['x', 'y'])
  }
})

test('practice tests start with unseen questions and keep the topic mix', () => {
  const cards = ['A', 'B'].flatMap((topic) => Array.from({ length: 40 }, (_, i) => ({ id: `${topic}${i}`, topic })))
  const event = { minutes: 60, plan: [['A', 60], ['B', 40]] }
  const progress = Object.fromEntries(cards.filter((card) => Number(card.id.slice(1)) < 20).map((card, i) => [card.id, { updated_at: `2026-12-${String((i % 28) + 1).padStart(2, '0')}` }]))
  const { questions, seconds } = makeTest(cards, event, 20, true, progress)
  assert.equal(seconds, 1440)
  assert.equal(questions.filter((card) => card.topic === 'A').length, 12)
  assert.ok(questions.every((card) => !progress[card.id]), 'all unseen while there are enough')
  assert.equal(new Set(makeTest(cards, event, 80, false, progress).questions).size, 80)
  assert.ok(makeTest(cards, { minutes: 60 }, 30, false, progress).questions.every((card) => !progress[card.id]))
})

test('the plan moves from learning to testing as competition gets close', () => {
  const stats = { topics: [{ name: 'A', mastery: 10 }], runs: [], checks: {} }
  const project = { name: 'Builder', tabs: [['log', 'Log'], ['build', 'Pages'], ['talk', 'Talk'], ['check', 'Check']] }
  const first = (daysLeft, kind) => buildWeeks(addDays(COMPETITION.start, -daysLeft), stats, [], kind)[0]
  assert.deepEqual([66, 35, 28, 14, 7, 1].map((days) => first(days).phase), ['Learn', 'Learn', 'Strengthen', 'Strengthen', 'Final review', 'Final review'])
  assert.deepEqual([66, 28, 5].map((days) => first(days, project).phase), ['Build', 'Rehearse', 'Final review'])
  assert.ok(first(20).tasks.some((task) => task.link === 'fulltest'))
  assert.ok(first(50).tasks.some((task) => task.link === 'test'))
  const phases = buildWeeks(addDays(COMPETITION.start, -66), stats, []).map((week) => week.phase)
  assert.deepEqual([...new Set(phases)], ['Learn', 'Strengthen', 'Final review'])
  assert.equal(phases.filter((phase) => phase === 'Final review').length, 1)
  assert.deepEqual(buildWeeks(COMPETITION.start, stats, []), [])
})
