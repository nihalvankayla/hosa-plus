import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CASES, NOTE_PARTS } from '../data/cases.js'
import { useStudy } from '../contexts/StudyContext.jsx'
import { shuffle } from '../lib/studyEngine.js'

const PASSING = 70
const runName = (id) => `case:${id}`
const percent = (run) => Math.round((run.done / run.total) * 100)

export default function Scenarios() {
  const { stats, recordRun, flush } = useStudy()
  const [params, setParams] = useSearchParams()
  const open = CASES.find((item) => item.id === params.get('case'))
  const fields = [...new Set(CASES.map((item) => item.field))]

  if (open) {
    return (
      <Page title={open.title}>
        <Case key={open.id} item={open} onFinish={(done, total) => recordRun({ skill: runName(open.id), done, total, seconds: 0 })} onExit={() => { flush(); setParams({}) }} />
      </Page>
    )
  }
  return (
    <Page title="Scenario Lab">
      <section className="st-panel">
        <h3>Think like a clinician</h3>
        <p className="st-muted">Read a patient&apos;s story, make decisions, then write a SOAP note and compare it with a strong one. Each case takes about 10 minutes.</p>
      </section>
      {fields.map((field) => (
        <section key={field}>
          <h3 className="sc-field">{field}</h3>
          <div className="st-skills">
            {CASES.filter((item) => item.field === field).map((item) => {
              const mine = stats.runs.filter((run) => run.skill === runName(item.id))
              const best = Math.max(...mine.map(percent))
              return (
                <button type="button" key={item.id} onClick={() => setParams({ case: item.id })}>
                  <span>{item.title}</span><small>{item.who}</small>
                  <em className={mine.length ? (best >= PASSING ? 'strong' : 'learning') : ''}>{mine.length ? `Done · best ${best}%` : 'Not tried yet'}</em>
                </button>
              )
            })}
          </div>
        </section>
      ))}
      <p className="st-muted">These patients are made up, for learning only. In a real emergency, call 911.</p>
    </Page>
  )
}

function Page({ title, children }) {
  return (
    <div id="v-scenarios" className="view active st">
      <div className="ph"><div><div className="ph-eye">Scenario Lab</div><h1 className="ph-title">{title}</h1></div></div>
      {children}
    </div>
  )
}

function Case({ item, onFinish, onExit }) {
  const questions = useMemo(() => item.questions.map((question) => ({ ...question, answer: question.options[0], options: shuffle(question.options) })), [item])
  const [step, setStep] = useState(0) // question number, then the note, then the comparison
  const [picked, setPicked] = useState([])
  const [note, setNote] = useState({ S: '', O: '', A: '', P: '' })
  const [ticked, setTicked] = useState(() => new Set())
  const [score, setScore] = useState(null)
  const expected = NOTE_PARTS.flatMap(([part]) => item.note[part].map((text) => `${part}:${text}`))
  const right = picked.filter((choice, index) => choice === questions[index].answer).length
  const question = questions[step]
  const choice = picked[step]
  const writing = step === questions.length
  const written = Object.values(note).some((text) => text.trim())

  function toggle(key) {
    setTicked((current) => {
      const next = new Set(current)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  function finish() {
    const done = right + ticked.size
    const total = questions.length + expected.length
    onFinish(done, total)
    setScore(Math.round((done / total) * 100))
  }

  if (score !== null) {
    return (
      <div className="st-panel st-session">
        <h2>Case complete</h2>
        <p className="st-big">{score}%</p>
        <p className="st-muted">{right} of {questions.length} decisions right. Your note had {ticked.size} of {expected.length} key points.</p>
        <div className="st-actions"><button type="button" className="btn btn-p" onClick={onExit}>Back to cases</button></div>
      </div>
    )
  }

  return (
    <div className="sc-case">
      <section className="st-panel sc-patient">
        <div className="st-session-top"><h3>{item.who}</h3><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <p>{item.story}</p>
        <h4>Exam</h4>
        <p>{item.exam}</p>
        <h4>Vital signs</h4>
        <dl>{item.vitals.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>

      {question && (
        <section className="st-panel">
          <div className="ph-eye">Decision {step + 1} of {questions.length}</div>
          <h3>{question.q}</h3>
          <div className="sc-options">
            {question.options.map((option) => (
              <button type="button" key={option} disabled={Boolean(choice)} onClick={() => setPicked([...picked, option])}
                className={choice ? (option === question.answer ? 'right' : option === choice ? 'wrong' : '') : ''}>{option}</button>
            ))}
          </div>
          {choice && (
            <div role="status">
              <p><strong>{choice === question.answer ? 'Right.' : `The best answer is: ${question.answer}.`}</strong> {question.why}</p>
              <button type="button" className="btn btn-p" onClick={() => setStep(step + 1)}>{step + 1 < questions.length ? 'Next' : 'Write the SOAP note'}</button>
            </div>
          )}
        </section>
      )}

      {writing && (
        <section className="st-panel">
          <h3>Write your SOAP note</h3>
          {NOTE_PARTS.map(([part, name, help]) => (
            <div key={part}>
              <label className="st-label" htmlFor={`note-${part}`}>{name}</label>
              <p className="st-muted">{help}</p>
              <textarea id={`note-${part}`} className="st-input" rows={3} maxLength={2000} value={note[part]} onChange={(e) => setNote({ ...note, [part]: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn btn-p" disabled={!written} onClick={() => setStep(step + 1)}>Compare my note</button>
        </section>
      )}

      {step > questions.length && (
        <section className="st-panel">
          <h3>Compare with a strong note</h3>
          <p className="st-muted">Check off each point that is in your note.</p>
          {NOTE_PARTS.map(([part, name]) => (
            <div key={part}>
              <h4>{name}</h4>
              <p className="sc-mine">{note[part].trim() || 'You left this blank.'}</p>
              <ul className="st-check">
                {item.note[part].map((text) => (
                  <li key={text}><label><input type="checkbox" checked={ticked.has(`${part}:${text}`)} onChange={() => toggle(`${part}:${text}`)} /><span>{text}</span></label></li>
                ))}
              </ul>
            </div>
          ))}
          <button type="button" className="btn btn-p" onClick={finish}>Finish case</button>
        </section>
      )}
    </div>
  )
}
