import { useCallback, useEffect, useState } from 'react'
import CheckIn from '../components/CheckIn.jsx'
import { JoinChapter } from '../components/MembersOnly.jsx'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useChapter } from '../contexts/ChapterContext.jsx'
import { EVENT_TYPES, loadPosts, loadTeam, sortEvents, sortNotes, teamAction, teamError } from '../lib/chapter.js'
import { dueLabel } from '../lib/planner.js'
import { dayKey } from '../lib/studyEngine.js'

export default function Collaborators() {
  const { event } = useAccount()
  const { status } = useChapter()
  return (
    <div id="v-collaborators" className="view active st">
      <div className="ph"><div><div className="ph-eye">Collaborators</div><h1 className="ph-title">Your chapter{event.team ? ' and team' : ''}</h1></div></div>
      {status === 'visitor' ? <JoinChapter what="chapter news, dates, teams, and meeting check-in" /> : (
        <>
          <CheckIn />
          {event.team && <Team event={event} />}
          <ChapterBoard />
        </>
      )}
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
      {team === null && <StartTeam event={event} busy={busy} act={act} />}
      {team && <TeamSpace team={team} busy={busy} act={act} reload={load} />}
    </>
  )
}

function StartTeam({ event, busy, act }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  return (
    <>
      <div className="st-grid two">
        <form className="st-panel" onSubmit={(e) => { e.preventDefault(); act('create_team', { team_name: name.trim() }) }}>
          <h3>Start a team</h3>
          <p className="st-muted">One person starts it, then shares the code. {event.team !== true && `${event.name} teams have ${event.team} members.`}</p>
          <label className="st-label" htmlFor="team-name">Team name</label>
          <input id="team-name" className="st-input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-p" disabled={busy || !name.trim()}>Start team</button>
        </form>
        <form className="st-panel" onSubmit={(e) => { e.preventDefault(); act('join_team', { team_code: code }) }}>
          <h3>Join a team</h3>
          <p className="st-muted">Ask your teammate for the 8-character code.</p>
          <label className="st-label" htmlFor="team-code">Team code</label>
          <input id="team-code" className="st-input bd-code" maxLength={12} autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn btn-p" disabled={busy || code.replace(/[^a-z0-9]/gi, '').length !== 8}>Join team</button>
        </form>
      </div>
      <p className="st-muted">Teammates see your name and the team&apos;s task list. They can&apos;t see your scores, drafts, or AI chats.</p>
    </>
  )
}

function TeamSpace({ team, busy, act, reload }) {
  const { user } = useAccount()
  const [title, setTitle] = useState('')
  const [who, setWho] = useState('')
  const [due, setDue] = useState('')
  const [copied, setCopied] = useState(false)
  const today = dayKey()
  const names = Object.fromEntries(team.members.map((member) => [member.id, member.id === user.id ? 'You' : member.name]))
  const done = team.tasks.filter((task) => task.done).length

  async function add(event) {
    event.preventDefault()
    if (!title.trim()) return
    if (await act('add_team_task', { task_title: title.trim(), task_assignee: who || null, task_due: due || null })) { setTitle(''); setDue('') }
  }

  async function copy() {
    await navigator.clipboard.writeText(team.code)
    setCopied(true)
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
      <section className="st-panel">
        <h3>{team.name}</h3>
        <ul className="bd-tasks">
          {team.members.map((member) => (
            <li key={member.id}><span>{member.name}{member.id === user.id && ' (you)'}</span>
              {team.is_owner && member.id !== user.id && <button type="button" className="st-link" disabled={busy} onClick={() => window.confirm(`Remove ${member.name} from the team?`) && act('remove_teammate', { member: member.id })}>Remove</button>}</li>
          ))}
        </ul>
        <p className="st-label">Team code</p>
        <p className="bd-code">{team.code.slice(0, 4)}-{team.code.slice(4)}</p>
        <p className="st-muted">Share this only with your teammates.</p>
        <div className="st-actions">
          <button type="button" className="btn btn-o" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
          <button type="button" className="btn btn-o" disabled={busy} onClick={() => window.confirm(team.members.length === 1 ? 'Leave this team? You are the only member, so the team and its tasks will be deleted.' : 'Leave this team?') && act('leave_team')}>Leave team</button>
        </div>
      </section>
    </div>
  )
}
