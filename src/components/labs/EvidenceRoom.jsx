import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FORENSIC_CASES } from '../../data/forensicCases.js'
import { shuffle } from '../../lib/studyEngine.js'
import { Done } from './shared.jsx'

export default function EvidenceRoom({ onFinish, onExit }) {
  const [file, setFile] = useState(null)
  if (!file) {
    return (
      <div className="st-panel lb-round">
        <div className="st-session-top"><div className="ph-eye">Evidence Room</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <h2>Choose a case</h2>
        <p className="st-muted">Decide what each clue really proves, then name the time, cause, and manner of death. Some clues are there to fool you.</p>
        <div className="st-topics">{FORENSIC_CASES.map((item) => <button type="button" key={item.id} onClick={() => setFile(item)}><span>{item.title}</span><small>{item.evidence.length} pieces of evidence</small></button>)}</div>
      </div>
    )
  }
  return <CaseFile key={file.id} file={file} onFinish={onFinish} onExit={() => setFile(null)} />
}

function CaseFile({ file, onFinish, onExit }) {
  const [open, setOpen] = useState(0)
  const [tags, setTags] = useState({}) // clue index -> suspect index, or 'none'
  const [facts, setFacts] = useState({})
  const [who, setWho] = useState(null)
  const [done, setDone] = useState(null)
  const [startedAt] = useState(() => Date.now())
  const [choices] = useState(() => Object.fromEntries(Object.entries(file.facts).map(([key, list]) => [key, shuffle(list)])))
  const clue = file.evidence[open]
  const tagged = Object.keys(tags).length
  const ready = tagged === file.evidence.length && who !== null && Object.keys(facts).length === 3
  const isRight = (index) => tags[index] === (file.evidence[index].points ?? 'none')

  function close() {
    const clues = file.evidence.filter((_, index) => isRight(index)).length
    const known = Object.keys(file.facts).filter((key) => facts[key] === file.facts[key][0]).length
    const total = file.evidence.length + 3 + 3
    const score = clues + known + (who === file.culprit ? 3 : 0)
    onFinish(score, total, Math.round((Date.now() - startedAt) / 1000))
    setDone({ score, total })
  }

  if (done) {
    return (
      <Done title={file.title} done={done.score} total={done.total} note={who === file.culprit ? 'You reached the right conclusion.' : `The evidence points to: ${file.suspects[file.culprit]}.`} onAgain={onExit} onExit={onExit}>
        <ul className="st-list">
          {Object.entries(file.facts).map(([key, list]) => <li key={key}><strong>{key[0].toUpperCase() + key.slice(1)} of death</strong><span className="st-right-text">{list[0]}</span>{facts[key] !== list[0] && <span className="st-wrong-text">You said: {facts[key]}</span>}</li>)}
          {file.evidence.map((item, index) => <li key={item.name}><strong>{isRight(index) ? '✓' : '✕'} {item.name}</strong><span>{item.why}</span></li>)}
        </ul>
        <p className="st-muted">At States you TYPE a conclusion in 40 minutes. Write this case up now, then score it in <Link to="/judge">Judge Mode</Link>.</p>
      </Done>
    )
  }
  return (
    <div className="lb-case">
      <div className="st-session-top"><div><div className="ph-eye">Evidence Room</div><h2>{file.title}</h2></div><button type="button" className="st-link" onClick={onExit}>Leave case</button></div>
      <p className="lb-story">{file.story}</p>
      <div className="lb-board">
        <div className="lb-clues">{file.evidence.map((item, index) => <button type="button" key={item.name} aria-pressed={open === index} className={tags[index] !== undefined ? 'tagged' : ''} onClick={() => setOpen(index)}><small>{index + 1}</small>{item.name}</button>)}</div>
        <div className="lb-clue">
          <h3>{clue.name}</h3><p>{clue.detail}</p>
          <p className="st-label">What does this point to?</p>
          <div className="lb-choices">{[...file.suspects.map((name, index) => [index, name]), ['none', 'Proves nothing about who']].map(([id, name]) => <button type="button" key={id} aria-pressed={tags[open] === id} onClick={() => { setTags({ ...tags, [open]: id }); const next = file.evidence.findIndex((_, index) => index !== open && tags[index] === undefined); if (next >= 0) setOpen(next) }}>{name}</button>)}</div>
        </div>
      </div>
      <section className="st-panel">
        <h3>Your conclusion</h3>
        <div className="pf-form">
          {Object.entries(choices).map(([key, list]) => <label key={key}>{key[0].toUpperCase() + key.slice(1)} of death<select className="st-input" value={facts[key] || ''} onChange={(e) => setFacts({ ...facts, [key]: e.target.value })}><option value="" disabled>Choose</option>{list.map((text) => <option key={text}>{text}</option>)}</select></label>)}
          <label>Who is responsible?<select className="st-input" value={who ?? ''} onChange={(e) => setWho(Number(e.target.value))}><option value="" disabled>Choose</option>{file.suspects.map((name, index) => <option key={name} value={index}>{name}</option>)}</select></label>
        </div>
        <button type="button" className="btn btn-p" disabled={!ready} onClick={close}>{ready ? 'Close the case' : tagged < file.evidence.length ? `${file.evidence.length - tagged} clues left to sort` : 'Finish your conclusion'}</button>
      </section>
    </div>
  )
}
