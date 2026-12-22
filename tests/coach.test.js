import assert from 'node:assert/strict'
import test from 'node:test'
import { TRAINERS, trainersFor } from '../src/data/trainers.js'
import { SQT1_EVENTS } from '../src/data/events.js'
import { estimateScore, latestScores, nextSteps, placementOf, projectProgress } from '../src/lib/coach.js'
import { addDays, applyAnswer, buildQueue, getStats, logAnswer, planToday } from '../src/lib/studyEngine.js'
import { linkDoneOn, linkPath } from '../src/lib/studyPlan.js'

const event = { id: 'pharmacology', name: 'Pharmacology', minutes: 60, plan: [['A', 60], ['B', 40]] }
const cards = Array.from({ length: 160 }, (_, i) => ({ id: `c${i}`, topic: i % 5 < 3 ? 'A' : 'B', term: `t${i}`, definition: `d${i}`, kind: 'term' }))
const START = '2026-12-28'

// Studies like a real student: due cards first, then new ones, right with a steady chance.
function study(days, { every = 1, skill = 0.85, checks = {} } = {}) {
  let log = { days: {}, tests: [], runs: [], checks }
  const progress = {}
  let roll = 7
  const random = () => { roll = (roll * 16807) % 2147483647; return roll / 2147483647 }
  let today = START
  for (let i = 0; i < days; i += 1) {
    today = addDays(START, i)
    if (i % every) continue
    const seen = new Set()
    buildQueue(planToday(cards, progress, log, today), progress).filter((step) => step.type !== 'learn' && !seen.has(step.card.id) && seen.add(step.card.id)).forEach(({ card }) => {
      const right = random() < skill
      const [y, m, d] = today.split('-').map(Number)
      const isNew = !progress[card.id]
      progress[card.id] = applyAnswer(progress[card.id], right ? 'correct' : 'wrong', { userId: 'u', eventId: 'e', cardId: card.id, now: new Date(y, m - 1, d, 16) })
      log = logAnswer(log, { correct: right, isNew }, today)
    })
  }
  return { event, cards, progress, days: log.days, today, stats: getStats(cards, progress, log, today), log }
}

