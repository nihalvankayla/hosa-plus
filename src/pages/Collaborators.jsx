import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CheckIn from '../components/CheckIn.jsx'
import MyCode from '../components/MyCode.jsx'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { PROJECTS } from '../data/projects.js'
import { JUDGED_EVENTS } from '../data/tools.js'
import { call, chapterError } from '../lib/chapterApi.js'
import { EVENT_TYPES, loadPosts, loadTeam, sortEvents, sortNotes, teamAction, teamError } from '../lib/chapter.js'
import { dueLabel } from '../lib/planner.js'
import { dayKey } from '../lib/studyEngine.js'

export default function Collaborators() {
  const { event } = useAccount()
  return (
    <div id="v-collaborators" className="view active st">
      <div className="ph"><div><div className="ph-eye">{event.name}</div><h1 className="ph-title">{event.team ? 'My Team' : 'Chapter News'}</h1></div></div>
      {event.team && <Team event={event} />}
      <ChapterBoard />
      <CheckIn />
    </div>
  )
}

/* ── News and dates officers shared with students ── */
function ChapterBoard() {
  const [posts, setPosts] = useState(null)
  const [failed, setFailed] = useState(false)
  const { tasks, addTask, loaded } = usePlanner()
  const today = dayKey()
  const planned = (post) => tasks.some((task) => task.title === post.title && task.due === post.event_date)
  const load = useCallback(() => loadPosts().then((found) => { setPosts(found.filter((post) => post.for_students)); setFailed(false) }).catch((error) => { console.error(error); setFailed(true) }), [])
  useEffect(() => { load() }, [load])

  if (failed) return <p className="st-error" role="alert">Chapter news didn&apos;t load. <button type="button" className="st-link" onClick={load}>Try again</button></p>
  if (!posts) return <p className="st-muted">Loading chapter news...</p>
  const events = sortEvents(posts).filter((post) => post.event_date >= today)
  const notes = sortNotes(posts)
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <h3>Chapter news</h3>
        {notes.length ? <ul className="bd-list">{notes.map((post) => <li key={post.id}><p>{post.body}</p><small>{post.pinned && 'Pinned · '}{post.author_name} · {new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></li>)}</ul>
          : <p className="st-muted">No news yet. Your officers will post here.</p>}
      </section>
      <section className="st-panel">
        <h3>Coming up</h3>
        {events.length ? <ul className="bd-list">{events.map((post) => <li key={post.id}><small>{EVENT_TYPES[post.event_type] || 'Date'} · {dueLabel(post.event_date, today)}</small><strong>{post.title}</strong>{post.body && <p>{post.body}</p>}
            <div><button type="button" className="st-link" disabled={!loaded || planned(post)} onClick={() => addTask({ title: post.title, due: post.event_date, cat: 'chapter', pri: 'med' })}>{planned(post) ? 'In My Planner' : 'Add to My Planner'}</button></div></li>)}</ul>
          : <p className="st-muted">No dates yet.</p>}
      </section>
    </div>
  )
}

