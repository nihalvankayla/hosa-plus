import assert from 'node:assert/strict'
import test from 'node:test'
import { CASES } from '../src/data/diagnoses.js'
import { pointsFor, teamScores, whereAt } from '../src/lib/arena.js'
import { caseAt, diagnosisResults, isRight, pickCase, suggest } from '../src/lib/diagnosis.js'

const game = { starts_at: '2027-01-10T18:00:00Z', seconds: 20, rounds: 10, ended: false }
const at = (seconds) => new Date(game.starts_at).getTime() + seconds * 1000
test('rounds follow the shared clock', () => {
  assert.equal(whereAt({ ...game, starts_at: null }, at(0)).phase, 'lobby')
  assert.deepEqual(whereAt(game, at(-5)), { phase: 'countdown', left: 5 })
  assert.deepEqual(whereAt(game, at(4)), { phase: 'question', round: 1, left: 16 })
  assert.deepEqual(whereAt(game, at(21)), { phase: 'reveal', round: 1, left: 4 })
  assert.equal(whereAt(game, at(25)).round, 2)
  assert.equal(whereAt(game, at(249)).round, 10)
  assert.equal(whereAt(game, at(250)).phase, 'over')
  assert.equal(whereAt({ ...game, ended: true }, at(3)).phase, 'over')
})
test('points stay inside what the database accepts', () => {
  for (let left = -1; left <= 21; left += 1) for (let streak = 0; streak < 20; streak += 1) { const points = pointsFor(left, 20, streak); assert.ok(points >= 500 && points <= 1500 && Number.isInteger(points)) }
  assert.equal(pointsFor(20, 20, 1), 1000)
})
test('teams are ranked by average', () => {
  const teams = teamScores([['A', 1, 100], ['B', 1, 300], ['C', 2, 250]], 2)
  assert.deepEqual(teams.map((team) => [team.team, team.score]), [[2, 250], [1, 200]])
})
test('cases are complete and clues never say the answer', () => {
  CASES.forEach(([answer, others, clues, learn]) => {
    assert.equal(clues.length, 5, answer)
    assert.ok(learn.length > 20, answer)
    const names = [answer, ...others.split('|')].filter((name) => name.length > 4).map((name) => name.toLowerCase())
    clues.forEach((clue) => names.forEach((name) => assert.ok(!clue.toLowerCase().includes(name), `${answer}: ${clue}`)))
    assert.ok(suggest(answer).includes(answer), answer)
  })
})
test('guesses accept common names', () => {
  const mono = CASES.find(([answer]) => answer === 'Mononucleosis')
  const item = { answer: mono[0], others: mono[1].split('|') }
  assert.ok(isRight('MONO', item) && isRight('infectious  mononucleosis', item) && !isRight('Strep throat', item))
  assert.ok(isRight("Bell's palsy", { answer: 'Bell palsy', others: [] }))
  assert.equal(suggest('mono')[0], 'Mononucleosis')
  assert.deepEqual(suggest('m'), [])
})
test('new cases come first, then the hardest ones', () => {
  const done = Object.fromEntries(CASES.map(([answer]) => [answer, 4]))
  assert.equal(caseAt(pickCase({ ...done, Gout: 1 })).answer, 'Gout')
  delete done.Asthma
  assert.equal(caseAt(pickCase(done)).answer, 'Asthma')
  assert.deepEqual(diagnosisResults(['Gout:3', 'Type 1 diabetes:0']), { Gout: 3, 'Type 1 diabetes': 0 })
})