test('no estimate until there is something to go on', () => {
  assert.equal(estimateScore(study(0)), null)
  assert.equal(estimateScore({ ...study(5), event: { ...event, kind: 'project' } }), null)
  assert.equal(estimateScore({ ...study(5), event: { ...event, id: 'medical-reading' } }), null)
})
test('the placement test sets the starting score, and right guesses count less', () => {
  const at = (points) => estimateScore(study(0, { checks: { placement: { at: '2026-12-28T10:00:00Z', done: [`A|${points * 0.6}|12`, `B|${points * 0.4}|8`] } } }))
  const [low, high] = [at(6), at(16)]
  assert.ok(low.now >= 25 && low.now <= 35, String(low.now))
  assert.ok(high.now >= 74 && high.now <= 82, String(high.now))
  assert.equal(low.margin, 15)
  assert.equal(placementOf({}).taken, false)
})
test('steady study raises the estimate, and the forecast sits above it', () => {
  const [week, month, end] = [8, 30, 62].map((days) => estimateScore(study(days)))
  assert.ok(week.now < month.now && month.now < end.now, `${week.now} ${month.now} ${end.now}`)
  assert.ok(end.now >= 80 && end.now <= 97, String(end.now))
  assert.ok(week.later > week.now + 10, `${week.now} -> ${week.later}`)
  assert.ok(end.margin < week.margin)
  ;[week, month, end].forEach((item) => assert.ok(item.best >= item.later))
})
test('studying now and then forecasts less than studying daily', () => {
  const daily = estimateScore(study(21))
  const rarely = estimateScore(study(21, { every: 7 }))
  assert.ok(rarely.later < daily.later - 8, `${rarely.later} vs ${daily.later}`)
  assert.ok(rarely.best > rarely.later + 5)
})
test('a student who misses a lot is not promised a high score', () => {
  const [solid, struggling] = [0.9, 0.6].map((skill) => estimateScore(study(21, { skill })))
  assert.ok(struggling.later <= solid.later - 8, `${struggling.later} vs ${solid.later}`)
})
test('a student who stops is told the truth', () => {
  const quit = study(10)
  const later = estimateScore({ ...quit, today: addDays(quit.today, 20) })
  assert.ok(later.later <= later.now, `${later.now} -> ${later.later}`)
  assert.ok(later.best > later.later + 15)
})
test('real test scores pull the estimate toward them', () => {
  const base = study(20)
  const with40 = { ...base, stats: { ...base.stats, tests: [{ at: `${base.today}T12:00:00Z`, score: 20, total: 50 }] } }
  assert.ok(estimateScore(with40).now < estimateScore(base).now)
})
test('latest judged score wins, whoever judged', () => {
  const [found] = latestScores([{ id: 'cpr' }], [{ done: true, sheet_id: 'cpr', total: 50, possible: 100, at: '2027-01-02T00:00:00Z' }], [{ skill: 'sheet:cpr', done: 80, total: 100, at: '2027-01-03T00:00:00Z' }])
  assert.equal(found.last.percent, 80)
  assert.equal(projectProgress([{ id: 'a', steps: [1, 2, 3, 4] }], { a: { done: [0, 1] } }), 50)
})
const context = (state, more = {}) => ({ event, plan: planToday(cards, state.progress, state.log, state.today), stats: state.stats, skills: [], today: state.today, scores: [], missions: [], trainers: [], ...more })
test('next steps start with the placement test, then the session', () => {
  assert.deepEqual(nextSteps(context(study(0))).slice(0, 2).map((step) => step.id), ['placement', 'session'])
  const later = study(12)
  assert.notEqual(nextSteps(context({ ...later, today: addDays(later.today, 1) }))[0].id, 'placement')
})
test('missions due soon come first, and finished ones disappear', () => {
  const mission = { id: 'm', title: 'CPR drill', link: 'lab:cpr', due: addDays(START, 1), done: false }
  assert.equal(nextSteps(context(study(0), { missions: [mission] }))[0].to, '/lab?t=cpr')
  assert.notEqual(nextSteps(context(study(0), { missions: [{ ...mission, done: true }] }))[0].id, 'mission:m')
})
test('projects lead with the project, and untested skills are found', () => {
  const steps = nextSteps(context(study(0), { event: { ...event, kind: 'project' }, skills: [{ id: 's', name: 'Choose a topic', weeks: 9, steps: ['a'] }], scores: [{ sheet: { id: 'talk', name: 'Presentation', kind: 'rubric' }, last: null }] }))
  assert.equal(steps[0].id, 'stage')
  assert.ok(steps.some((step) => step.id === 'judge') && !steps.some((step) => step.id === 'placement'))
})
test('every link opens a page, and work done there checks itself off', () => {
  assert.equal(linkPath('session'), '/study?start=session')
  assert.equal(linkPath('topic:Heart & Lungs'), '/study?start=topic%3AHeart%20%26%20Lungs')
  assert.equal(linkPath('judge'), '/judge')
  const stats = { runs: [{ skill: 'lab:cpr', at: '2027-01-05T18:00:00.000Z' }], checks: { daily: { at: '2027-01-06T18:00:00.000Z', done: [] } }, tests: [] }
  const on = (link, createdAt = '2027-01-01T00:00:00.000Z') => linkDoneOn({ link, createdAt }, { stats, days: {}, cards: [], progress: {} })
  assert.equal(on('lab:cpr'), '2027-01-05')
  assert.equal(on('lab:math'), null)
  assert.equal(on('lab:cpr', '2027-01-06T00:00:00.000Z'), null)
  assert.equal(on('daily'), '2027-01-06')
})
test('trainers point at real events', () => {
  const ids = new Set(SQT1_EVENTS.map((item) => item.id))
  TRAINERS.forEach(([, , , , events]) => events === 'all' || events.forEach((id) => assert.ok(ids.has(id), id)))
  assert.ok(trainersFor('biotechnology').length >= 3)
})
