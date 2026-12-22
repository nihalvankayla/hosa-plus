import { useState } from 'react'
import { OBJECTIVES } from '../../data/interviewQuestions.js'
import { EMPTY, interviewState, openingFacts } from '../../lib/project.js'
import { countWords } from '../../lib/paginate.js'
import { listTools, SaveNote } from './shared.jsx'
import { useSection } from './useSection.js'

const covers = (person) => { const count = Object.values(person.notes || {}).filter((note) => countWords(note) >= 5).length; return `${count} ${count === 1 ? 'answer' : 'answers'}` }
const ROLES = ['Family physician', 'Medical student', 'Retired family physician']

export default function Interviews({ space, patch }) {
  const [data, save, state] = useSection('interviews', EMPTY.interviews, space, patch)
  const [openId, setOpenId] = useState(null)
  const list = listTools(data.people, (people) => save({ ...data, people }))
  const index = data.people.findIndex((person) => person.id === openId)
  const { covered, problems } = interviewState(data)
  const facts = openingFacts(data)
  if (index >= 0) return <Interview person={data.people[index]} state={state} onChange={(part) => list.set(index, part)} onClose={() => setOpenId(null)} />
  const peers = (key) => (event) => save({ ...data, peers: { ...data.peers, [key]: event.target.value } })
  return (
    <div className="st-grid two">
      <div>
        <section className="st-panel">
          <h3>Your interviews</h3>
          <p className="st-muted">Open one to see questions for each thing judges score. Take notes right here while you talk.</p>
          <div className="pb-people">{data.people.map((person, at) => <div key={person.id}><button type="button" onClick={() => setOpenId(person.id)}><strong>{person.name || 'New interview'}</strong><span>{person.role}{person.date && ` · ${new Date(`${person.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`}</span><em>{covers(person)}</em></button><button type="button" className="st-link" onClick={() => window.confirm(`Delete the interview with ${person.name || 'this person'} and its notes?`) && list.remove(at)}>Delete</button></div>)}</div>
          <button type="button" className={data.people.length ? 'btn btn-o' : 'btn btn-p'} disabled={data.people.length >= 6} onClick={() => list.add({ name: '', role: data.people.length ? ROLES[1] : ROLES[0], date: '', notes: {} })}>Add an interview</button>
          <SaveNote state={state} />
        </section>
        <section className="st-panel">
          <h3>Your peer presentation</h3>
          <div className="bd-row"><label className="st-label">Date<input type="date" className="st-input" value={data.peers.date} onChange={peers('date')} /></label><label className="st-label">How many came<input type="number" min="0" className="st-input" value={data.peers.count} onChange={peers('count')} /></label></div>
          <label className="st-label">Where<input className="st-input" maxLength={100} placeholder="our January HOSA meeting" value={data.peers.place} onChange={peers('place')} /></label>
        </section>
      </div>
      <div>
        <section className="st-panel">
          <h3>{covered.length} of 6 objectives covered</h3>
          <ul className="wr-auto">{OBJECTIVES.map(([id, name]) => <li key={id} className={covered.includes(id) ? '' : 'bad'}><b aria-label={covered.includes(id) ? 'Covered' : 'Not yet'}>{covered.includes(id) ? '✓' : '!'}</b><span>{name}</span></li>)}</ul>
          {problems.length > 0 && <ul className="wr-warn">{problems.map((text) => <li key={text}>{text}</li>)}</ul>}
        </section>
        {facts.length > 0 && <section className="st-panel"><h3>Facts to open with</h3><p className="st-muted">You must start by telling judges who you interviewed, when, and where you presented.</p><blockquote className="wr-read">{facts.join(' ')}</blockquote></section>}
      </div>
    </div>
  )
}

function Interview({ person, state, onChange, onClose }) {
  return (
    <section className="st-panel wr-editor">
      <div className="st-session-top"><h2>{person.name || 'New interview'}</h2><button type="button" className="btn btn-o" onClick={onClose}>Done</button></div>
      <div className="bd-row">
        <label className="st-label">Name<input className="st-input" maxLength={80} placeholder="Dr. Jordan Wells" value={person.name} onChange={(e) => onChange({ name: e.target.value })} /></label>
        <label className="st-label">Date<input type="date" className="st-input" value={person.date} onChange={(e) => onChange({ date: e.target.value })} /></label>
        <label className="st-label">Who they are<select className="st-input" value={person.role} onChange={(e) => onChange({ role: e.target.value })}>{ROLES.map((role) => <option key={role}>{role}</option>)}</select></label>
      </div>
      <p className="st-muted">You don&apos;t need every question. Get one strong answer for each part, and spend the most time on their WHY.</p>
      {OBJECTIVES.map(([id, name, questions]) => (
        <details key={id} className="pj-guide" open={id === 'why'}>
          <summary>{name}</summary>
          {questions.map((question, at) => <label className="st-label" key={question}>{question}<textarea className="st-input" rows={2} maxLength={1200} value={person.notes?.[`${id}-${at}`] || ''} onChange={(e) => onChange({ notes: { ...person.notes, [`${id}-${at}`]: e.target.value } })} /></label>)}
        </details>
      ))}
      <SaveNote state={state} />
      <p className="st-muted">Ask before you record anyone. Leave out private details about patients.</p>
    </section>
  )
}
