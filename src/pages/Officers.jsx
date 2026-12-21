import { useCallback, useEffect, useState } from 'react'
import { useAccount } from '../contexts/AccountContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { supabase } from '../lib/supabaseClient.js'

const STORAGE_KEY_NOTES = 'hosa-plus-officer-notes'
const STORAGE_KEY_EVENTS = 'hosa-plus-officer-events'
const DAY = 86400000
const TABS = [['directory', 'Students'], ['stats', 'Chapter stats'], ['notes', 'Notes'], ['events', 'Upcoming events']]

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
  const [tab, setTab] = useState('directory')
  const [students, setStudents] = useState(null)
  const [message, setMessage] = useState(null) // { text, bad }
  const [notes, setNotes] = useState(() => readLocal(STORAGE_KEY_NOTES))
  const [events, setEvents] = useState(() => readLocal(STORAGE_KEY_EVENTS))

  useEffect(() => { localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(notes)) }, [notes])
  useEffect(() => { localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(events)) }, [events])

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
        <div className="ph-sub">You can see progress, but never what students write in AI Hub or My Planner.</div>
      </div></div>
      {message && <p className={message.bad ? 'st-error' : 'st-muted'} role="status">{message.text}</p>}
      <div className="st-tabs" role="tablist" aria-label="Officer dashboard">
        {TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'directory' && <Directory students={students} isLead={isLead} onRefresh={load} onReset={resetEvent} onOfficer={setOfficer} />}
      {tab === 'stats' && <ChapterStats students={students} />}
      {tab === 'notes' && <><p className="st-muted">Notes are saved only on this device. Other officers can&apos;t see them.</p><NotesTab notes={notes} setNotes={setNotes} /></>}
      {tab === 'events' && <><p className="st-muted">These are saved only on this device. Other officers can&apos;t see them.</p><EventsTab events={events} setEvents={setEvents} /></>}
    </div>
  )
}

