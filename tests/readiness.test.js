import assert from 'node:assert/strict'
import test from 'node:test'
import { TRAINERS } from '../src/data/trainers.js'
import { SQT1_EVENTS } from '../src/data/events.js'
import { concern, groupReadiness, MISSION_KINDS, projectTarget, weeklyMissions } from '../src/lib/readiness.js'
import { linkPath } from '../src/lib/studyPlan.js'

const today = '2027-01-20'
const at = (day) => `${day}T18:00:00Z`
const row = (name, event_id, more = {}) => ({ id: name, name, event_id, estimate: null, forecast: null, project: null, mock: null, meetings: 0, updated_at: at(today), ...more })
test('says who needs a hand and why', () => {
  assert.equal(concern(row('A', 'x', { updated_at: null }), false, today), "Hasn't started")
  assert.equal(concern(row('A', 'x', { estimate: 80, updated_at: at('2027-01-05') }), false, today), 'Quiet for 15 days')
  assert.equal(concern(row('A', 'x', { estimate: 48 }), false, today), 'Low estimate')
  assert.equal(concern(row('A', 'x', { estimate: 71 }), false, today), '')
  assert.equal(concern(row('A', 'x', { project: 10 }), true, today), 'Behind on the project')
  assert.equal(concern(row('A', 'x', { project: 60 }), true, today), '')
  assert.ok(projectTarget('2026-12-21') < 20 && projectTarget('2027-03-04') === 100)
})
test('events that need the most help come first', () => {
  const groups = groupReadiness([row('Zed', 'medical-math', { estimate: 80, mock: '90' }), row('Amy', 'medical-math', { estimate: 60 }), row('Bo', 'nutrition', { estimate: 40 }), row('Cy', 'research-poster', { project: 70, estimate: 75 }), row('No', null)], today)
  assert.deepEqual(groups.map((group) => [group.id, group.level]), [['nutrition', 'red'], ['medical-math', 'green'], ['research-poster', 'green']])
  assert.equal(groups[1].estimate, 70)
  assert.equal(groups[1].mock, 90)
  assert.equal(groups[1].forecast, null)
})
test('weekly missions fit every event and always open a page', () => {
  const ids = SQT1_EVENTS.map((event) => event.id)
  const known = new Set([...MISSION_KINDS.map(([id]) => id), ...TRAINERS.map(([id]) => `lab:${id}`)])
  for (let week = 0; week < 10; week += 1) {
    const plan = weeklyMissions(ids, `2027-01-${String(week + 5).padStart(2, '0')}`)
    assert.equal(plan.length, ids.length)
    plan.forEach((mission) => { assert.ok(known.has(mission.link), mission.link); assert.ok(linkPath(mission.link).startsWith('/')); assert.ok(mission.title.length <= 120) })
  }
})
