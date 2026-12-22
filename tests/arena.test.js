import assert from 'node:assert/strict'
import test from 'node:test'
import { CASES, FIRST_DAY } from '../src/data/dailyCases.js'
import { pointsFor, teamScores, whereAt } from '../src/lib/arena.js'
import { caseFor, dailyResults, dailyStreak, isRight, shareText, suggest } from '../src/lib/daily.js'
import { addDays, daysBetween } from '../src/lib/studyEngine.js'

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
test('there is a new case every day through March 3', () => {
  const days = daysBetween(FIRST_DAY, '2027-03-03') + 1
  assert.ok(CASES.length >= days, `${CASES.length} cases for ${days} days`)
  const answers = Array.from({ length: days }, (_, i) => caseFor(addDays(FIRST_DAY, i)).answer)
  assert.equal(new Set(answers).size, days)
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
test('streaks and sharing', () => {
  const results = dailyResults(['2027-01-06:3', '2027-01-08:0', '2027-01-09:5'])
  assert.equal(dailyStreak(results, '2027-01-10'), 2)
  assert.equal(dailyStreak(results, '2027-01-09'), 2)
  assert.equal(dailyStreak({}, '2027-01-09'), 0)
  assert.match(shareText({ number: 4 }, 3), /solved with 3 clues\n🟥🟥🟩⬜⬜$/u)
  assert.match(shareText({ number: 4 }, 0), /stumped me\n🟥{5}$/u)
})
