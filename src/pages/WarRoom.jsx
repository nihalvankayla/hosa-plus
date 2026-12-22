import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DataLab from '../components/warroom/DataLab.jsx'
import Evidence from '../components/warroom/Evidence.jsx'
import Portfolio from '../components/warroom/Portfolio.jsx'
import RuleCheck from '../components/warroom/RuleCheck.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { PORTFOLIOS } from '../data/portfolios.js'
import { call, chapterError, isNotReady } from '../lib/chapterApi.js'
import { COMPETITION } from '../lib/competition.js'
import { checkPortfolio, measureArial } from '../lib/portfolioCheck.js'
import { daysBetween } from '../lib/studyEngine.js'

export default function WarRoom() {
  const { event } = useStudy()
  if (event.kind !== 'project') {
    return (
      <Page>
        <section className="st-panel"><h2>This room is for project events</h2><p className="st-muted">Teams use it to log activities, turn surveys into charts, and build the portfolio or poster judges read. Your event, {event.name}, has a written test, so your best practice is in the Event Lab.</p><Link className="btn btn-p" to="/lab">Open Event Lab</Link></section>
        <DataLab />
      </Page>
    )
  }
  return <Room event={event} />
}

const TABS = [['evidence', 'Evidence'], ['portfolio', 'Portfolio'], ['data', 'Data Lab'], ['rules', 'Rule Check']]
const NAMES = { slides: 'Outline', poster: 'Poster', notes: 'Planner' }

function Room({ event }) {
  const { today, stats } = useStudy()
  const spec = PORTFOLIOS[event.id]
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'evidence'
  const [space, setSpace] = useState(null)
  const [problem, setProblem] = useState(null)
  const load = useCallback(() => call('project_space').then((found) => { setSpace(found); setProblem(null) }).catch((error) => { console.error(error); setProblem(error) }), [])
  useEffect(() => {
    load()
    const refresh = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  const check = useMemo(() => space && checkPortfolio(spec, space.sections, space.log, measureArial), [space, spec])
  const totals = space && { people: space.log.reduce((sum, item) => sum + item.people, 0), hours: space.log.reduce((sum, item) => sum + Number(item.hours), 0) }
  const confirmed = stats.checks[`rules:${event.id}`]?.done.length || 0
  const waiting = problem ? (isNotReady(problem)
    ? <section className="st-panel"><h3>Almost ready</h3><p className="st-muted">Shared team work will switch on once the chapter&apos;s database update is finished. Data Lab and Rule Check work now.</p></section>
    : <p className="st-error" role="alert">{chapterError(problem)} <button type="button" className="st-link" onClick={load}>Try again</button></p>)
    : <p className="st-muted" role="status">Loading your project...</p>

  return (
    <Page note={space?.team ? `${event.name} · Team ${space.team}` : event.name}>
      <section className="wr-strip" aria-label="Project at a glance">
        <div><strong>{space ? totals.people.toLocaleString() : '--'}</strong><span>people reached</span></div>
        <div><strong>{space ? totals.hours.toLocaleString() : '--'}</strong><span>hours of work</span></div>
        <div><strong>{check ? `${check.done}/${spec.sections.length}` : '--'}</strong><span>sections written</span></div>
        <div><strong>{confirmed}/{spec.confirm.length}</strong><span>rules confirmed</span></div>
        <div><strong>{Math.max(0, daysBetween(today, COMPETITION.start))}</strong><span>days to go</span></div>
      </section>
      <div className="st-tabs" role="tablist" aria-label="Team War Room">
        {TABS.map(([id, name]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setParams({ tab: id }, { replace: true })}>{id === 'portfolio' ? NAMES[spec.format] || name : name}</button>)}
      </div>
      {tab === 'evidence' && (space ? <Evidence log={space.log} today={today} reload={load} /> : waiting)}
      {tab === 'portfolio' && (space ? <Portfolio event={event} spec={spec} space={space} check={check} reload={load} /> : waiting)}
      {/* Stays open in the background so pasted survey answers aren't lost when switching tabs. */}
      <div hidden={tab !== 'data'}><DataLab /></div>
      {tab === 'rules' && <RuleCheck event={event} spec={spec} check={check} onOpen={(key) => setParams({ tab: 'portfolio', s: key })} />}
      {space && !space.team && event.team && tab !== 'data' && <p className="st-muted">You&apos;re working alone right now. <Link className="st-link" to="/collaborators">Start or join your team</Link> to share this with teammates. Your work comes with you.</p>}
    </Page>
  )
}

function Page({ note, children }) {
  return <div id="v-warroom" className="view active st"><div className="ph"><div><div className="ph-eye">{note || 'Team & chapter'}</div><h1 className="ph-title">Team War Room</h1></div></div>{children}</div>
}
