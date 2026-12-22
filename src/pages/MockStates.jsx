import { useCallback, useEffect, useState } from 'react'
import MembersOnly from '../components/MembersOnly.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { loadSheets } from '../data/sheets.js'
import { call, chapterError } from '../lib/chapterApi.js'
import { openTicket } from '../lib/judging.js'
import { percentOf } from '../lib/scores.js'
import { dayKey } from '../lib/studyEngine.js'
import { LiveSheet } from './JudgeMode.jsx'

const eventName = (id) => SQT1_EVENTS.find((event) => event.id === id)?.name || id
const time = (text) => {
  const [hour, minute] = text.split(':').map(Number)
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`
}
const date = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

export default function MockStates() {
  return (
    <div id="v-mock" className="view active st">
      <div className="ph"><div><div className="ph-eye">Perform</div><h1 className="ph-title">Mock States</h1></div></div>
      <MembersOnly what="mock competitions"><Mocks /></MembersOnly>
    </div>
  )
}

function Mocks() {
  const { officer } = useAccount()
  const { event } = useStudy()
  const [mocks, setMocks] = useState(null)
  const [sheets, setSheets] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ticket, setTicket] = useState(null)

  const load = useCallback(() => call('list_mocks').then(setMocks).catch((problem) => { console.error(problem); setError(chapterError(problem)) }), [])
  useEffect(() => {
    load()
    loadSheets(event.id).then(setSheets).catch(console.error)
  }, [event.id, load])

  async function act(name, args) {
    setBusy(true)
    setError('')
    try {
      await call(name, args)
      await load()
      return true
    } catch (problem) {
      console.error(problem)
      setError(chapterError(problem))
      load()
      return false
    } finally {
      setBusy(false)
    }
  }

  async function open(slot) {
    setError('')
    try {
      setTicket(await openTicket('open_mock_slot', { slot }))
    } catch (problem) {
      setError(problem.shown || chapterError(problem))
    }
  }

  if (ticket) return <LiveSheet ticket={ticket} onDone={() => { setTicket(null); load() }} onExit={() => setTicket(null)} />
  return (
    <>
      <section className="st-hero"><div><h2>Compete before it counts</h2><p>Sign up for a time, perform for a judge, and get a real score sheet back. Not competing that day? Volunteer to judge. You learn what earns points.</p></div></section>
      {error && <p className="st-error" role="alert">{error}</p>}
      {officer && <NewMock busy={busy} act={act} />}
      {!mocks && !error && <p className="st-muted">Loading...</p>}
      {mocks && !mocks.length && <section className="st-panel"><p className="st-muted">No mock competitions yet. {officer ? 'Create the first one above.' : 'Ask an officer to set one up.'}</p></section>}
      {mocks?.map((mock) => <Mock key={mock.id} mock={mock} sheets={sheets} officer={officer} busy={busy} act={act} onOpen={open} />)}
    </>
  )
}

function Mock({ mock, sheets, officer, busy, act, onOpen }) {
  const talk = sheets.find((sheet) => sheet.minutes)
  const [sheet, setSheet] = useState('')
  const chosen = sheet || talk?.id
  const mine = mock.slots.find((slot) => slot.mine)
  const isOver = mock.day < dayKey()
  const results = mock.slots.filter((slot) => slot.done && slot.total !== undefined && slot.total !== null)
  return (
    <section className="st-panel">
      <div className="pf-cardtop">
        <div><h2>{mock.title}</h2><p className="st-muted">{date(mock.day)}{mock.notes && ` · ${mock.notes}`}</p></div>
        {officer && <button type="button" className="st-link" disabled={busy} onClick={() => window.confirm('Delete this mock competition and its sign-ups? Scores members already received are kept.') && act('officer_delete_mock', { mock: mock.id })}>Delete</button>}
      </div>
      {mine && <p className="pf-pass">You perform at {time(mine.at)} in room {mine.room}. {mine.done ? `You scored ${percentOf(mine)}%. Open Judge Mode to see why.` : 'Bring everything you would bring to States.'}</p>}
      {!mine && !isOver && sheets.some((item) => item.minutes) && (
        <label className="pf-pick">I want to perform <select className="st-input" value={chosen} onChange={(e) => setSheet(e.target.value)}>{sheets.filter((item) => item.minutes).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      )}
      <div className="pf-slots">
        {mock.slots.map((slot) => (
          <div key={slot.id} className={slot.mine ? 'mine' : slot.done ? 'done' : ''}>
            <strong>{time(slot.at)}</strong><small>Room {slot.room}</small>
            <p>{slot.performer ? `${slot.performer}${officer && slot.event_id ? ` · ${eventName(slot.event_id)}` : ''}` : slot.taken ? 'Taken' : 'Open'}{slot.done && officer && ` · ${percentOf(slot)}%`}</p>
            <p className="st-muted">{slot.judge ? `Judge: ${slot.judge}` : 'Needs a judge'}</p>
            <div>
              {!slot.taken && !mine && !isOver && chosen && !slot.judging && <button type="button" className="st-link" disabled={busy} onClick={() => act('take_mock_slot', { slot: slot.id, sheet: chosen })}>Perform</button>}
              {slot.mine && !slot.done && <button type="button" className="st-link" disabled={busy} onClick={() => act('leave_mock_slot', { slot: slot.id })}>Leave</button>}
              {!slot.judge && !slot.mine && !isOver && <button type="button" className="st-link" disabled={busy} onClick={() => act('judge_mock_slot', { slot: slot.id, volunteer: true })}>Judge</button>}
              {slot.judging && !slot.done && <button type="button" className="st-link" disabled={busy} onClick={() => act('judge_mock_slot', { slot: slot.id, volunteer: false })}>Stop judging</button>}
              {(slot.judging || officer) && slot.taken && !slot.mine && !slot.done && <button type="button" className="btn btn-p" onClick={() => onOpen(slot.id)}>Score now</button>}
            </div>
          </div>
        ))}
      </div>
      {officer && results.length > 0 && <Results results={results} />}
    </section>
  )
}

// Officers see how everyone did, best first within each event.
function Results({ results }) {
  const groups = {}
  results.forEach((slot) => { (groups[slot.event_id] ||= []).push(slot) })
  const byEvent = Object.entries(groups).sort(([a], [b]) => eventName(a).localeCompare(eventName(b)))
  return (
    <details className="pj-guide" open>
      <summary>Results ({results.length})</summary>
      <div className="of-table"><table>
        <thead><tr><th>Event</th><th>Member</th><th>Points</th><th>Score</th></tr></thead>
        <tbody>{byEvent.flatMap(([id, slots]) => slots.sort((a, b) => percentOf(b) - percentOf(a)).map((slot, index) => <tr key={slot.id}><td>{index === 0 ? eventName(id) : ''}</td><td>{slot.performer}</td><td>{slot.total} / {slot.possible}</td><td>{percentOf(slot)}%</td></tr>))}</tbody>
      </table></div>
    </details>
  )
}

function NewMock({ busy, act }) {
  const [form, setForm] = useState({ title: 'Mock States', day: '', notes: '', start: '15:30', minutes: 10, slots: 6, rooms: 2 })
  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value })
  async function create(event) {
    event.preventDefault()
    if (await act('officer_add_mock', { mock_title: form.title, mock_day: form.day, mock_notes: form.notes, first_start: form.start, slot_minutes: Number(form.minutes), slots: Number(form.slots), rooms: Number(form.rooms) })) setForm({ ...form, day: '', notes: '' })
  }
  return (
    <details className="st-panel pj-guide">
      <summary>Create a mock competition</summary>
      <form className="pf-form" onSubmit={create}>
        <label>Name<input className="st-input" required maxLength={80} value={form.title} onChange={set('title')} /></label>
        <label>Date<input className="st-input" type="date" required value={form.day} onChange={set('day')} /></label>
        <label>First start time<input className="st-input" type="time" required value={form.start} onChange={set('start')} /></label>
        <label>Minutes per slot<input className="st-input" type="number" min={5} max={90} required value={form.minutes} onChange={set('minutes')} /></label>
        <label>Time slots<input className="st-input" type="number" min={1} max={40} required value={form.slots} onChange={set('slots')} /></label>
        <label>Rooms at once<input className="st-input" type="number" min={1} max={12} required value={form.rooms} onChange={set('rooms')} /></label>
        <label className="wide">Notes for members<input className="st-input" maxLength={1000} placeholder="Where to go and what to bring" value={form.notes} onChange={set('notes')} /></label>
        <button type="submit" className="btn btn-p" disabled={busy}>Create {form.slots * form.rooms || ''} slots</button>
      </form>
    </details>
  )
}
