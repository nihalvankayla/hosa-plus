import { useAccount } from '../../contexts/AccountContext.jsx'
import { SQT1_EVENTS } from '../../data/events.js'
import { toolsFor } from '../../data/tools.js'
import { trainersFor } from '../../data/trainers.js'

const SAME = ['/dashboard', '/coach', '/planner', '/study', '/testing', '/study-plan', '/analytics', '/arena', '/help', '/collaborators', '/mock'] // everyone's basics

// What each event gets, so officers can answer "what does the app do for me?" and try it themselves.
export default function EventTools() {
  const { event: current, setPreview } = useAccount()
  const row = (event) => {
    const names = toolsFor(event).filter((tool) => !SAME.includes(tool.path)).flatMap((tool) => (tool.path === '/lab' ? trainersFor(event.id).map(([, name]) => name) : [tool.name]))
    return (
      <li key={event.id}>
        <div><strong>{event.name}</strong><span>{names.length ? names.join(' · ') : 'Study Suite and practice tests only'}</span></div>
        <button type="button" className="st-link" disabled={event.id === current.id} onClick={() => setPreview(event.id)}>{event.id === current.id ? 'You\'re here' : 'Try it'}</button>
      </li>
    )
  }
  const group = (title, list) => <section className="st-panel"><h3>{title}</h3><ul className="et-list">{list.map(row)}</ul></section>
  return (
    <>
      <p className="st-muted">Members only see tools made for their event. Press &quot;Try it&quot; to use the app the way that event sees it, then switch back.</p>
      {group('Project events', SQT1_EVENTS.filter((event) => event.kind === 'project'))}
      {group('Test events', SQT1_EVENTS.filter((event) => event.kind !== 'project'))}
    </>
  )
}
