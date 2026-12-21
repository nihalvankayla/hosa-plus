import { useEffect, useState } from 'react'
import { clock } from '../../lib/clock.js'

const PASSING = 70

export function SkillList({ event, skills, runs, checks, onOpen }) {
  return (
    <>
      {event.round2?.text && <section className="st-panel"><h3>Round two</h3><p className="st-muted">{event.round2.text}</p></section>}
      <div className="st-skills">
        {skills.map((skill) => {
          const mine = runs.filter((run) => run.skill === skill.id)
          const best = Math.max(...mine.map((run) => Math.round((run.done / run.total) * 100)))
          const checked = checks[skill.id]?.done.length || 0
          const status = skill.keep
            ? `${checked} of ${skill.steps.length} done`
            : mine.length ? `Practiced ${mine.length} ${mine.length === 1 ? 'time' : 'times'} · best ${best}%` : 'Not practiced yet'
          return (
            <button type="button" key={skill.id} onClick={() => onOpen(skill)}>
              <span>{skill.name}</span>
              <small>{skill.detail || (skill.minutes && `${skill.minutes} min limit`)}</small>
              <em className={skill.keep ? (checked === skill.steps.length ? 'strong' : checked ? 'learning' : '') : mine.length ? (best >= PASSING ? 'strong' : 'learning') : ''}>{status}</em>
            </button>
          )
        })}
      </div>
      <p className="st-muted">These checklists are study summaries. Judges score from the official rating sheets, so check the <a href={event.guide} target="_blank" rel="noreferrer">HOSA guidelines</a> for exact steps and points. {event.kind !== 'project' && 'Practice hands-on skills with an instructor or advisor, never on a real patient or with real needles or medicine.'}</p>
    </>
  )
}

export function SkillPractice({ skill, checks, onFinish, onCheck, onExit }) {
  const [ticked, setTicked] = useState(() => new Set(skill.keep ? checks[skill.id]?.done : []))
  const [hidden, setHidden] = useState(false)
  const [result, setResult] = useState(null)
  const [started, setStarted] = useState(null)

  function toggle(index) {
    const next = new Set(ticked)
    if (!next.delete(index)) next.add(index)
    setTicked(next)
    if (skill.keep) onCheck(skill.id, [...next])
  }

  function finish() {
    const seconds = started ? Math.round((Date.now() - started) / 1000) : 0
    onFinish({ skill: skill.id, done: ticked.size, total: skill.steps.length, seconds })
    setResult(Math.round((ticked.size / skill.steps.length) * 100))
    setHidden(false)
  }

  const missed = skill.steps.filter((_, index) => !ticked.has(index))

  return (
    <div className="st-panel st-session">
      <div className="st-session-top">
        <div className="ph-eye">{skill.detail || (skill.weeks ? 'Project plan' : 'Timed practice')}</div>
        <button type="button" className="st-link" onClick={onExit}>{result === null && !skill.keep ? 'Exit' : 'Back'}</button>
      </div>
      <h2>{skill.name}</h2>

      {result !== null ? (
        <>
          <p className="st-big">{ticked.size} of {skill.steps.length} steps ({result}%)</p>
          <p className="st-muted">{missed.length ? 'Work on these next time:' : 'You did every step. Now try it with the steps hidden.'}</p>
          <ul className="st-list">{missed.map((step, index) => <li key={index}><span>{step}</span></li>)}</ul>
          <div className="st-actions">
            <button type="button" className="btn btn-p" onClick={() => { setTicked(new Set()); setResult(null); setStarted(null) }}>Practice again</button>
            <button type="button" className="btn btn-o" onClick={onExit}>Done</button>
          </div>
        </>
      ) : (
        <>
          {skill.minutes && <Timer minutes={skill.minutes} onStart={() => setStarted((current) => current || Date.now())} />}
          {skill.prompts && <Prompt prompts={skill.prompts} />}
          {!skill.keep && (
            <p className="st-muted">
              {hidden ? 'Perform it from memory. Then show the steps and check off what you did.' : 'Check off each step as you do it, or have a partner judge you.'}{' '}
              <button type="button" className="st-link" onClick={() => setHidden(!hidden)}>{hidden ? 'Show steps' : 'Hide steps'}</button>
            </p>
          )}
          {!hidden && (
            <ol className="st-check">
              {skill.steps.map((step, index) => (
                <li key={index}><label><input type="checkbox" checked={ticked.has(index)} onChange={() => toggle(index)} /><span>{step}</span></label></li>
              ))}
            </ol>
          )}
          {skill.keep
            ? <p className="st-muted">Your checks are saved, so you can come back to this anytime.</p>
            : !hidden && <div className="st-actions"><button type="button" className="btn btn-p" onClick={finish} disabled={!ticked.size}>Finish and score</button></div>}
        </>
      )}
    </div>
  )
}

function Timer({ minutes, onStart }) {
  const total = minutes * 60
  const [left, setLeft] = useState(total)
  const [end, setEnd] = useState(null) // time the countdown reaches zero, or null when paused

  useEffect(() => {
    if (!end) return undefined
    const tick = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(seconds)
      if (!seconds) setEnd(null)
    }, 250)
    return () => clearInterval(tick)
  }, [end])

  return (
    <div className={`st-timer${left ? '' : ' done'}`}>
      <strong role="timer">{clock(left)}</strong>
      {left > 0 && (
        <button type="button" className="btn btn-p" onClick={() => { if (end) setEnd(null); else { setEnd(Date.now() + left * 1000); onStart() } }}>
          {end ? 'Pause' : left === total ? 'Start timer' : 'Resume'}
        </button>
      )}
      {left < total && <button type="button" className="btn btn-o" onClick={() => { setEnd(null); setLeft(total) }}>Reset</button>}
      {!left && <span role="alert">Time is up</span>}
    </div>
  )
}

function Prompt({ prompts }) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * prompts.length))
  const [shown, setShown] = useState(false)
  const prompt = prompts[index]
  const canSpeak = prompt.say && 'speechSynthesis' in window

  function speak() {
    window.speechSynthesis.cancel()
    const voice = new SpeechSynthesisUtterance(prompt.say)
    voice.lang = 'en-US'
    voice.rate = 0.8
    window.speechSynthesis.speak(voice)
  }

  return (
    <div className="st-prompt">
      <p>{prompt.q}</p>
      {shown && <p className="st-answer">{prompt.a}</p>}
      <div className="st-actions">
        {canSpeak && <button type="button" className="btn btn-p" onClick={speak}>Hear the word</button>}
        <button type="button" className="btn btn-o" onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'} {prompt.tip ? 'tip' : 'answer'}</button>
        <button type="button" className="btn btn-o" onClick={() => { setIndex((index + 1) % prompts.length); setShown(false) }}>Next one</button>
      </div>
    </div>
  )
}