/* ── Team workspace ── */
function Team({ event }) {
  const [team, setTeam] = useState(undefined) // undefined while loading, null when not on a team
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({}) // { text } or { bad }

  const load = useCallback(() => loadTeam().then((found) => { setTeam(found); setMessage('') })
    .catch((error) => { console.error(error); setMessage("Your team didn't load. Check your connection and refresh the page.") }), [])
  useEffect(() => {
    load()
    // Teammates change things too, so catch up when the student comes back to the page.
    const refresh = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  async function act(name, args) {
    setBusy(true)
    try {
      await teamAction(name, args)
      await load()
      return true
    } catch (error) {
      console.error(error)
      setMessage(teamError(error))
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {message && <p className="st-error" role="alert">{message}</p>}
      {team === undefined && !message && <p className="st-muted">Loading your team...</p>}
      {note.bad && <p className="st-error" role="alert">{note.bad}</p>}
      {note.text && <p className="pf-pass" role="status">{note.text}</p>}
      {team === null && <StartTeam event={event} busy={busy} setBusy={setBusy} reload={load} setNote={setNote} />}
      {team && <TeamSpace event={event} team={team} busy={busy} act={act} reload={load} adding={{ busy, setBusy, reload: load, setNote }} />}
    </>
  )
}

const sizeOf = (event) => Number(String(event.team).split('-').at(-1)) || null

// What teammates get, in words that match their event.
function shared(event) {
  if (event.kind === 'project') {
    const project = PROJECTS[event.id]
    return [`Your ${project.name} becomes one shared file. Anyone can add to ${project.tabs.slice(0, 2).map(([, name]) => name.toLowerCase()).join(' and ')}, and everyone sees it.`, 'You get one to-do list, with names and dates.', 'You can judge each other with one tap.']
  }
  return ['You can judge each other with one tap, on the real score sheet.', 'You get one to-do list, with names and dates.']
}

function AddTeammate({ busy, setBusy, reload, setNote }) {
  const [code, setCode] = useState('')
  async function add(event) {
    event.preventDefault()
    setBusy(true)
    setNote({})
    try {
      const result = await call('team_up', { person_code: code })
      if (result.ok) { setCode(''); await reload(); setNote({ text: `You and ${result.name} are on the same team now.` }) } else setNote({ bad: chapterError({ message: result.reason }) })
    } catch (error) {
      console.error(error)
      setNote({ bad: chapterError(error) })
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="st-panel" onSubmit={add}>
      <h3>Add a teammate</h3>
      <p className="st-muted">Type the code from their My Team page. Only one of you has to do it.</p>
      <label className="st-label" htmlFor="mate-code">Your teammate&apos;s code</label>
      <input id="mate-code" className="st-input bd-code" maxLength={8} autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
      <button type="submit" className="btn btn-p" disabled={busy || code.replace(/[^a-z0-9]/gi, '').length !== 6}>Team up</button>
    </form>
  )
}

function StartTeam({ event, ...adding }) {
  return (
    <>
      <div className="st-grid two mt-start"><MyCode><p className="st-muted">Give it to your teammates. Whoever types it joins up with you.</p></MyCode><AddTeammate {...adding} /></div>
      <section className="st-panel"><h3>Once you team up</h3><ul className="st-facts">{shared(event).map((text) => <li key={text}>{text}</li>)}<li>Teammates never see your scores, private script, or AI chats.</li></ul></section>
    </>
  )
}

function TeamSpace({ event: mine, team, busy, act, reload, adding }) {
  const { user } = useAccount()
  const [title, setTitle] = useState('')
  const [who, setWho] = useState('')
  const [due, setDue] = useState('')
  const today = dayKey()
  const names = Object.fromEntries(team.members.map((member) => [member.id, member.id === user.id ? 'You' : member.name]))
  const done = team.tasks.filter((task) => task.done).length
  const limit = sizeOf(mine)

  async function add(event) {
    event.preventDefault()
    if (!title.trim()) return
    if (await act('add_team_task', { task_title: title.trim(), task_assignee: who || null, task_due: due || null })) { setTitle(''); setDue('') }
  }

  return (
    <div className="st-grid two">
      <section className="st-panel">
        <div className="st-session-top"><h3>Team tasks</h3><button type="button" className="st-link" onClick={reload}>Refresh</button></div>
        {team.tasks.length ? <p className="st-muted">{done} of {team.tasks.length} done</p> : <p className="st-muted">No tasks yet. Add the first one below.</p>}
        <ul className="bd-tasks">
          {team.tasks.map((task) => (
            <li key={task.id} className={task.done ? 'done' : ''}>
              <label><input type="checkbox" checked={task.done} disabled={busy} onChange={() => act('set_team_task_done', { task: task.id, is_done: !task.done })} />
                <span>{task.title}<small className={task.due && task.due < today && !task.done ? 'late' : ''}>{[names[task.assignee] || 'Anyone', task.due && !task.done && dueLabel(task.due, today)].filter(Boolean).join(' · ')}</small></span></label>
              <button type="button" className="st-link" disabled={busy} aria-label={`Delete ${task.title}`} onClick={() => act('delete_team_task', { task: task.id })}>Delete</button>
            </li>
          ))}
        </ul>
        <form onSubmit={add}>
          <label className="st-label" htmlFor="task-title">New task</label>
          <input id="task-title" className="st-input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="bd-row">
            <select className="st-input" aria-label="Who will do it" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Anyone</option>{team.members.map((member) => <option key={member.id} value={member.id}>{names[member.id]}</option>)}</select>
            <input className="st-input" type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-p" disabled={busy || !title.trim()}>Add task</button>
        </form>
      </section>
      <div>
        <section className="st-panel">
          <h3>{team.name}</h3>
          <ul className="bd-tasks">
            {team.members.map((member) => (
              <li key={member.id}><span>{member.name}{member.id === user.id && ' (you)'}</span>
                {member.id !== user.id && JUDGED_EVENTS.includes(mine.id) && <Link className="st-link" to={`/judge?tab=judge&code=${member.code}`}>Judge {member.name.split(' ')[0]}</Link>}
                {team.is_owner && member.id !== user.id && <button type="button" className="st-link" disabled={busy} onClick={() => window.confirm(`Remove ${member.name} from the team?`) && act('remove_teammate', { member: member.id })}>Remove</button>}</li>
            ))}
          </ul>
          {limit && team.members.length > limit && <p className="st-error">HOSA allows {limit} members in {mine.name}. You have {team.members.length}.</p>}
          {mine.kind === 'project' && <Link className="btn btn-p mt-open" to="/project">Open our {PROJECTS[mine.id].name}</Link>}
          <button type="button" className="st-link" disabled={busy} onClick={() => window.confirm(team.members.length === 1 ? 'Leave this team? You are the only member, so the to-do list will be deleted. Your project work stays with you.' : 'Leave this team? The project work stays with your teammates.') && act('leave_team')}>Leave team</button>
        </section>
        {(!limit || team.members.length < limit) && <AddTeammate {...adding} />}
        <MyCode><p className="st-muted">Teammates type it to join. A judge types it to score you.</p></MyCode>
      </div>
    </div>
  )
}
