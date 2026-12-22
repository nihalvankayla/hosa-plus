import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import ActivityLog from '../components/project/ActivityLog.jsx'
import DataLab from '../components/project/DataLab.jsx'
import Interviews from '../components/project/Interviews.jsx'
import LetterLab from '../components/project/LetterLab.jsx'
import { Salary, Savings } from '../components/project/Money.jsx'
import Portfolio from '../components/project/Portfolio.jsx'
import Posts from '../components/project/Posts.jsx'
import RuleCheck from '../components/project/RuleCheck.jsx'
import Sides from '../components/project/Sides.jsx'
import Storyboard from '../components/project/Storyboard.jsx'
import Talk from '../components/project/Talk.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { PROJECTS } from '../data/projects.js'
import { call, chapterError } from '../lib/chapterApi.js'
import { checkPortfolio, measureArial } from '../lib/portfolioCheck.js'
import { projectState } from '../lib/project.js'

export default function Project() {
  const { event } = useStudy()
  return event.kind === 'project' ? <Builder event={event} project={PROJECTS[event.id]} /> : <Navigate to="/dashboard" replace />
}

function Builder({ event, project }) {
  const { today, stats } = useStudy()
  const [params, setParams] = useSearchParams()
  const tab = project.tabs.some(([id]) => id === params.get('tab')) ? params.get('tab') : project.tabs[0][0]
  const [space, setSpace] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => call('project_space').then((found) => { setSpace(found); setError('') }).catch((problem) => { console.error(problem); setError(chapterError(problem)) }), [])
  useEffect(() => {
    load()
    const refresh = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])
  // Keeps the page's copy current after a tool saves, without loading everything again.
  const patch = useCallback((key, body) => setSpace((current) => (current && current.sections[key]?.body !== body ? { ...current, sections: { ...current.sections, [key]: { ...current.sections[key], body } } } : current)), [])
  const check = useMemo(() => space && project.sections && checkPortfolio(project, space.sections, space.log, measureArial), [project, space])
  const state = useMemo(() => space && projectState({ event, project, space, stats, measure: measureArial }), [event, project, space, stats])
  const open = (id, more) => setParams({ tab: id, ...more }, { replace: true })
  const props = { event, project, space, patch, reload: load }

  return (
    <div id="v-project" className="view active st">
      <div className="ph"><div><div className="ph-eye">{event.name}{space?.team ? ` · ${space.team}` : ''}</div><h1 className="ph-title">{project.name}</h1><div className="ph-sub">{project.line}</div></div></div>
      {state && (
        <section className="pb-status">
          <div className="pb-track"><i style={{ width: `${state.percent}%` }} /></div>
          <strong>{state.percent}% done</strong>
          {state.next ? <p>Next: {state.next.id === tab ? <b>{state.next.title}</b> : <button type="button" className="st-link" onClick={() => open(state.next.id)}>{state.next.title}</button>} <span>{state.next.why}</span></p> : <p>Everything here is done. Keep rehearsing.</p>}
        </section>
      )}
      <div className="st-tabs" role="tablist" aria-label={project.name}>
        {project.tabs.map(([id, name], index) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => open(id)}>{state?.tabs[index].share >= 1 ? '✓ ' : ''}{name}</button>)}
      </div>
      {error && <p className="st-error" role="alert">{error} <button type="button" className="st-link" onClick={load}>Try again</button></p>}
      {!space && !error && <p className="st-muted" role="status">Loading your work...</p>}
      {/* Stays open in the background so pasted survey answers aren't lost when switching tabs. */}
      {project.tabs.some(([id]) => id === 'charts') && <div hidden={tab !== 'charts'}><DataLab /></div>}
      {space && (
        <>
          {tab === 'log' && <ActivityLog {...props} today={today} />}
          {tab === 'build' && <Portfolio event={event} spec={project} space={space} check={check} reload={load} />}
          {['spot', 'trailer', 'show'].includes(tab) && <Storyboard key={tab} tab={tab} {...props} />}
          {tab === 'posts' && <Posts {...props} />}
          {tab === 'savings' && <Savings {...props} />}
          {tab === 'pay' && <Salary {...props} />}
          {tab === 'interviews' && <Interviews {...props} />}
          {tab === 'sides' && <Sides {...props} />}
          {tab === 'letter' && <LetterLab {...props} />}
          {tab === 'talk' && <Talk {...props} />}
          {tab === 'check' && <RuleCheck event={event} spec={project} check={check} onOpen={(key) => open('build', { s: key })} />}
          {event.team && !space.team && <p className="st-muted">You&apos;re working alone right now. <Link className="st-link" to="/collaborators">Add your teammates</Link> and this work becomes everyone&apos;s.</p>}
        </>
      )}
    </div>
  )
}
