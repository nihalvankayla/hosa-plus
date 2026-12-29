import assert from 'node:assert/strict'
import test from 'node:test'
import { makeCalendar } from '../src/lib/ics.js'
import { weeklyMessage } from '../src/lib/weeklyMessage.js'

test('calendar files follow the format phones expect', () => {
  const file = makeCalendar('HOSA+', [
    { id: 'a', title: 'HOSA: Nutrition, study; session', note: 'Open https://example.com/coach\nThen start', date: '2026-12-29', time: '19:00', until: '2027-03-03', days: ['MO', 'WE'] },
    { id: 'b', title: `Très long ${'mission '.repeat(20)}`, date: '2027-01-05', time: '23:55' },
    { id: 'c', title: 'HOSA States', date: '2027-03-04' },
  ], new Date('2026-12-28T12:00:00Z'))
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && file.endsWith('END:VCALENDAR\r\n'))
  file.split('\r\n').forEach((line) => assert.ok(new TextEncoder().encode(line).length <= 75, line))
  const lines = file.replace(/\r\n /g, '').split('\r\n')
  assert.ok(lines.includes('SUMMARY:HOSA: Nutrition\\, study\\; session'))
  assert.ok(lines.includes('DESCRIPTION:Open https://example.com/coach\\nThen start'))
  assert.ok(lines.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270303T235900'))
  assert.ok(lines.includes('DTSTART:20261229T190000') && lines.includes('DTEND:20261229T191500'))
  assert.ok(lines.includes('DTEND:20270105T235900') && lines.includes('DTSTART;VALUE=DATE:20270304'))
  assert.equal(lines.filter((line) => line === 'BEGIN:VEVENT').length, 3)
  assert.equal(lines.filter((line) => line === 'END:VALARM').length, 3)
})
test('the weekly message groups missions and leaves out private and old things', () => {
  const nameOf = (id) => ({ n: 'Nutrition', p: 'Pharmacology' })[id]
  const text = weeklyMessage({ today: '2026-12-28', link: 'https://example.com/coach', nameOf,
    missions: [{ event_id: 'p', title: 'Take a practice test', due: '2027-01-04' }, { event_id: 'n', title: 'Take a practice test', due: '2027-01-04' }, { event_id: null, title: 'Pay dues', due: '2026-12-30' }, { event_id: 'n', title: 'Old one', due: '2026-12-01' }],
    posts: [{ kind: 'event', for_students: true, event_date: '2027-01-06', title: 'Chapter meeting' }, { kind: 'event', for_students: false, event_date: '2027-01-07', title: 'Officer secret' }, { kind: 'event', for_students: true, event_date: '2027-03-01', title: 'Too far away' }] })
  assert.match(text, /66 days until States/)
  assert.match(text, /• Everyone: Pay dues \(by Wed, Dec 30\)\n• Nutrition, Pharmacology: Take a practice test \(by Mon, Jan 4\)/)
  assert.match(text, /• Wed, Jan 6: Chapter meeting/)
  assert.ok(!/Old one|secret|Too far/.test(text))
  assert.match(weeklyMessage({ today: '2026-12-28', link: 'x', nameOf, missions: [], posts: [] }), /today’s session/)
})
