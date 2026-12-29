import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { clock } from '../../lib/clock.js'

const SPEECHES = [['Affirmative', 'First speech: present your case with evidence.'], ['Negative', 'First speech: attack their case and present yours.'], ['Negative', 'Second speech: new support. Defend your points.'], ['Affirmative', 'Second speech: answer the negative and rebuild your case.'], ['Negative', 'Closing: sum up why you win.'], ['Affirmative', 'Closing: sum up why you win.']]

function useCountdown(seconds, running, onEnd) {
  const [left, setLeft] = useState(seconds)
  const end = useRef(onEnd)
  useEffect(() => { end.current = onEnd })
  useEffect(() => {
    if (!running) return undefined
    const stopAt = Date.now() + left * 1000
    const tick = setInterval(() => {
      const now = Math.max(0, Math.ceil((stopAt - Date.now()) / 1000))
      setLeft(now)
      if (!now) { clearInterval(tick); navigator.vibrate?.([200, 100, 200]); end.current?.() }
    }, 200)
    return () => clearInterval(tick)
    // `left` is only the starting point each time the clock starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  return [left, setLeft]
}

/* ── Debate Floor: coin toss, six timed speeches, and an argument map ── */
export function DebateFloor({ onFinish, onExit }) {
  const { event, stats, saveDraft } = useStudy()
  const [side, setSide] = useState(null)
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const [left, setLeft] = useCountdown(120, running, () => setRunning(false))
  const saved = stats.drafts[`${event.id}:debate-map`]?.text
  const [map, setMap] = useState(() => { try { return JSON.parse(saved) } catch { return { Affirmative: ['', '', ''], Negative: ['', '', ''] } } })
  const finished = step >= SPEECHES.length

  function edit(team, index, text) {
    const next = { ...map, [team]: map[team].map((old, i) => (i === index ? text : old)) }
    setMap(next)
    saveDraft('debate-map', JSON.stringify(next))
  }
  function next() {
    setRunning(false)
    setLeft(120)
    setStep(step + 1)
    if (step + 1 === SPEECHES.length) onFinish(1, 1, 720)
  }

  if (!side) {
    return (
      <div className="st-panel lb-round">
        <div className="st-session-top"><div className="ph-eye">Debate Floor</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <h2>You find out your side when you walk in</h2>
        <p className="st-muted">So prepare both. Write your three strongest arguments for each side here. They save to your account.</p>
        <div className="st-grid two" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>{Object.keys(map).map((team) => <div key={team}><h3>{team}</h3>{map[team].map((text, index) => <textarea key={index} className="st-input" rows={2} maxLength={400} aria-label={`${team} argument ${index + 1}`} placeholder={`${index + 1}. Point, then evidence`} value={text} onChange={(e) => edit(team, index, e.target.value)} />)}</div>)}</div>
        <button type="button" className="btn btn-p" onClick={() => setSide(Math.random() < 0.5 ? 'Affirmative' : 'Negative')}>Flip the coin</button>
      </div>
    )
  }
  return (
    <div className="lb-stage">
      <p>Your side</p><h2>{side}</h2>
      {finished ? <><p>Round over. Have someone score each side on the real debate sheet.</p><div className="st-actions"><Link className="btn pf-light" to="/judge">Open Judge Mode</Link><button type="button" className="btn pf-light" onClick={() => { setSide(null); setStep(0) }}>New round</button></div></> : (
        <>
          <strong className="lb-bigclock" role="timer">{clock(left)}</strong>
          <h3>{SPEECHES[step][0]} {SPEECHES[step][0] === side ? '(you speak)' : '(listen and take notes)'}</h3>
          <p>{SPEECHES[step][1]}</p>
          <ul>{map[side].filter(Boolean).map((text) => <li key={text}>{text}</li>)}</ul>
          <div className="st-actions"><button type="button" className="btn pf-light" disabled={!left} onClick={() => setRunning(!running)}>{running ? 'Pause' : left < 120 ? 'Resume' : 'Start 2:00'}</button><button type="button" className="btn pf-light" onClick={next}>Next speech ({step + 1}/6)</button></div>
        </>
      )}
      <button type="button" className="st-link" onClick={onExit}>Leave the floor</button>
    </div>
  )
}

/* ── Problem Room: secret problem, 15 minutes to prepare, 10 to present ── */
const ROLES = [['Timekeeper', 'Call out every phase below.'], ['Reader', 'Read the problem aloud twice. List every requirement.'], ['Scribe', 'Write ideas down. No judging yet.'], ['Skeptic', 'Ask "What could go wrong?" once a plan is picked.']]
const PHASES = [[900, 'Read it twice. Say the problem in one sentence.'], [780, 'Ideas only. Aim for ten.'], [600, 'Pick one. Is it realistic, creative, and complete?'], [480, 'Build the talk: problem, solution, steps, cost, result.'], [240, 'Decide who says what. Make one visual.'], [90, 'Run the opening and closing out loud.']]
// Goes through every problem before repeating one.
function freshProblem(count) {
  const key = 'hosa-plus:problems-used'
  let used = []
  try { used = JSON.parse(localStorage.getItem(key)) || [] } catch { /* start over */ }
  let left = Array.from({ length: count }, (_, index) => index).filter((index) => !used.includes(index))
  if (!left.length) { used = []; left = Array.from({ length: count }, (_, index) => index) }
  const next = left[Math.floor(Math.random() * left.length)]
  try { localStorage.setItem(key, JSON.stringify([...used, next])) } catch { /* it may repeat */ }
  return next
}
export function ProblemRoom({ onFinish, onExit }) {
  const { skills } = useStudy()
  const problems = skills.find((skill) => skill.id === 'prep')?.prompts || BACKUP
  const [problem] = useState(() => problems[freshProblem(problems.length)])
  const [phase, setPhase] = useState('door') // door | prep | talk | end
  const [running, setRunning] = useState(false)
  const [left, setLeft] = useCountdown(900, running, () => setRunning(false))
  const now = PHASES.findLast(([from]) => left <= from) || PHASES[0]
  if (phase === 'door') {
    return (
      <div className="st-panel lb-round">
        <div className="st-session-top"><div className="ph-eye">Problem Room</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <h2>Pick roles before you open the envelope</h2>
        <ul className="st-list">{ROLES.map(([name, job]) => <li key={name}><strong>{name}</strong><span>{job}</span></li>)}</ul>
        <p className="st-muted">You get 15 minutes to prepare and up to 10 to present, just like round two. Working alone? Take every role in turn.</p>
        <button type="button" className="btn btn-p" onClick={() => { setPhase('prep'); setRunning(true) }}>Open the envelope</button>
      </div>
    )
  }
  return (
    <div className="lb-stage wide">
      <strong className={`lb-bigclock${left <= 60 ? ' late' : ''}`} role="timer">{clock(left)}</strong>
      <h3>{phase === 'prep' ? now[1] : phase === 'talk' ? 'Present your solution' : 'Time. How did it go?'}</h3>
      <p className="lb-problem">{problem.q}</p>
      <div className="st-actions">
        {phase === 'prep' && <button type="button" className="btn pf-light" onClick={() => { setRunning(false); setLeft(600); setPhase('talk') }}>Ready to present</button>}
        {phase === 'talk' && !running && left > 0 && <button type="button" className="btn pf-light" onClick={() => setRunning(true)}>Start 10:00</button>}
        {phase === 'talk' && (running || !left) && <button type="button" className="btn pf-light" onClick={() => { setRunning(false); setPhase('end'); onFinish(1, 1, 1500) }}>Finished presenting</button>}
        {phase === 'end' && <Link className="btn pf-light" to="/judge">Score it in Judge Mode</Link>}
      </div>
      <button type="button" className="st-link" onClick={onExit}>Leave the room</button>
    </div>
  )
}
const BACKUP = [{ q: 'Your county has one ambulance for 14,000 people, and wait times have doubled this year. The budget cannot grow. Design a plan that gets help to people faster.' }, { q: 'Half of the students at a middle school skip breakfast and visit the nurse with headaches. The cafeteria opens too late. You have $1,000 and eight weeks. Solve it.' }, { q: 'A clinic\'s patients miss 40% of their appointments. Most do not own a car, and many speak a language no staff member speaks. Raise attendance without hiring anyone.' }]

/* ── Spelldown: hear the word, then spell it, with the real two-minute limit ── */
export function Spelldown({ onFinish, onExit }) {
  const [words, setWords] = useState(null)
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [checked, setChecked] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const word = words?.[index]
  const [left, setLeft] = useCountdown(120, Boolean(word) && !checked, () => check())

  useEffect(() => {
    import('../../data/decks/medical-spelling.js').then((module) => setWords(Object.values(module.default).flat().sort(() => Math.random() - 0.5).slice(0, 10))).catch(console.error)
  }, [])
  function say() {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const voice = new SpeechSynthesisUtterance(word[0])
    voice.lang = 'en-US'
    voice.rate = 0.75
    window.speechSynthesis.speak(voice)
  }
  function check() {
    if (checked) return
    setChecked(true)
    setResults((current) => [...current, { word: word[0], typed: text.trim(), right: text.trim().toLowerCase() === word[0].toLowerCase() }])
  }
  function next() {
    if (index + 1 === words.length) onFinish(results.filter((item) => item.right).length, words.length, Math.round((Date.now() - startedAt) / 1000))
    setIndex(index + 1)
    setText('')
    setChecked(false)
    setLeft(120)
  }
  if (!words) return <p className="st-muted">Loading words...</p>
  if (index >= words.length) {
    const right = results.filter((item) => item.right).length
    return <div className="st-panel st-session"><div className="ph-eye">Spelldown</div><h1>{right} of {words.length}</h1><ul className="st-list">{results.map((item) => <li key={item.word}><strong>{item.right ? '✓' : '✕'} {item.word}</strong>{!item.right && <span className="st-wrong-text">You wrote: {item.typed || 'nothing'}</span>}</li>)}</ul><div className="st-actions"><button type="button" className="btn btn-p" onClick={onExit}>Done</button></div></div>
  }
  const last = results.at(-1)
  return (
    <div className="st-panel lb-round">
      <div className="st-session-top"><div className="ph-eye">Spelldown · word {index + 1} of {words.length}</div><strong className="st-clock" role="timer">{clock(left)}</strong><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
      <h2 className="st-question">{word[1]}</h2>
      <p className="st-muted">Say the word, spell it OUT LOUD letter by letter, and say it again. Then type exactly what you said.</p>
      <button type="button" className="btn btn-o" onClick={say}>Hear the word</button>
      <form className="lb-answer" onSubmit={(e) => { e.preventDefault(); check() }}><input key={index} className="st-input" autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false" aria-label="Spelling" disabled={checked} value={text} onChange={(e) => setText(e.target.value)} />{!checked && <button type="submit" className="btn btn-p" disabled={!text.trim()}>Submit</button>}</form>
      {checked && last && <div className={`lb-verdict ${last.right ? 'right' : 'wrong'}`} role="status"><strong>{last.right ? 'Correct!' : 'Not quite.'}</strong> {word[0].split('').join(' - ')}<div className="st-actions"><button type="button" className="btn btn-p" onClick={next}>Next word</button></div></div>}
    </div>
  )
}
