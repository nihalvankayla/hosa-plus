import { useEffect, useState } from 'react'
import { useStudy } from '../contexts/StudyContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { loadSkills } from '../data/skills.js'
import Study from './Study.jsx'

const PROJECTS = SQT1_EVENTS.filter((event) => event.kind === 'project')

// Students in a presentation event work here. Everyone else can look through the guides.
export default function Presentation() {
  const { event } = useStudy()
  return event.kind === 'project' ? <Study suite="presentation" /> : <Guides mine={event} />
}

function Guides({ mine }) {
  const [id, setId] = useState(PROJECTS[0].id)
  const event = PROJECTS.find((item) => item.id === id)
  return (
    <div id="v-presentation" className="view active st">
      <div className="ph"><div><div className="ph-eye">Presentation Suite</div><h1 className="ph-title">Presentation event guides</h1></div></div>
      <section className="st-panel">
        <p>Your event, {mine.name}, has a written test, so you don&apos;t have a project to track here. You can still look through any presentation event to help a friend or your chapter.</p>
        <label className="st-label" htmlFor="guide-event">Event</label>
        <select id="guide-event" className="st-input" value={id} onChange={(e) => setId(e.target.value)}>
          {PROJECTS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </section>
      <Guide key={id} event={event} />
    </div>
  )
}

function Guide({ event }) {
  const [guide, setGuide] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    loadSkills(event.id).then((found) => alive && setGuide(found)).catch(() => alive && setFailed(true))
    return () => { alive = false }
  }, [event])

  if (failed) return <p className="st-error" role="alert">This guide didn&apos;t load. Refresh the page to try again.</p>
  if (!guide) return <p className="st-muted">Loading...</p>
  return (
    <>
      <section className="st-panel">
        <h3>How it&apos;s judged</h3>
        {event.topic && <p><strong>This year&apos;s topic:</strong> {event.topic}</p>}
        <ul className="st-facts">
          <li><strong>{event.team ? `Team of ${event.team}` : 'Individual event'}</strong></li>
          {event.rounds.map((round) => <li key={round}>{round}</li>)}
        </ul>
        <p className="st-muted"><a href={event.guide} target="_blank" rel="noreferrer">Read the official 2026-27 guidelines (PDF)</a></p>
      </section>
      <section className="st-panel">
        <h3>Project plan and rehearsals</h3>
        {guide.activities.map((item) => <details className="pj-guide" key={item.id}><summary>{item.name}</summary><ul>{item.steps.map((step) => <li key={step}>{step}</li>)}</ul></details>)}
      </section>
      <section className="st-panel">
        <h3>What judges look for</h3>
        {guide.rubrics.map(([name, items]) => <details className="pj-guide" key={name}><summary>{name}</summary><ul>{items.map(([item, look]) => <li key={item}><strong>{item}:</strong> {look}</li>)}</ul></details>)}
      </section>
    </>
  )
}
