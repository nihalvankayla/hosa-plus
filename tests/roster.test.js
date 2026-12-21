import assert from 'node:assert/strict'
import test from 'node:test'
import { filterStudents, toCsv } from '../src/lib/roster.js'

const now = Date.parse('2027-01-20T12:00:00Z')
const students = [
  { full_name: 'Ana, Jr', email: 'a@x.test', event_id: 'phlebotomy', cards_started: 4, answers: 3, answers_right: 2, last_active: '2027-01-19T00:00:00Z', joined: '2027-01-02T00:00:00Z' },
  { full_name: '=HYPERLINK("bad")', email: 'b@x.test', event_id: null, cards_started: 0, answers: 0, answers_right: 0, last_active: null, joined: '2027-01-03T00:00:00Z' },
]

test('filters find students who need a nudge', () => {
  const names = (id) => filterStudents(students, id, now).map((student) => student.email)
  assert.deepEqual(names('all').length, 2)
  assert.deepEqual(names('no-event'), ['b@x.test'])
  assert.deepEqual(names('quiet'), ['b@x.test'])
  assert.deepEqual(names('not-started'), [])
})

test('the spreadsheet is safe to open', () => {
  const [head, ana, bad] = toCsv(students, (id) => id.toUpperCase()).split('\r\n')
  assert.ok(head.startsWith('Name,Email,Event'))
  assert.equal(ana, '"Ana, Jr",a@x.test,PHLEBOTOMY,2027-01-02,2027-01-19,4,67')
  assert.ok(bad.startsWith('"\'=HYPERLINK('))
})
