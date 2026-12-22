import { useCallback, useEffect, useMemo, useState } from 'react'
import { useChapter } from '../../contexts/ChapterContext.jsx'
import { SQT1_EVENTS } from '../../data/events.js'
import { TRAINERS } from '../../data/trainers.js'
import { call, chapterError, isNotReady } from '../../lib/chapterApi.js'
import { dueLabel } from '../../lib/planner.js'
import { groupReadiness, MISSION_KINDS, weeklyMissions } from '../../lib/readiness.js'
import { addDays, dayKey } from '../../lib/studyEngine.js'

const eventName = (id) => SQT1_EVENTS.find((event) => event.id === id)?.name || id
const show = (value) => (value === null || value === undefined ? '--' : `${value}%`)

// Loads one officer list and runs changes to it.
function useList(name) {
  const [list, setList] = useState(null)
  const [state, setState] = useState({})
  const load = useCallback(() => call(name).then((found) => { setList(found); setState((current) => (current.off ? {} : current)) })
    .catch((error) => { console.error(error); setState({ error: chapterError(error), off: isNotReady(error) }) }), [name])
  useEffect(() => { load() }, [load])
  const run = async (action, args) => {
    setState({ busy: true })
    try { await call(action, args); await load(); setState({}); return true } catch (error) { console.error(error); setState({ error: chapterError(error) }); return false }
  }
  return { list, state, load, run }
}
const Waiting = ({ state }) => (state.off ? <section className="st-panel"><h3>One step left</h3><p className="st-muted">Mission Control turns on after the chapter&apos;s database update is finished.</p></section> : state.error ? <p className="st-error" role="alert">{state.error}</p> : <p className="st-muted" role="status">Loading...</p>)

