import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { CASE_GOALS, CASES } from '../src/data/cases.js'
import { SQT1_EVENTS } from '../src/data/events.js'
import { OBJECTIVES } from '../src/data/interviewQuestions.js'
import { LETTER_TOPICS } from '../src/data/letterTopics.js'
import { PROJECTS } from '../src/data/projects.js'
import { CASE_EVENTS, JUDGED_EVENTS, mainTool, toolsFor } from '../src/data/tools.js'
import { checkLetter, interviewState, openingFacts, pillarsShown, projectState, savingsOf, sidesState, speechSeconds } from '../src/lib/project.js'

const measure = (text) => text.length * 8
const event = (id) => SQT1_EVENTS.find((item) => item.id === id)
const paths = (id, officer) => toolsFor(event(id), officer).map((tool) => tool.path)

test('students only see tools that fit their event', () => {
  assert.deepEqual(['/patients', '/scenarios', '/lab', '/judge', '/speech', '/project', '/mock'].filter((path) => paths('medical-reading').includes(path)), [])
  assert.ok(paths('medical-reading').includes('/books') && !paths('nutrition').includes('/books'))
  assert.deepEqual(SQT1_EVENTS.filter((item) => paths(item.id).includes('/patients')).map((item) => item.id).sort(), ['cpr-first-aid', 'emergency-medical-technician'])
  assert.ok(paths('sports-medicine').includes('/scenarios') && !paths('sports-medicine').includes('/patients'))
  assert.ok(paths('medical-reading', { is_lead: true }).includes('/officers') && !paths('medical-reading').includes('/officers'))
  SQT1_EVENTS.forEach((item) => {
    const mine = paths(item.id)
    assert.equal(mine.includes('/project'), item.kind === 'project', item.id)
    assert.equal(mine.includes('/testing'), item.kind !== 'project', item.id)
    assert.ok(mine.length <= 15, `${item.id} has ${mine.length} menu items`)
    assert.ok(mainTool(item).name && mainTool(item).path.startsWith('/'))
    toolsFor(item).forEach((tool) => assert.ok(typeof tool.name === 'string' && typeof tool.text === 'string'))
  })
})
test('events with a score sheet are the ones that get Judge Mode', () => {
  SQT1_EVENTS.forEach((item) => {
    const hasSheet = existsSync(new URL(`../src/data/sheets/${item.id}.js`, import.meta.url)) || (item.round2?.tab === 'Skills')
    assert.equal(JUDGED_EVENTS.includes(item.id), hasSheet, item.id)
  })
})
test('every case belongs to real events, and each group has a goal', () => {
  const used = new Set(CASES.flatMap((item) => item.events))
  assert.deepEqual([...used].sort(), [...CASE_EVENTS].sort())
  used.forEach((id) => assert.ok(event(id) && CASE_GOALS[id], id))
  Object.keys(CASE_GOALS).forEach((id) => assert.ok(CASES.filter((item) => item.events.includes(id)).length >= 3, id))
})
test('savings math', () => {
  assert.deepEqual(savingsOf({ people: '1,200', reach: '25%', now: '$80', later: '30' }), { helped: 300, now: 80, later: 30, each: 50, year: 15000, ready: true })
  assert.equal(savingsOf({ people: '', reach: '', now: '', later: '' }).ready, false)
  assert.equal(savingsOf({ people: 10, reach: 100, now: 5, later: 0 }).year, 50)
})
test('storyboards know if the words fit and which pillars show', () => {
  assert.equal(speechSeconds('one two three four five six seven eight nine ten eleven twelve'), 5)
  assert.deepEqual(pillarsShown([{ pillars: ['Sleep'] }, { pillars: ['Sleep', 'Exercise'] }, {}]), ['Sleep', 'Exercise'])
})
test('interviews: two people, one doctor, all six objectives', () => {
  assert.equal(OBJECTIVES.length, 6)
  const note = 'She said the wait is six weeks long'
  const student = { name: 'Emily Cho', role: 'Medical student', date: '2027-01-12', notes: { 'why-0': note, 'demand-1': 'short' } }
  const state = interviewState({ people: [student], peers: { date: '', place: '' } })
  assert.deepEqual(state.covered, ['why'])
  assert.ok(state.problems[0].includes('one more') && state.problems.some((text) => text.includes('family medicine physician')))
  const good = { people: [student, { name: 'Dr. Wells', role: 'Family physician', date: '2027-01-10', notes: Object.fromEntries(OBJECTIVES.map(([id]) => [`${id}-0`, note])) }], peers: { date: '2027-02-01', place: 'our HOSA meeting' } }
  assert.deepEqual([interviewState(good).covered.length, interviewState(good).problems], [6, []])
  assert.match(openingFacts(good).join(' '), /Emily Cho, medical student, on January 12\..*our HOSA meeting on February 1\./)
})
test('both sides', () => {
  const state = sidesState({ stance: 'for', points: [{ side: 'for', claim: 'a', evidence: 'b', source: 'c' }, { side: 'for', claim: 'a' }, { side: 'against', claim: 'x', answer: 'y' }] })
  assert.deepEqual([state.strong, state.answered], [1, 1])
})
test('letter topics name a person and address, and a complete letter passes every check', () => {
  assert.ok(LETTER_TOPICS.length >= 12)
  LETTER_TOPICS.forEach(({ q, a }) => {
    const [, name, address] = q.match(/Write to: (.+?), (.+?)\.?$/m)
    const long = 'This paragraph is long enough to count as one real point because it gives a reason and then evidence for the reader to weigh.'
    const letter = `Maya Lopez\n12 Oak St, Springfield, TX 75001\nmaya@example.com\n\n${name}\n${address}\n\nSubject: Please act\n\nDear ${name},\n\nI support this bill, and I am writing today because the people it affects cannot wait any longer for someone in office to act.\n\n${long}\n\n${long}\n\n${long}\n\nLast year my little brother needed this help, and our whole family saw what happens when it is not there for a child.\n\nPlease vote with us. I look forward to your response.\n\nMaya Lopez, Secondary Division, Chapter 12345, Main High School, Texas HOSA`
    assert.deepEqual(checkLetter(letter, q).filter(([, ok]) => !ok), [], name)
    assert.ok(a.length > 40)
  })
  const bare = checkLetter('Hello, I think this is bad.', LETTER_TOPICS[0].q)
  assert.equal(bare.filter(([, ok]) => ok).length, 0)
})
test('each builder starts at zero with a clear next step, and reaches 100%', () => {
  const stats = { runs: [], checks: {} }
  Object.entries(PROJECTS).forEach(([id, project]) => {
    const start = projectState({ event: event(id), project, space: { log: [], sections: {} }, stats, measure })
    assert.ok(start.percent <= 5, `${id} starts at ${start.percent}`)
    assert.ok(start.next.title.length > 5 && start.next.why.length > 5 && start.next.id === project.tabs.find(([tab]) => tab !== 'charts')[0], id)
  })
  const shots = Array.from({ length: 6 }, (_, i) => ({ see: 'x', say: 'y', seconds: 5, pillars: ['Sleep', 'Nutrition', 'Exercise', 'Mental engagement', 'Emotional well-being'].slice(i % 5, (i % 5) + 1) }))
  const section = (value) => ({ body: JSON.stringify(value) })
  const psa = projectState({
    event: event('public-service-announcement'), project: PROJECTS['public-service-announcement'], measure,
    space: { log: [1, 2, 3, 4], sections: { spot: section({ shots }), talk: section({ cards: [{ seconds: 280 }] }) } },
    stats: { runs: Array(4).fill({ skill: 'rehearse' }), checks: { 'rules:public-service-announcement': { done: PROJECTS['public-service-announcement'].confirm.map((_, i) => i) } } },
  })
  assert.deepEqual([psa.percent, psa.next], [100, null])
  const long = projectState({ event: event('prepared-speaking'), project: PROJECTS['prepared-speaking'], measure, space: { log: [], sections: { talk: section({ cards: [{ seconds: 330 }] }) } }, stats })
  assert.equal(long.next.title, 'Cut 30 seconds from your talk')
})
