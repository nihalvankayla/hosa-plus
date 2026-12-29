import assert from 'node:assert/strict'
import test from 'node:test'
import { createPushDetector, rateOf, summarize, zoneOf } from '../src/lib/labs/cpr.js'
import { drawOrder, makeAngle, makeCasualty, makeDraw, makeSpatter, TUBES } from '../src/lib/labs/drills.js'
import { distance, LADDER, makeGel, makeTransfer, rightPipette, windowDigits } from '../src/lib/labs/gel.js'
import { checkAnswer, makeProblem, MATH_TYPES } from '../src/lib/labs/math.js'
import { makeMathTest } from '../src/lib/labs/mathTest.js'
import { seeded } from '../src/lib/labs/random.js'
import { canHear, checkPressure, makePressure, makePulse, readingName } from '../src/lib/labs/vitals.js'
import { makeBuild, makeDecode, meaningOf, partKind, TERMS } from '../src/lib/labs/words.js'

test('math problems are always clean and check their own answers', () => {
  const rand = seeded(7)
  for (const type of MATH_TYPES) for (const level of [1, 2, 3]) for (let i = 0; i < 400; i += 1) {
    const problem = makeProblem(type, level, rand)
    assert.ok(Number.isFinite(problem.answer) && problem.answer > 0, problem.q)
    assert.ok(!/NaN|undefined|Infinity|\d{7,}\.\d|\.\d{5,}/.test(problem.q + problem.steps.join()), problem.q + problem.steps)
    assert.ok(checkAnswer(problem, `${problem.answer.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${problem.unit}`), problem.q)
    assert.equal(checkAnswer(problem, String(problem.answer + 1)), false)
    const digits = String(problem.answer).split('.')[1]?.length || 0
    assert.ok(digits <= Math.max(problem.places, 0), `${problem.q} -> ${problem.answer} needs ${digits} places`)
  }
  assert.equal(checkAnswer({ answer: 0.5 }, '.5'), true)
  assert.equal(checkAnswer({ answer: 5 }, 'abc'), null)
})
test('gels run the right way', () => {
  assert.ok(LADDER.every((size, i) => i === 0 || distance(size) > distance(LADDER[i - 1])))
  const rand = seeded(3)
  for (let i = 0; i < 500; i += 1) {
    const gel = makeGel(rand)
    assert.ok(gel.options.includes(gel.answer) && new Set(gel.options).size === gel.options.length, gel.kind)
    assert.ok(gel.lanes.flat().every((size) => distance(size) > 0 && distance(size) < 100))
    if (gel.kind === 'cuts') assert.equal(gel.lanes[0].length, gel.answer)
  }
})
test('pipettes', () => {
  assert.deepEqual([rightPipette(5), rightPipette(20), rightPipette(150), rightPipette(500)], ['P20', 'P20', 'P200', 'P1000'])
  assert.deepEqual([windowDigits('P20', 7.5), windowDigits('P200', 45), windowDigits('P1000', 500)], ['075', '045', '050'])
  const rand = seeded(5)
  for (let i = 0; i < 300; i += 1) { const job = makeTransfer(rand); assert.equal(job.tool, rightPipette(job.volume)) }
})
test('compression rate from steady pushes', () => {
  const times = Array.from({ length: 40 }, (_, i) => 1000 + i * 545) // 110 a minute
  assert.equal(rateOf(times, times.at(-1)), 110)
  assert.equal(zoneOf(110), 'good')
  assert.equal(zoneOf(90), 'slow')
  assert.equal(rateOf([1, 2], 3), null)
  const done = summarize(times, 1000, times.at(-1))
  assert.ok(done.inZone > 95 && done.average === 110 && done.longestPause < 1)
  assert.ok(summarize([...times, times.at(-1) + 9000], 1000, times.at(-1) + 9000).longestPause >= 9)
  // A phone moving like real compressions: gravity plus a 110-a-minute swing, 60 readings a second.
  const detect = createPushDetector()
  let pushes = 0
  for (let ms = 0; ms < 30000; ms += 16) if (detect(9.8 + 7 * Math.sin((ms / 60000) * 110 * 2 * Math.PI), ms)) pushes += 1
  assert.ok(Math.abs(pushes - 55) <= 2, `counted ${pushes}`)
  const still = createPushDetector()
  let noise = 0
  for (let ms = 0; ms < 10000; ms += 16) if (still(9.8 + 0.3 * Math.sin(ms), ms)) noise += 1
  assert.equal(noise, 0)
})
test('blood pressure and pulse', () => {
  const rand = seeded(9)
  for (let i = 0; i < 300; i += 1) {
    const patient = makePressure(rand)
    assert.ok(patient.systolic - patient.diastolic >= 20 && patient.systolic <= 176 && patient.systolic % 2 === 0)
    assert.ok(canHear(patient, patient.systolic) && !canHear(patient, patient.systolic + 2) && !canHear(patient, patient.diastolic - 2))
    assert.deepEqual(checkPressure(patient, patient.systolic + 4, patient.diastolic - 6), { systolic: true, diastolic: false })
    const beat = makePulse(rand)
    assert.ok(beat.count > 0)
  }
  assert.deepEqual([readingName(118, 76), readingName(126, 78), readingName(134, 70), readingName(150, 95), readingName(190, 100), readingName(86, 50)], ['Normal', 'Elevated', 'High, stage 1', 'High, stage 2', 'Dangerously high. Report it now.', 'Low'])
})
test('word parts all exist and options are fair', () => {
  TERMS.forEach(([term, parts, meaning]) => { assert.ok(meaning); parts.forEach((part) => assert.ok(partKind(part) && meaningOf(part), `${term}: ${part}`)) })
  assert.equal(new Set(TERMS.map(([term]) => term)).size, TERMS.length)
  const rand = seeded(11)
  for (let i = 0; i < 400; i += 1) {
    const build = makeBuild(rand)
    assert.equal(new Set(build.tiles).size, 8)
    assert.ok(build.parts.every((part) => build.tiles.includes(part)))
    const decode = makeDecode(rand)
    assert.ok(decode.options.length === 4 && new Set(decode.options).size === 4 && decode.options.includes(decode.meaning))
  }
})
test('quick drills', () => {
  const rand = seeded(13)
  assert.equal(drawOrder([...TUBES].reverse()).map((tube) => tube.id).join(), 'culture,blue,red,gold,green,lavender,gray')
  for (let i = 0; i < 300; i += 1) {
    assert.equal(drawOrder(makeDraw(rand)).length >= 4, true)
    const person = makeCasualty(rand)
    const expected = person.walks ? 'green' : person.breathing === 0 ? 'black' : /Was not breathing/.test(person.note) || person.breathing > 30 || person.refill > 2 || !person.follows ? 'red' : 'yellow'
    assert.equal(person.tag, expected)
    const angle = makeAngle(rand)
    assert.ok(angle.degrees > 0 && angle.degrees <= angle.max)
    const drop = makeSpatter(rand)
    assert.ok(drop.width <= drop.length && drop.answer > 0 && drop.answer < 90)
  }
})
test('all-new math tests keep the real mix and never repeat a choice', () => {
  const rand = seeded(21)
  for (let i = 0; i < 40; i += 1) {
    const cards = makeMathTest(50, rand)
    assert.equal(cards.length, 50)
    assert.equal(new Set(cards.map((card) => card.term)).size, 50)
    const count = (topic) => cards.filter((card) => card.topic === topic).length
    assert.ok(count('Dosages & IV') >= 18 && count('Measurement & Conversion') >= 15 && count('Dilutions & Concentrations') >= 15)
    cards.forEach((card) => {
      const options = [card.definition, ...card.wrong]
      assert.ok(options.length === 4 && new Set(options).size === 4, `${card.term} ${options}`)
      assert.ok(options.every((option) => /^[\d,.]+/.test(option) && !/^0 |^0$|NaN|-/.test(option)), `${card.term} ${options}`)
      assert.ok(card.why)
    })
  }
})
test('forensic cases and letter topics are complete', async () => {
  const { FORENSIC_CASES } = await import('../src/data/forensicCases.js')
  const { LETTER_TOPICS } = await import('../src/data/letterTopics.js')
  assert.equal(new Set(FORENSIC_CASES.map((item) => item.id)).size, FORENSIC_CASES.length)
  FORENSIC_CASES.forEach((item) => {
    assert.ok(item.suspects.length === 3 && item.evidence.length >= 6 && item.facts.time.length >= 3 && item.facts.cause.length >= 3, item.id)
    item.evidence.forEach((clue) => assert.ok(clue.name && clue.detail && clue.why && (clue.points === null || item.suspects[clue.points]), `${item.id}: ${clue.name}`))
    // The clues have to lead to the answer.
    const count = item.suspects.map((_, i) => item.evidence.filter((clue) => clue.points === i).length)
    if (item.culprit !== null) assert.equal(count.indexOf(Math.max(...count)), item.culprit, item.id)
  })
  assert.ok(LETTER_TOPICS.length >= 20)
  LETTER_TOPICS.forEach((topic) => assert.match(topic.q, /\n\nWrite to: [^,]+, .+\.$/, topic.q.slice(0, 40)))
})
