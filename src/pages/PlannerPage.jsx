import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Reminders from '../components/planner/Reminders.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { clock } from '../lib/clock.js'
import { COMPETITION } from '../lib/competition.js'
import { CATEGORIES, COLUMNS, columnOf, dueLabel, isVisible, parseTask } from '../lib/planner.js'
import { linkPath } from '../lib/studyPlan.js'

const FOCUS_SECONDS = 25 * 60
const PRIORITY = { high: 0, med: 1, low: 2 }

export default function PlannerPage() {
  const { event: myEvent } = useStudy()
  const { tasks, loaded, today, week, isWeekPlanned, planWeek, addTask, editTask, removeTask } = usePlanner()
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState('all')
  const [day, setDay] = useState(null)
  const [focusId, setFocusId] = useState(null)

  const parsed = draft.trim() ? parseTask(draft, today) : null
  const shown = tasks
    .filter((task) => isVisible(task, today) && (filter === 'all' || task.cat === filter) && (!day || task.due === day))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9') || PRIORITY[a.pri] - PRIORITY[b.pri])
  const todays = tasks.filter((task) => isVisible(task, today) && columnOf(task, today) === 'today')
  const doneToday = todays.filter((task) => task.done).length
  const focus = tasks.find((task) => task.id === focusId)

  function add(event) {
    event.preventDefault()
    if (!parsed) return
    addTask({ ...parsed, due: parsed.due || day || today })
    setDraft('')
  }

  // Unchecking a task that checked itself turns it into an ordinary task.
  const toggle = (task) => editTask(task.id, task.done
    ? { done: false, doneOn: null, ...(task.auto && { link: undefined }) }
    : { done: true, doneOn: today })

  return (
    <div id="v-planner" className="view active st">
      <div className="ph"><div>
        <div className="ph-eye">Organize</div>
        <h1 className="ph-title">My Planner</h1>
        <div className="ph-sub">Linked tasks check themselves off when you finish them.</div>
      </div></div>

      <form className="pl-add" onSubmit={add}>
        <input aria-label="New task" placeholder="Add a task, like: chapter meeting friday high" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={160} />
        <button className="btn btn-p" type="submit" disabled={!parsed}>Add</button>
      </form>
      <p className="st-muted" aria-live="polite">
        {parsed ? `${parsed.title} · ${dueLabel(parsed.due || day || today, today)} · ${parsed.pri === 'med' ? 'normal' : parsed.pri} priority` : 'You can type today, tomorrow, a weekday, or a date like 1/15.'}
      </p>

      {week && !isWeekPlanned && (
        <section className="st-hero pl-hero">
          <div>
            <h2>Plan this week for me</h2>
            <p>{myEvent.kind === 'project' ? 'Adds this week\'s building, rehearsing, and judging, spread over the week.' : `Adds a daily study session, your weakest topic${week.tasks.some((task) => task.link.startsWith('skill:')) ? ', round two practice,' : ''} and a practice test, spread over the week.`}</p>
          </div>
          <button type="button" className="st-cta" onClick={planWeek} disabled={!loaded}>Plan my week</button>
        </section>
      )}

      <div className="pl-body">
        <aside>
          <section className="st-panel">
            <div className="st-topic-row">
              <div><span>Today</span><span>{doneToday} of {todays.length} done</span></div>
              <div className="st-bar"><span style={{ width: `${todays.length ? (doneToday / todays.length) * 100 : 0}%` }} /></div>
            </div>
            <Calendar tasks={tasks} today={today} selected={day} onSelect={(key) => setDay(key === day ? null : key)} />
            {day && <button type="button" className="st-link" onClick={() => setDay(null)}>Show all days</button>}
          </section>
          {loaded && <Reminders tasks={tasks} today={today} />}
        </aside>

        <div>
          <div className="pl-filters" role="group" aria-label="Filter tasks">
            {[['all', 'All'], ...CATEGORIES].map(([key, label]) => (
              <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
            ))}
          </div>
          <div className="pl-board">
            {COLUMNS.map(([key, label, color]) => {
              const column = shown.filter((task) => columnOf(task, today) === key)
              return (
                <section key={key}>
                  <h2><i style={{ background: color }} />{label}<span>{column.length}</span></h2>
                  {column.map((task) => (
                    <TaskCard key={task.id} task={task} today={today} onToggle={() => toggle(task)} onDate={(due) => editTask(task.id, { due: due || null })}
                      onFocus={() => setFocusId(task.id)} onRemove={() => removeTask(task.id)} />
                  ))}
                  {!column.length && <p className="st-muted">{loaded ? 'Nothing here.' : 'Loading...'}</p>}
                </section>
              )
            })}
          </div>
        </div>
      </div>

      {focus && <FocusTimer task={focus} onDone={() => { if (!focus.done) toggle(focus); setFocusId(null) }} onClose={() => setFocusId(null)} />}
    </div>
  )
}

