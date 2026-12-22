import assert from 'node:assert/strict'
import test from 'node:test'
import { adviceFor, analyzeSpeech, findFillers, firstLetters, skippedLines, toBars } from '../src/lib/speech.js'

// Fake speech: `on` seconds of talking that rises and falls, `off` seconds of room noise.
const talk = (seconds, level = 0.2) => Array.from({ length: seconds * 10 }, (_, i) => level * (0.6 + 0.4 * Math.abs(Math.sin(i / 3))))
const hush = (seconds) => Array.from({ length: seconds * 10 }, () => 0.005)

test('finds long pauses and where they are', () => {
  const report = analyzeSpeech([...hush(1), ...talk(20), ...hush(4), ...talk(20)], { words: 100, limitSeconds: 60 })
  assert.ok(report.heard)
  assert.equal(report.pauses.length, 1)
  assert.ok(Math.abs(report.pauses[0].at - 21) < 0.5 && Math.abs(report.pauses[0].seconds - 4) < 0.5)
  assert.ok(adviceFor(report, { limitSeconds: 60 }).some((tip) => /gap/.test(tip.text) && tip.at))
})
test('notices silence, a drop in volume, and going over time', () => {
  assert.equal(analyzeSpeech(hush(30)).heard, false)
  assert.ok(analyzeSpeech([...hush(3), ...talk(20), ...talk(8, 0.07), ...talk(20)]).quiet.length >= 1)
  const long = analyzeSpeech(talk(70), { limitSeconds: 60 })
  assert.ok(adviceFor(long, { limitSeconds: 60 })[0].text.includes('over'))
})
test('pace uses the words spoken', () => {
  assert.equal(analyzeSpeech(talk(60), { words: 140 }).pace, 140)
  assert.equal(analyzeSpeech(talk(60)).pace, null)
})
test('transcript helpers', () => {
  assert.deepEqual(findFillers('So like, it was like, you know, basically fine')[0], ['like', 2])
  assert.deepEqual(skippedLines('Nurses deserve better staffing today. Hospitals should publish safety numbers.', 'nurses deserve better staffing today'), ['Hospitals should publish safety numbers.'])
  assert.equal(firstLetters('Redefine the standard.'), 'R______ t__ s______.')
})
test('bars never overflow', () => {
  const levels = talk(5)
  const bars = toBars(levels, analyzeSpeech(levels), 40)
  assert.equal(bars.length, 40)
  assert.ok(bars.every((bar) => bar.height > 0 && bar.height <= 1))
})
