import { useCallback, useEffect, useState } from 'react'
import Board from '../components/officers/Board.jsx'
import QuizPack from '../components/officers/QuizPack.jsx'
import SignupSwitch from '../components/officers/SignupSwitch.jsx'
import ChangeMyEvent from '../components/officers/ChangeMyEvent.jsx'
import EventTools from '../components/officers/EventTools.jsx'
import { Meetings, Missions, Readiness } from '../components/officers/Mission.jsx'
import Reports from '../components/officers/Reports.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { dayKey } from '../lib/studyEngine.js'
import { FILTERS, filterStudents, toCsv } from '../lib/roster.js'
import { supabase } from '../lib/supabaseClient.js'

const DAY = 86400000
const TABS = [['ready', 'Readiness'], ['missions', 'Missions'], ['meetings', 'Meetings'], ['tools', 'Event tools'], ['directory', 'Students'], ['stats', 'Chapter stats'], ['notes', 'Notes'], ['events', 'Upcoming events'], ['reports', 'Reported cards']]

const eventName = (id) => SQT1_EVENTS.find((event) => event.id === id)?.name || id
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)

// The database decides who is an officer and what they can see. This check only avoids
// showing a page that would be empty.
export default function Officers() {
  const { officer } = useAccount()
  if (!officer) {
    return (
      <div id="v-officers" className="view active st">
        <section className="st-panel">
          <h1>Officers only</h1>
          <p className="st-muted">Your account doesn&apos;t have officer access. Ask your chapter&apos;s lead officer to add you.</p>
        </section>
      </div>
    )
  }
  return <OfficerDashboard isLead={officer.is_lead} />
}

function OfficerDashboard({ isLead }) {
  const [tab, setTab] = useState('ready')
  const [students, setStudents] = useState(null)
  const [message, setMessage] = useState(null) // { text, bad }

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('officer_directory')
    if (error) {
      console.error('Could not load students:', error)
      setMessage({ text: 'The student list did not load. Check your connection and press Refresh.', bad: true })
      return
    }
    setStudents(data)
  }, [])

  useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  async function change(name, args, done) {
    const { error } = await supabase.rpc(name, args)
    setMessage(error ? { text: 'That did not save. Please try again.', bad: true } : { text: done })
    if (error) console.error(error)
    else load()
  }

  function resetEvent(student) {
    if (window.confirm(`Let ${student.full_name} choose a new event? Their ${eventName(student.event_id)} progress is kept if they pick it again.`)) {
      change('officer_reset_event', { student: student.id }, `${student.full_name} can choose a new event the next time they open the app.`)
    }
  }

  function removeAccount(student) {
    if (window.confirm(`Remove ${student.full_name} (${student.email}) for good? Their progress and saved work are deleted, and this can't be undone. They could sign up again unless sign-ups are closed.`)) {
      change('officer_remove_account', { student: student.id }, `${student.full_name}'s account is gone.`)
    }
  }

  async function resetPassword(student) {
    if (!window.confirm(`Make a password reset code for ${student.full_name} (${student.email})? Give it only to them, in person or by phone. Anyone with the code can open their account.`)) return
    const { data, error } = await supabase.rpc('officer_reset_code', { student: student.id })
    if (error) { console.error(error); setMessage({ text: 'No code was made. Please try again.', bad: true }); return }
    setMessage({ code: `${data.slice(0, 4)}-${data.slice(4)}`, text: `Reset code for ${student.full_name}. They tap "Forgot password?" on the login page and enter ${student.email}, this code, and a new password. It works once and lasts an hour.` })
    window.scrollTo(0, 0)
    document.getElementById('main')?.scrollTo(0, 0)
  }

  function setOfficer(student, make) {
    const question = make
      ? `Make ${student.full_name} (${student.email}) an officer? They will see every student's name, email, and progress.`
      : `Remove officer access from ${student.full_name}?`
    if (window.confirm(question)) change('officer_set_officer', { student: student.id, make_officer: make }, make ? `${student.full_name} is now an officer.` : `${student.full_name} is no longer an officer.`)
  }

  return (
    <div id="v-officers" className="view active st">
      <div className="ph"><div>
        <div className="ph-eye">Officers</div>
        <h1 className="ph-title">Officer dashboard</h1>
        <div className="ph-sub">You can see progress and scores, but never what students write in AI Hub, My Planner, scripts, or project files.</div>
      </div></div>
      {message && <p className={message.bad ? 'st-error' : 'st-muted'} role="status">{message.code && <strong className="of-code">{message.code}</strong>}{message.text}</p>}
      <div className="st-tabs" role="tablist" aria-label="Officer dashboard">
        {TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'ready' && <Readiness />}
      {tab === 'missions' && <Missions />}
      {tab === 'meetings' && <><Meetings /><QuizPack students={students} /></>}
      {tab === 'tools' && <EventTools />}
      {tab === 'directory' && <Directory students={students} isLead={isLead} onRefresh={load} onReset={resetEvent} onOfficer={setOfficer} onPassword={resetPassword} onRemove={removeAccount} />}
      {tab === 'stats' && <ChapterStats students={students} />}
      {tab === 'notes' && <Board key="note" kind="note" />}
      {tab === 'reports' && <Reports />}
      {tab === 'events' && <Board key="event" kind="event" />}
    </div>
  )
}

