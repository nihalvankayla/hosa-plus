import { useState } from 'react'
import { ANGLES } from '../../data/starters.js'
import { EMPTY, sidesState } from '../../lib/project.js'
import { shuffle } from '../../lib/studyEngine.js'
import { listTools, SaveNote } from './shared.jsx'
import { useSection } from './useSection.js'

const NAMES = { for: 'Yes, they should advertise', against: 'No, they should not' }

export default function Sides({ event, space, patch }) {
  const [data, save, state] = useSection('sides', EMPTY.sides, space, patch)
  const [drill, setDrill] = useState(null)
  const list = listTools(data.points, (points) => save({ ...data, points }))
  const { mine, other, strong, answered } = sidesState(data)
  const against = data.stance === 'for' ? 'against' : 'for'
  if (!data.stance) {
    return (
      <section className="st-panel">
        <h3>{event.topic}</h3>
        <p className="st-muted">Pick the side you&apos;ll argue. You can switch later, and your notes for both sides stay.</p>
        <div className="lb-choices">{Object.entries(NAMES).map(([id, name]) => <button type="button" key={id} onClick={() => save({ ...data, stance: id })}>{name}</button>)}</div>
        <SaveNote state={state} />
      </section>
    )
  }
  if (drill) return <Drill points={drill} onClose={() => setDrill(null)} />
  const card = (point) => {
    const index = data.points.indexOf(point)
    const isMine = point.side === data.stance
    return (
      <li key={point.id} className="st-panel pb-point">
        <label className="st-label">{isMine ? 'My point' : 'What they would say'}<textarea className="st-input" rows={2} maxLength={400} value={point.claim || ''} onChange={(e) => list.set(index, { claim: e.target.value })} /></label>
        {isMine ? (
          <><label className="st-label">Proof<textarea className="st-input" rows={2} maxLength={600} placeholder="A number, study, or example" value={point.evidence || ''} onChange={(e) => list.set(index, { evidence: e.target.value })} /></label>
            <label className="st-label">Source<input className="st-input" maxLength={300} value={point.source || ''} onChange={(e) => list.set(index, { source: e.target.value })} /></label>
            {point.claim?.trim() && !(point.evidence?.trim() && point.source?.trim()) && <p className="pb-warn">{point.evidence?.trim() ? 'Where does this come from?' : 'This is only an opinion until you add proof.'}</p>}</>
        ) : <label className="st-label">My answer<textarea className="st-input" rows={2} maxLength={600} value={point.answer || ''} onChange={(e) => list.set(index, { answer: e.target.value })} /></label>}
        <button type="button" className="st-link" onClick={() => list.remove(index)}>Delete</button>
      </li>
    )
  }
  const ready = other.filter((point) => point.claim?.trim())
  return (
    <>
      <section className="st-panel pb-head"><div><h3>{event.topic}</h3><p className="st-muted">You say: <strong>{NAMES[data.stance]}</strong>. {strong} of 3 points have proof, and {answered} of 3 objections have an answer. <button type="button" className="st-link" onClick={() => save({ ...data, stance: against })}>Switch sides</button></p></div><button type="button" className="btn btn-p" disabled={!ready.length} onClick={() => setDrill(shuffle(ready))}>Debate me</button></section>
      <div className="pb-sides">
        <div><h3>My side</h3><ul>{mine.map(card)}</ul><button type="button" className="btn btn-o" disabled={mine.length >= 8} onClick={() => list.add({ side: data.stance, claim: '', evidence: '', source: '' })}>Add my point</button></div>
        <div><h3>The other side</h3><ul>{other.map(card)}</ul><button type="button" className="btn btn-o" disabled={other.length >= 8} onClick={() => list.add({ side: against, claim: '', answer: '' })}>Add an objection</button></div>
      </div>
      <SaveNote state={state} />
      <details className="st-panel pj-guide"><summary>Stuck? Questions that lead to good points</summary><p>Look up an answer to one, then decide which side it helps.</p><ul>{ANGLES.map((angle) => <li key={angle}>{angle}</li>)}</ul></details>
    </>
  )
}

// Hear an objection and answer it out loud before seeing your notes.
function Drill({ points, onClose }) {
  const [at, setAt] = useState(0)
  const [shown, setShown] = useState(false)
  const point = points[at]
  return (
    <section className="st-panel st-session">
      <div className="st-session-top"><div className="ph-eye">Objection {at + 1} of {points.length}</div><button type="button" className="st-link" onClick={onClose}>Exit</button></div>
      <h2>&quot;{point.claim}&quot;</h2>
      {shown ? <p className="st-answer">{point.answer?.trim() || 'You haven\'t written an answer to this one yet. That\'s the one a judge will find.'}</p> : <p className="st-muted">Answer out loud. Start with what&apos;s fair about it, then say why your side is still stronger.</p>}
      <div className="st-actions">{!shown && <button type="button" className="btn btn-p" onClick={() => setShown(true)}>Show my answer</button>}<button type="button" className="btn btn-o" onClick={() => { if (at + 1 < points.length) { setAt(at + 1); setShown(false) } else onClose() }}>{at + 1 < points.length ? 'Next' : 'Done'}</button></div>
    </section>
  )
}