function TaskCard({ task, today, onToggle, onDate, onFocus, onRemove }) {
  const isLate = !task.done && task.due && task.due < today
  return (
    <article className={`pl-task ${task.pri}${task.done ? ' done' : ''}`}>
      <label>
        <input type="checkbox" checked={task.done} disabled={task.mission && task.done} onChange={onToggle} />
        <span>{task.title}{task.mission && <em className="pl-mission">Chapter mission</em>}</span>
      </label>
      <div className="pl-meta">
        <span className={isLate ? 'late' : ''}>{task.auto ? 'Done for you' : task.done ? 'Done' : dueLabel(task.due, today)}</span>
        {!task.done && (
          <>
            {!task.mission && <input type="date" aria-label={`Change date for ${task.title}`} value={task.due || ''} onChange={(e) => onDate(e.target.value)} />}
            {task.link ? <Link to={linkPath(task.link)}>Start</Link> : <button type="button" className="st-link" onClick={onFocus}>Focus</button>}
          </>
        )}
        {!task.mission && <button type="button" className="st-link" onClick={onRemove} aria-label={`Delete ${task.title}`}>Delete</button>}
      </div>
    </article>
  )
}

function Calendar({ tasks, today, selected, onSelect }) {
  const [month, setMonth] = useState(() => today.slice(0, 7))
  const [year, number] = month.split('-').map(Number)
  const move = (step) => {
    const date = new Date(year, number - 1 + step, 1)
    setMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
  }
  const open = new Set(tasks.filter((task) => !task.done && task.due).map((task) => task.due))

  return (
    <div className="pl-cal">
      <div className="pl-cal-head">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <strong>{new Date(year, number - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" aria-label="Next month" onClick={() => move(1)}>›</button>
      </div>
      <div className="pl-cal-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((letter, i) => <small key={i}>{letter}</small>)}
        {Array.from({ length: new Date(year, number, 0).getDate() }, (_, i) => {
          const key = `${month}-${String(i + 1).padStart(2, '0')}`
          const isCompetition = key >= COMPETITION.start && key <= COMPETITION.end
          return (
            <button type="button" key={key} style={i === 0 ? { gridColumnStart: new Date(year, number - 1, 1).getDay() + 1 } : undefined}
              className={[key === today && 'today', key === selected && 'selected', isCompetition && 'comp', open.has(key) && 'has'].filter(Boolean).join(' ')}
              aria-label={`${key}${open.has(key) ? ', has tasks' : ''}${isCompetition ? ', competition' : ''}`} aria-pressed={key === selected} onClick={() => onSelect(key)}>{i + 1}</button>
          )
        })}
      </div>
      <p className="st-muted"><i className="pl-dot" /> has tasks <i className="pl-dot comp" /> competition</p>
    </div>
  )
}

function FocusTimer({ task, onDone, onClose }) {
  const [left, setLeft] = useState(FOCUS_SECONDS)
  const [end, setEnd] = useState(null)

  useEffect(() => {
    if (!end) return undefined
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(seconds)
      if (!seconds) setEnd(null)
    }, 250)
    return () => clearInterval(timer)
  }, [end])

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="pl-focus" role="dialog" aria-modal="true" aria-label="Focus timer">
      <div className="st-panel">
        <div className="ph-eye">Focus for 25 minutes</div>
        <h2>{task.title}</h2>
        <strong role="timer">{clock(left)}</strong>
        <div className="st-actions">
          <button type="button" className="btn btn-p" autoFocus onClick={() => setEnd(end ? null : Date.now() + (left || FOCUS_SECONDS) * 1000)}>{end ? 'Pause' : left === FOCUS_SECONDS || !left ? 'Start' : 'Resume'}</button>
          <button type="button" className="btn btn-o" onClick={onDone}>Mark done</button>
          <button type="button" className="btn btn-o" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
