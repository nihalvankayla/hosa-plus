import assert from 'node:assert/strict'
import test from 'node:test'
import { addDays, applyAnswer, mergeLogs } from '../src/lib/studyEngine.js'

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
