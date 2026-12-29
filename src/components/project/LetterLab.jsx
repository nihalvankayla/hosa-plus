import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LETTER_TOPICS } from '../../data/letterTopics.js'
import { LETTER_EXAMPLES, LETTER_PLAN } from '../../data/starters.js'
import { clock } from '../../lib/clock.js'
import { countWords } from '../../lib/paginate.js'
import { checkLetter, EMPTY } from '../../lib/project.js'
import { SaveNote } from './shared.jsx'
import { Example } from './Starter.jsx'
import { useSection } from './useSection.js'

const TIME = 60 * 60
const UNFINISHED = 'hosa-plus:letter' // kept on this device in case the page closes mid-letter
const readUnfinished = () => { try { const found = JSON.parse(localStorage.getItem(UNFINISHED)); return found && Date.now() < found.end + TIME * 1000 && LETTER_TOPICS[found.topic] ? found : null } catch { return null } }
const keepUnfinished = (value) => { try { if (value) localStorage.setItem(UNFINISHED, JSON.stringify(value)); else localStorage.removeItem(UNFINISHED) } catch { /* storage blocked */ } }
const KEEP = 6 // a full letter is about 4,000 characters, and saved work has a size limit

export default function LetterLab({ space, patch }) {
  const [data, save, state] = useSection('letter', EMPTY.letter, space, patch)
  const [writing, setWriting] = useState(null) // { topic number, end, text }
  const [unfinished, setUnfinished] = useState(readUnfinished)
  const [open, setOpen] = useState(null)
  const done = new Set(data.letters.map((letter) => letter.topic))
  function draw() {
    const fresh = LETTER_TOPICS.map((_, index) => index).filter((index) => !done.has(index))
    const pool = fresh.length ? fresh : LETTER_TOPICS.map((_, index) => index)
    setWriting({ topic: pool[Math.floor(Math.random() * pool.length)], end: Date.now() + TIME * 1000, text: '' })
  }
  function stop() { keepUnfinished(null); setUnfinished(null); setWriting(null) }
  if (writing) {
    return <Write start={writing} onExit={stop} onFinish={(text, seconds) => {
      const letter = { id: crypto.randomUUID().slice(0, 8), topic: writing.topic, text: text.slice(0, 6000), seconds, at: new Date().toISOString() }
      save({ ...data, letters: [letter, ...data.letters].slice(0, KEEP) })
      stop()
      setOpen(letter)
    }} />
  }
  if (open) return <Review letter={open} onClose={() => setOpen(null)} state={state} />
  return (
    <>
      <section className="st-hero"><div><h2>Your topic stays secret until you start</h2><p>You get a health policy issue and the name of a policymaker. You have 60 minutes to write a letter. No notes and no internet, just like the event.</p><button type="button" className="st-cta" onClick={draw}>Draw a topic and start</button></div></section>
      {unfinished && <section className="st-panel pb-head"><div><h3>You have a letter in progress</h3><p className="st-muted">{countWords(unfinished.text)} words. The clock kept running.</p></div><button type="button" className="btn btn-p" onClick={() => setWriting(unfinished)}>Continue</button></section>}
      {data.letters.length > 0 && (
        <section className="st-panel">
          <h3>Your letters</h3>
          <div className="pb-people">{data.letters.map((letter) => { const checks = checkLetter(letter.text, LETTER_TOPICS[letter.topic]?.q); return <div key={letter.id}><button type="button" onClick={() => setOpen(letter)}><strong>{LETTER_TOPICS[letter.topic]?.q.split('. ')[0].slice(0, 90)}</strong><span>{new Date(letter.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {countWords(letter.text)} words in {clock(letter.seconds)}</span><em>{checks.filter(([, ok]) => ok).length} of {checks.length} parts</em></button></div> })}</div>
          <p className="st-muted">Keeps your last {KEEP} letters.</p>
        </section>
      )}
      <section className="st-panel"><h3>A plan for your 60 minutes</h3><ol className="pb-minutes">{LETTER_PLAN.map(([minutes, text]) => <li key={text}><b>{minutes} min</b><span>{text}</span></li>)}</ol></section>
      <section className="st-panel"><h3>What strong parts look like</h3>{LETTER_EXAMPLES.map(([part, weak, strong, why]) => <details key={part} className="pj-guide pb-guide"><summary>{part}</summary><Example weak={weak} strong={strong} why={why} /></details>)}</section>
    </>
  )
}

function Write({ start, onFinish, onExit }) {
  const { end } = start
  const topic = LETTER_TOPICS[start.topic]
  const [text, setText] = useState(start.text)
  const [left, setLeft] = useState(TIME)
  useEffect(() => { const timer = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000); return () => clearInterval(timer) }, [end])
  useEffect(() => { keepUnfinished({ topic: start.topic, end, text }) }, [end, start.topic, text])
  return (
    <section className="st-panel wr-editor">
      <div className="st-session-top"><strong className={`pb-clock${left < 600 ? ' low' : ''}`} role="timer">{clock(left)}</strong><button type="button" className="st-link" onClick={() => (!text.trim() || window.confirm('Leave without saving this letter?')) && onExit()}>Exit</button></div>
      <blockquote className="wr-read">{topic.q}</blockquote>
      <textarea className="st-input pj-draft" rows={22} aria-label="Your letter" spellCheck maxLength={12000} value={text} onChange={(event) => setText(event.target.value)} />
      <p className={left ? 'st-muted' : 'st-error'} role="status">{left ? `${countWords(text)} words. Save the last 10 minutes for spelling.` : 'Time is up. Finish now, as you would at the event.'}</p>
      <button type="button" className="btn btn-p" disabled={countWords(text) < 30} onClick={() => window.confirm('Finish this letter?') && onFinish(text, TIME - left)}>Finish and check it</button>
    </section>
  )
}

function Review({ letter, onClose, state }) {
  const topic = LETTER_TOPICS[letter.topic]
  const checks = checkLetter(letter.text, topic?.q)
  const missing = checks.filter(([, ok]) => !ok)
  return (
    <div className="st-grid two">
      <section className="st-panel"><h3>Your letter</h3><p className="wr-read pb-letter">{letter.text}</p></section>
      <div>
        <section className="st-panel">
          <h3>{checks.length - missing.length} of {checks.length} parts found</h3>
          <ul className="wr-auto">{checks.map(([name, ok]) => <li key={name} className={ok ? '' : 'bad'}><b aria-label={ok ? 'Found' : 'Not found'}>{ok ? '✓' : '!'}</b><span>{name}</span></li>)}</ul>
          <p className="st-muted">This only checks that each part is there, not how strong it is. It can miss unusual wording.</p>
        </section>
        <section className="st-panel"><h3>Points you could have used</h3><p>{topic?.a}</p></section>
        <section className="st-panel"><h3>Score it</h3><p className="st-muted">Use the real score sheet yourself, or ask a friend to read it and be the judge.</p><div className="st-actions"><Link className="btn btn-p" to="/judge">Open Judge Mode</Link><button type="button" className="btn btn-o" onClick={onClose}>Back to Letter Lab</button></div><SaveNote state={state} /></section>
      </div>
    </div>
  )
}
