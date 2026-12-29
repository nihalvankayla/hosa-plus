// The case desks and the tooth chart: every case must be answerable, and every number must be right.
import assert from 'node:assert/strict'
import test from 'node:test'
import { checkNumber } from '../src/lib/labs/desk.js'
import { makeDietSet, makeLabelMath, MEALS, SHORTAGES } from '../src/lib/labs/diet.js'
import { CARE as RESPONSES, makeGap, makeGapSet, ROOTS, TERMS } from '../src/lib/labs/gaps.js'
import { CARE, makeGrowthSet, makeOrder, STAGES } from '../src/lib/labs/growth.js'
import { LEADERS, makeManagerSet, makeMetric, METRICS, PEOPLE, SYSTEM } from '../src/lib/labs/manager.js'
import { CHOICES, CLOCKS, DEFENSES, makeClock, makeMindSet, SIGNS } from '../src/lib/labs/mind.js'
import { seeded } from '../src/lib/labs/random.js'
import { makeDirtyData, makeRecordSet, makeScreening, STANDARDS, SYSTEMS } from '../src/lib/labs/records.js'
import { CLAIMS, ETHICS, LAWS, makeRulingSet, PRIVACY } from '../src/lib/labs/rulings.js'
import { babyTooth, makeTooth, TEETH, tooth } from '../src/lib/labs/teeth.js'

const unique = (list) => new Set(list).size === list.length
function checkItem(item) {
  const text = item.scene || item.q
  assert.ok(item.tag && item.q && !/undefined|NaN|Infinity/.test(JSON.stringify(item)), text)
  if (item.kind === 'choice') assert.ok(unique(item.options) && item.options.includes(item.answer) && item.options.length >= 2 && item.why, text)
  if (item.kind === 'number') { assert.ok(Number.isFinite(item.answer) && item.answer > 0 && item.steps.length, text); assert.equal(checkNumber(item, `${item.answer.toLocaleString('en-US')} ${item.unit}`.replace(/1,000$/, '')), true, text) }
  if (item.kind === 'order') assert.ok(item.items.length === 5 && item.shown.length === 5 && item.items.every((row) => item.shown.includes(row)))
  if (item.kind === 'spot') assert.ok(item.bad.length >= 1 && unique(item.bad.map(String)) && item.rows.length === 6)
}
test('every desk deals ten good cases', () => {
  for (const make of [makeDietSet, makeGrowthSet, makeMindSet, makeRulingSet, makeRecordSet, makeManagerSet, makeGapSet]) {
    const rand = seeded(11)
    for (let i = 0; i < 150; i += 1) { const set = make(rand); assert.equal(set.length, 10, make.name); set.forEach(checkItem) }
  }
})
test('written cases have one clear answer and no repeats', () => {
  const banks = [MEALS, STAGES, CARE, DEFENSES, SIGNS, CHOICES, CLAIMS, LAWS, ETHICS, STANDARDS, SYSTEMS, LEADERS, PEOPLE, SYSTEM, ROOTS, TERMS, RESPONSES]
  banks.forEach((bank) => {
    assert.ok(unique(bank.map(([scene]) => scene)))
    bank.forEach(([scene, answer, wrong, why]) => assert.ok(wrong.length === 3 && unique([answer, ...wrong]) && why, scene))
  })
  assert.ok(unique(PRIVACY.map(([scene]) => scene)) && unique(SHORTAGES.map(([, name]) => name)))
})
test('numbers on the desks add up', () => {
  const rand = seeded(5)
  for (let i = 0; i < 400; i += 1) {
    const label = makeLabelMath(rand, 'calories')
    assert.equal(label.answer, label.label.fat * 9 + label.label.carbs * 4 + label.label.protein * 4)
    const screen = makeScreening(rand)
    assert.ok(screen.answer <= 100)
    const ratio = makeGap(rand, 'ratio')
    assert.ok(ratio.answer >= 1.8 && ratio.answer <= 3.3, String(ratio.answer))
    METRICS.forEach((make) => checkItem(makeMetric(rand, make)))
    CLOCKS.forEach((clock) => checkItem(makeClock(rand, clock)))
    const dirty = makeDirtyData(rand)
    // A planted mistake should never look like a normal value.
    dirty.bad.forEach(([row, col]) => { const cell = dirty.rows[row][col]; if (col === 3) assert.ok(cell === '' || Number(cell) > 1000); if (col === 4) assert.ok(Number(cell) > 90) })
    makeOrder(rand).items.forEach((row) => assert.ok(row.text))
  }
})
test('tooth numbers match the charts dentists use', () => {
  const names = { 1: 'maxillary right third molar', 3: 'maxillary right first molar', 6: 'maxillary right canine', 8: 'maxillary right central incisor', 9: 'maxillary left central incisor', 14: 'maxillary left first molar', 16: 'maxillary left third molar', 17: 'mandibular left third molar', 19: 'mandibular left first molar', 24: 'mandibular left central incisor', 25: 'mandibular right central incisor', 27: 'mandibular right canine', 30: 'mandibular right first molar', 32: 'mandibular right third molar' }
  Object.entries(names).forEach(([number, name]) => assert.equal(tooth(Number(number)).name, name))
  assert.deepEqual([3, 8, 9, 14, 19, 30, 32].map((number) => tooth(number).fdi), ['16', '11', '21', '26', '36', '46', '48'])
  assert.deepEqual([0, 4, 5, 9, 10, 14, 15, 19].map((i) => babyTooth(i).name), ['primary maxillary right second molar', 'primary maxillary right central incisor', 'primary maxillary left central incisor', 'primary maxillary left second molar', 'primary mandibular left second molar', 'primary mandibular left central incisor', 'primary mandibular right central incisor', 'primary mandibular right second molar'])
  assert.equal(TEETH.length, 32)
  const rand = seeded(9)
  for (let i = 0; i < 2000; i += 1) {
    const item = makeTooth(rand)
    if (item.lit) assert.ok(TEETH.includes(item.target), 'the lit tooth must be one on the chart')
    if (item.kind === 'choice') assert.ok(unique(item.options) && item.options.length === 4 && item.options.includes(item.answer), item.q)
    const touch = item.q.match(/surface of tooth (\d+) touches tooth (\d+)/)
    if (touch) { const [a, b] = [tooth(Number(touch[1])), tooth(Number(touch[2]))]; assert.ok(a.quadrant === b.quadrant && Math.abs(a.place - b.place) === 1); assert.equal(item.answer, a.place < b.place ? 'Distal' : 'Mesial') }
  }
})