function Directory({ students, isLead, onRefresh, onReset, onOfficer, onPassword, onRemove }) {
  const [canRemove, setCanRemove] = useState(false) // true once the database has the lead officer tools
  const { user } = useAccount()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [copied, setCopied] = useState('')
  if (!students) return <p className="st-muted">Loading students...</p>

  const query = search.trim().toLowerCase()
  const shown = filterStudents(students, filter).filter((student) => `${student.full_name} ${student.email} ${student.event_id ? eventName(student.event_id) : ''}`.toLowerCase().includes(query))

  const emails = shown.filter((student) => student.confirmed).map((student) => student.email)

  async function copyEmails() {
    try {
      await navigator.clipboard.writeText(emails.join(', '))
      setCopied(`Copied ${emails.length} ${emails.length === 1 ? 'email' : 'emails'}. Paste them in the BCC box so students don't see each other's addresses.`)
    } catch {
      setCopied('Your browser blocked copying. Download the list instead.')
    }
  }

  function download() {
    // The first character tells Excel the file uses UTF-8, so accented names show correctly.
    const url = URL.createObjectURL(new Blob([`\uFEFF${toCsv(shown, eventName)}`], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: `hosa-plus-students-${dayKey()}.csv` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setCopied('Downloaded. This file has student names and emails, so keep it private.')
  }

  return (
    <>
    {isLead && <SignupSwitch onReady={() => setCanRemove(true)} />}
    <section className="st-panel">
      <div className="pl-filters" role="group" aria-label="Show">
        {FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setCopied('') }}>{label} ({filterStudents(students, id).length})</button>)}
      </div>
      <div className="of-bar">
        <input className="st-input" type="search" aria-label="Search students" placeholder="Search by name, email, or event" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="button" className="btn btn-o" onClick={onRefresh}>Refresh</button>
      </div>
      <div className="st-actions">
        <button type="button" className="btn btn-o" onClick={copyEmails} disabled={!emails.length}>Copy emails ({emails.length})</button>
        <button type="button" className="btn btn-o" onClick={download} disabled={!shown.length}>Download list</button>
      </div>
      {copied && <p className="st-muted" role="status">{copied}</p>}
      <div className="of-table">
        <table>
          <thead><tr><th>Student</th><th>Event</th><th>Last active</th><th>Cards</th><th>Right</th><th>AI</th><th>Options</th></tr></thead>
          <tbody>
            {shown.map((student) => (
              <tr key={student.id}>
                <td><strong>{student.full_name}</strong>{student.is_officer && <em>{student.is_lead ? 'Lead officer' : 'Officer'}</em>}<small>{student.email}</small></td>
                <td>{student.event_id ? eventName(student.event_id) : student.confirmed ? 'Not chosen' : 'Email not confirmed'}</td>
                <td>{student.last_active ? formatRelativeDate(student.last_active) : 'Never'}</td>
                <td>{student.cards_started}</td>
                <td>{student.answers ? `${percent(student.answers_right, student.answers)}%` : '–'}</td>
                <td>{student.ai_questions}</td>
                <td>
                  {student.event_id && (student.id === user.id ? <ChangeMyEvent /> : <button type="button" className="st-link" onClick={() => onReset(student)}>Reset event</button>)}
                  {isLead && student.id !== user.id && <button type="button" className="st-link" onClick={() => onPassword(student)}>Reset password</button>}
                  {isLead && student.id !== user.id && student.confirmed && <button type="button" className="st-link" onClick={() => onOfficer(student, !student.is_officer)}>{student.is_officer ? 'Remove officer' : 'Make officer'}</button>}
                  {canRemove && student.id !== user.id && !student.is_officer && <button type="button" className="st-link of-danger" onClick={() => onRemove(student)}>Remove account</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="st-muted">{query || filter !== 'all' ? 'No students match.' : 'No students yet.'}</p>}
    </section>
    </>
  )
}

function ChapterStats({ students }) {
  const [now] = useState(() => Date.now())
  if (!students) return <p className="st-muted">Loading students...</p>
  const activeWithin = (days) => students.filter((student) => student.last_active && now - new Date(student.last_active) < days * DAY).length
  const answers = students.reduce((sum, student) => sum + student.answers, 0)
  const right = students.reduce((sum, student) => sum + student.answers_right, 0)
  const counts = new Map()
  students.forEach(({ event_id: id }) => { if (id) counts.set(id, (counts.get(id) || 0) + 1) })
  const byEvent = [...counts].map(([id, count]) => ({ id, count })).sort((x, y) => y.count - x.count)

  return (
    <>
      <div className="st-stats">
        <Stat value={students.length} label="accounts" />
        <Stat value={activeWithin(7)} label="active this week" />
        <Stat value={students.filter((student) => student.cards_started > 0).length} label="started studying" />
        <Stat value={answers ? `${percent(right, answers)}%` : '–'} label="answered right" />
      </div>
      <section className="st-panel">
        <h3>Students per event</h3>
        {byEvent.map(({ id, count }) => (
          <div className="st-topic-row" key={id}>
            <div><span>{eventName(id)}</span><span>{count}</span></div>
            <div className="st-bar"><span style={{ width: `${percent(count, byEvent[0].count)}%` }} /></div>
          </div>
        ))}
        {!byEvent.length && <p className="st-muted">No one has chosen an event yet.</p>}
      </section>
    </>
  )
}

function Stat({ value, label }) {
  return <div className="st-stat"><strong>{value}</strong><span>{label}</span></div>
}

/* ── Utilities ─────────────────────────────────────────────────── */
function formatRelativeDate(dateStr) {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
