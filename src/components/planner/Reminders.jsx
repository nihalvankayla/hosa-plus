import { useState } from 'react'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { COMPETITION } from '../../lib/competition.js'
import { makeCalendar } from '../../lib/ics.js'
import { addDays, dayKey } from '../../lib/studyEngine.js'

const TIMES = [['07:00', '7 AM'], ['15:30', '3:30 PM'], ['17:00', '5 PM'], ['19:00', '7 PM'], ['20:30', '8:30 PM']]
const DAYS = [['', 'Every day'], ['MO,TU,WE,TH,FR', 'School days'], ['MO,WE,FR', 'Mon, Wed, Fri'], ['SA,SU', 'Weekends']]
const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

// The app sends no emails, so this puts reminders in the phone's own calendar.
export default function Reminders({ tasks, today }) {
  const { event } = useStudy()
  const [time, setTime] = useState('19:00')
  const [days, setDays] = useState('')
  const [withTasks, setWithTasks] = useState(true)
  const [note, setNote] = useState('')
  const ahead = tasks.filter((task) => !task.done && task.due >= today && task.link !== 'session')

  function download() {
    const link = `${window.location.origin}/coach`
    // A repeating entry has to start on one of its own days.
    let first = addDays(today, 1)
    while (days && !days.split(',').includes(CODES[new Date(`${first}T12:00:00`).getDay()])) first = addDays(first, 1)
    const last = addDays(COMPETITION.start, -1)
    const items = [
      ...(first <= last ? [{ id: `study-${event.id}`, title: event.kind === 'project' ? `HOSA: 15 minutes on ${event.name}` : `HOSA: ${event.name} study session`, note: `Open ${link}`, date: first, time, until: last, days: days ? days.split(',') : null }] : []),
      ...(withTasks ? ahead.map((task) => ({ id: `task-${task.id}`, title: `HOSA: ${task.title}`, note: `Open ${window.location.origin}/planner`, date: task.due, time })) : []),
      { id: 'states', title: 'HOSA States', note: COMPETITION.dateLabel, date: COMPETITION.start },
    ]
    const url = URL.createObjectURL(new Blob([makeCalendar('HOSA+', items)], { type: 'text/calendar' }))
    Object.assign(document.createElement('a'), { href: url, download: `hosa-reminders-${dayKey()}.ics` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    setNote('Open the file, then tap Add or Import. Your calendar app does the reminding from there.')
  }
  return (
    <details className="st-panel pj-guide">
      <summary>Get reminders on your phone</summary>
      <p className="st-muted">HOSA+ doesn&apos;t send emails or alerts. This adds study times to your own calendar, and your phone reminds you.</p>
      <div className="st-filters">
        <label className="st-label">When<select className="st-input" value={time} onChange={(e) => setTime(e.target.value)}>{TIMES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label className="st-label">Which days<select className="st-input" value={days} onChange={(e) => setDays(e.target.value)}>{DAYS.map(([id, name]) => <option key={name} value={id}>{name}</option>)}</select></label>
      </div>
      {ahead.length > 0 && <label className="rm-check"><input type="checkbox" checked={withTasks} onChange={(e) => setWithTasks(e.target.checked)} /> Add my {ahead.length} planner {ahead.length === 1 ? 'task' : 'tasks'} too</label>}
      <button type="button" className="btn btn-p" onClick={download}>Get calendar file</button>
      {note && <p className="st-muted" role="status">{note}</p>}
      <p className="st-muted">It repeats until the day before States. To stop it, delete the event in your calendar.</p>
    </details>
  )
}