/* ── Who is ready, by event ── */
export function Readiness() {
  const { list, state, load } = useList('officer_readiness')
  const today = dayKey()
  const groups = useMemo(() => (list ? groupReadiness(list, today) : []), [list, today])
  const help = groups.reduce((sum, group) => sum + group.help, 0)
  return (
    <>
      <ChapterCode />
      {!list ? <Waiting state={state} /> : (
        <section className="st-panel">
          <div className="st-session-top"><h3>Readiness board</h3><button type="button" className="st-link" onClick={load}>Refresh</button></div>
          <p className="st-muted">{groups.length ? `${help} of ${list.filter((row) => row.event_id).length} members could use a hand. Events that need the most help come first.` : 'Members show up here once they choose an event.'} Scores are estimates from practice, so use them to help people, not to rank them.</p>
          <div className="mc-events">
            {groups.map((group) => (
              <details key={group.id} className={`mc-event ${group.level}`}>
                <summary>
                  <div><strong>{group.name}</strong><small>{group.members.length} {group.members.length === 1 ? 'member' : 'members'}</small></div>
                  {group.isProject ? <div><b>{show(group.project)}</b><small>project done</small></div> : <div><b>{show(group.estimate)}</b><small>estimate now</small></div>}
                  <div><b>{show(group.isProject ? group.estimate : group.forecast)}</b><small>{group.isProject ? 'judged score' : 'by March 4'}</small></div>
                  <div><b>{show(group.mock)}</b><small>latest mock</small></div>
                  <em>{group.help ? `${group.help} to check on` : 'On track'}</em>
                </summary>
                <div className="of-table"><table>
                  <thead><tr><th>Member</th><th>{group.isProject ? 'Project' : 'Now'}</th><th>{group.isProject ? 'Judged' : 'March 4'}</th><th>Mock</th><th>Meetings</th></tr></thead>
                  <tbody>{group.members.map((member) => <tr key={member.id}><td><strong>{member.name}</strong><small>{member.concern || 'On track'}</small></td><td>{show(group.isProject ? member.project : member.estimate)}</td><td>{show(group.isProject ? member.estimate : member.forecast)}</td><td>{show(member.mock)}</td><td>{member.meetings}</td></tr>)}</tbody>
                </table></div>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function ChapterCode() {
  const { code, status, refresh } = useChapter()
  const [note, setNote] = useState('')
  if (status === 'off' || !code) return null
  async function renew() {
    if (!window.confirm('Make a new chapter code? The old code stops working, but everyone who already joined stays in.')) return
    try { await call('officer_new_chapter_code'); await refresh(); setNote('New code ready.') } catch (error) { console.error(error); setNote(chapterError(error)) }
  }
  return (
    <section className="st-panel mc-code">
      <div><h3>Chapter code</h3><p className="st-muted">Members type this once to unlock team features. Share it at a meeting or in your group chat, not in public. {note}</p></div>
      <p className="bd-code">{code}</p>
      <div className="st-actions"><button type="button" className="btn btn-o" onClick={() => navigator.clipboard.writeText(code).then(() => setNote('Copied.'))}>Copy</button><button type="button" className="st-link" onClick={renew}>Make a new code</button></div>
    </section>
  )
}

/* ── Attendance ── */
export function Meetings() {
  const { list, state, load, run } = useList('officer_meetings')
  const [title, setTitle] = useState('Chapter meeting')
  const [minutes, setMinutes] = useState(30)
  const open = list?.filter((meeting) => meeting.open) || []
  const isOpen = open.length > 0
  useEffect(() => {
    if (!isOpen) return undefined
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load() }, 5000)
    return () => clearInterval(timer)
  }, [isOpen, load])
  if (!list) return <Waiting state={state} />
  return (
    <div className="st-grid two">
      <section className="st-panel">
        {open.map((meeting) => (
          <div className="mc-live" key={meeting.id}>
            <span>{meeting.title} check-in</span><strong>{meeting.code}</strong>
            <span>{meeting.names.length} checked in. Members type this on their home screen.</span>
            <button type="button" className="st-link" onClick={() => run('officer_close_meeting', { meeting: meeting.id })}>Close check-in</button>
            <ul className="mc-names">{meeting.names.map((name, index) => <li key={name + index}>{name}</li>)}</ul>
          </div>
        ))}
        <h3>Past meetings</h3>
        {list.filter((meeting) => !meeting.open).map((meeting) => <details className="pj-guide" key={meeting.id}><summary>{meeting.title}, {new Date(meeting.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: {meeting.names.length} came</summary><ul className="mc-names">{meeting.names.map((name, index) => <li key={name + index}>{name}</li>)}</ul></details>)}
        {!list.some((meeting) => !meeting.open) && <p className="st-muted">None yet.</p>}
      </section>
      <form className="st-panel" onSubmit={(e) => { e.preventDefault(); run('officer_open_meeting', { meeting_title: title, minutes }) }}>
        <h3>Start check-in</h3>
        <label className="st-label" htmlFor="mc-title">Meeting name</label>
        <input id="mc-title" className="st-input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="st-label" htmlFor="mc-minutes">Close it after</label>
        <select id="mc-minutes" className="st-input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[10, 15, 30, 60, 120].map((value) => <option key={value} value={value}>{value} minutes</option>)}</select>
        {state.error && <p className="st-error" role="alert">{state.error}</p>}
        <button type="submit" className="btn btn-p" disabled={state.busy || !title.trim()}>Show the code</button>
        <p className="st-muted">Show the code on the projector. It closes by itself, so nobody can check in from home later.</p>
      </form>
    </div>
  )
}

/* ── Weekly missions ── */
export function Missions() {
  const { list, state, load, run } = useList('officer_missions')
  const readiness = useList('officer_readiness')
  const today = dayKey()
  const [form, setForm] = useState({ event: '', link: 'session', title: MISSION_KINDS[0][1], due: addDays(today, 7) })
  const [filling, setFilling] = useState('')
  if (!list) return <Waiting state={state} />
  const kinds = [...MISSION_KINDS, ...TRAINERS.map(([id, name]) => [`lab:${id}`, `Practice with ${name}`])]
  const current = list.filter((mission) => mission.due >= today)
  const old = list.filter((mission) => mission.due < today).slice(0, 12)
  const events = [...new Set((readiness.list || []).map((row) => row.event_id).filter(Boolean))].filter((id) => !current.some((mission) => mission.event_id === id))

  async function fill() {
    const plan = weeklyMissions(events, today)
    if (!window.confirm(`Add ${plan.length} missions, one for each event that doesn't have one, due in a week?`)) return
    for (const [index, mission] of plan.entries()) {
      setFilling(`Adding ${index + 1} of ${plan.length}...`)
      try { await call('officer_add_mission', { for_event: mission.event_id, mission_title: mission.title, mission_link: mission.link, mission_due: mission.due }) } catch (error) { console.error(error); setFilling(''); break }
    }
    setFilling('')
    load()
  }
  const row = (mission) => (
    <li key={mission.id}>
      <span>{mission.title}<small>{mission.event_id ? eventName(mission.event_id) : 'Everyone'} · {dueLabel(mission.due, today).replace('Overdue: ', 'Ended ')} · {mission.done} of {mission.assigned} done</small><div className="st-bar"><span style={{ width: `${mission.assigned ? (mission.done / mission.assigned) * 100 : 0}%` }} /></div></span>
      <button type="button" className="st-link" disabled={state.busy} aria-label={`Delete ${mission.title}`} onClick={() => window.confirm(`Delete "${mission.title}"? It disappears from members' planners.`) && run('officer_delete_mission', { mission: mission.id })}>Delete</button>
    </li>
  )
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <div className="st-session-top"><h3>This week&apos;s missions</h3><button type="button" className="st-link" onClick={load}>Refresh</button></div>
        {current.length ? <ul className="bd-tasks">{current.map(row)}</ul> : <p className="st-muted">None yet. Missions show up on each member&apos;s home screen and planner, and check themselves off when the work is done.</p>}
        {events.length > 0 && <button type="button" className="btn btn-p" disabled={Boolean(filling)} onClick={fill}>{filling || `Fill in ${events.length} ${events.length === 1 ? 'event' : 'events'} for me`}</button>}
        {old.length > 0 && <details className="pj-guide"><summary>Past missions</summary><ul className="bd-tasks">{old.map(row)}</ul></details>}
      </section>
      <form className="st-panel" onSubmit={(e) => { e.preventDefault(); run('officer_add_mission', { for_event: form.event, mission_title: form.title.trim(), mission_link: form.link, mission_due: form.due }) }}>
        <h3>New mission</h3>
        <label className="st-label">For<select className="st-input" value={form.event} onChange={(e) => setForm({ ...form, event: e.target.value })}><option value="">Everyone</option>{SQT1_EVENTS.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label>
        <label className="st-label">Activity<select className="st-input" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value, title: kinds.find(([id]) => id === e.target.value)[1] })}>{kinds.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label className="st-label">What members see<input className="st-input" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="st-label">Due<input type="date" className="st-input" min={today} required value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
        {state.error && <p className="st-error" role="alert">{state.error}</p>}
        <button type="submit" className="btn btn-p" disabled={state.busy || !form.title.trim()}>Assign mission</button>
      </form>
    </div>
  )
}