function Directory({ students, isLead, onRefresh, onReset, onOfficer }) {
  const { user } = useAccount()
  const [search, setSearch] = useState('')
  if (!students) return <p className="st-muted">Loading students...</p>

  const query = search.trim().toLowerCase()
  const shown = students.filter((student) => `${student.full_name} ${student.email} ${student.event_id ? eventName(student.event_id) : ''}`.toLowerCase().includes(query))

  return (
    <section className="st-panel">
      <div className="of-bar">
        <input className="st-input" type="search" aria-label="Search students" placeholder="Search by name, email, or event" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="button" className="btn btn-o" onClick={onRefresh}>Refresh</button>
      </div>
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
                  {student.event_id && <button type="button" className="st-link" onClick={() => onReset(student)}>Reset event</button>}
                  {isLead && student.id !== user.id && student.confirmed && <button type="button" className="st-link" onClick={() => onOfficer(student, !student.is_officer)}>{student.is_officer ? 'Remove officer' : 'Make officer'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="st-muted">{query ? 'No students match that search.' : 'No students yet.'}</p>}
    </section>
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

function readLocal(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

/* ── Notes Tab ─────────────────────────────────────────────────── */
function NotesTab({ notes, setNotes }) {
  const [newNote, setNewNote] = useState('')
  const [author, setAuthor] = useState('')

  const addNote = () => {
    if (!newNote.trim()) return
    const note = {
      id: Date.now(),
      text: newNote,
      author: author.trim() || 'Officer',
      timestamp: new Date().toISOString(),
      pinned: false,
    }
    setNotes((prev) => [note, ...prev])
    setNewNote('')
  }

  const deleteNote = (id) => setNotes((prev) => prev.filter((n) => n.id !== id))
  const togglePin = (id) => setNotes((prev) => prev.map((n) => n.id === id ? { ...n, pinned: !n.pinned } : n))

  const sorted = [...notes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1
    if (!a.pinned && b.pinned) return 1
    return b.id - a.id
  })

  return (
    <div className="officer-notes-panel">
      <div className="officer-note-composer card">
        <div className="card-hd"><div className="card-title">Post a Note to the Team</div></div>
        <input
          type="text"
          className="officer-note-author"
          placeholder="Your name (optional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <textarea
          className="officer-note-input"
          placeholder="Write a note to your team... (announcements, reminders, strategies, encouragement)"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          rows={3}
        />
        <button type="button" className="officer-note-post-btn" onClick={addNote}>Post Note</button>
      </div>

      <div className="officer-notes-list">
        {sorted.length === 0 && (
          <div className="officer-empty">
            <div className="officer-empty-icon">📝</div>
            <div>No team notes yet. Post the first one above!</div>
          </div>
        )}
        {sorted.map((note) => (
          <div key={note.id} className={`officer-note-card card${note.pinned ? ' pinned' : ''}`}>
            <div className="officer-note-top">
              <div className="officer-note-author-tag">{note.author}</div>
              <div className="officer-note-time">{formatRelativeDate(note.timestamp)}</div>
            </div>
            <div className="officer-note-text">{note.text}</div>
            <div className="officer-note-actions">
              <button type="button" className="officer-note-action" onClick={() => togglePin(note.id)}>
                {note.pinned ? '📌 Unpin' : '📌 Pin'}
              </button>
              <button type="button" className="officer-note-action delete" onClick={() => deleteNote(note.id)}>
                🗑 Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Events Tab ────────────────────────────────────────────────── */
function EventsTab({ events, setEvents }) {
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('meeting')

  const addEvent = () => {
    if (!title.trim() || !date) return
    const evt = {
      id: Date.now(),
      title: title.trim(),
      date,
      description: description.trim(),
      type,
    }
    setEvents((prev) => [...prev, evt].sort((a, b) => new Date(a.date) - new Date(b.date)))
    setTitle('')
    setDate('')
    setDescription('')
    setType('meeting')
    setShowForm(false)
  }

  const deleteEvent = (id) => setEvents((prev) => prev.filter((e) => e.id !== id))

  const upcoming = events.filter((e) => new Date(e.date) >= new Date(new Date().toDateString()))
  const past = events.filter((e) => new Date(e.date) < new Date(new Date().toDateString()))

  const typeColors = {
    meeting: { bg: 'rgba(9,87,134,0.08)', color: 'var(--navy)', label: 'Meeting' },
    competition: { bg: 'rgba(174,0,0,0.07)', color: 'var(--maroon)', label: 'Competition' },
    deadline: { bg: 'rgba(217,119,6,0.08)', color: 'var(--amber)', label: 'Deadline' },
    social: { bg: 'rgba(8,145,178,0.08)', color: 'var(--teal)', label: 'Social' },
    practice: { bg: 'rgba(5,150,105,0.08)', color: 'var(--green)', label: 'Practice' },
  }

  return (
    <div className="officer-events-panel">
      <div className="officer-events-header">
        <div className="officer-events-count">{upcoming.length} upcoming event{upcoming.length !== 1 ? 's' : ''}</div>
        <button type="button" className="officer-add-event-btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Add Event'}
        </button>
      </div>

      {showForm && (
        <div className="card officer-event-form">
          <div className="card-hd"><div className="card-title">New Event</div></div>
          <input type="text" className="officer-evt-input" placeholder="Event title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="date" className="officer-evt-input" value={date} onChange={(e) => setDate(e.target.value)} style={{ flex: 1 }} />
            <select className="officer-evt-input" value={type} onChange={(e) => setType(e.target.value)} style={{ flex: 1 }}>
              <option value="meeting">Meeting</option>
              <option value="competition">Competition</option>
              <option value="deadline">Deadline</option>
              <option value="social">Social</option>
              <option value="practice">Practice</option>
            </select>
          </div>
          <textarea className="officer-evt-input" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          <button type="button" className="officer-note-post-btn" onClick={addEvent}>Add Event</button>
        </div>
      )}

      {upcoming.length === 0 && !showForm && (
        <div className="officer-empty">
          <div className="officer-empty-icon">📅</div>
          <div>No upcoming events. Add one to keep your chapter on track!</div>
        </div>
      )}

      {upcoming.map((evt) => {
        const tc = typeColors[evt.type] || typeColors.meeting
        const eventDate = new Date(evt.date + 'T00:00:00')
        const daysUntil = Math.ceil((eventDate - new Date(new Date().toDateString())) / 86400000)
        return (
          <div key={evt.id} className="officer-event-card card">
            <div className="officer-event-top">
              <span className="officer-event-type" style={{ background: tc.bg, color: tc.color }}>{tc.label}</span>
              <span className="officer-event-countdown">
                {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
              </span>
            </div>
            <div className="officer-event-title">{evt.title}</div>
            <div className="officer-event-date">{eventDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
            {evt.description && <div className="officer-event-desc">{evt.description}</div>}
            <button type="button" className="officer-note-action delete" onClick={() => deleteEvent(evt.id)} style={{ marginTop: 8 }}>🗑 Remove</button>
          </div>
        )
      })}

      {past.length > 0 && (
        <>
          <div className="officer-past-divider">Past Events</div>
          {past.map((evt) => {
            const tc = typeColors[evt.type] || typeColors.meeting
            return (
              <div key={evt.id} className="officer-event-card card past">
                <div className="officer-event-top">
                  <span className="officer-event-type" style={{ background: tc.bg, color: tc.color, opacity: 0.6 }}>{tc.label}</span>
                </div>
                <div className="officer-event-title" style={{ opacity: 0.5 }}>{evt.title}</div>
                <div className="officer-event-date" style={{ opacity: 0.4 }}>{new Date(evt.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                <button type="button" className="officer-note-action delete" onClick={() => deleteEvent(evt.id)} style={{ marginTop: 6 }}>🗑 Remove</button>
              </div>
            )
          })}
        </>
      )}
    </div>
  )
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
