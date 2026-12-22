import { useEffect, useMemo, useRef, useState } from 'react'
import { makeQuestion } from '../../lib/studyEngine.js'
import ReportCard from './ReportCard.jsx'

const RETRY_AFTER = 4

// Runs a list of steps ({ card, type }). Only the first answer to each card counts
// toward progress; missed cards come back a few steps later until they're right.
export default function StudySession({ title, steps, pool, onAnswer, onExit, children }) {
  const [queue, setQueue] = useState(steps)
  const [position, setPosition] = useState(0)
  const [results, setResults] = useState({}) // card id -> first result
  const [done, setDone] = useState(() => new Set())

  const cards = useMemo(() => [...new Map(steps.map((step) => [step.card.id, step.card])).values()], [steps])
  const step = queue[position]

  function answer(result) {
    const { card } = step
    if (!results[card.id]) {
      setResults((current) => ({ ...current, [card.id]: result }))
      onAnswer(card, result)
    }
    if (result === 'wrong') {
      setQueue((current) => {
        const next = [...current]
        next.splice(Math.min(position + RETRY_AFTER, next.length), 0, { card, type: 'choice' })
        return next
      })
    } else {
      setDone((current) => new Set(current).add(card.id))
    }
  }

  const next = () => setPosition((current) => current + 1)

  if (!step) {
    const missed = cards.filter((card) => results[card.id] === 'wrong')
    const right = cards.filter((card) => results[card.id] === 'correct').length
    return (
      <div className="st-panel st-session">
        <div className="ph-eye">{title}</div>
        <h1>Session complete</h1>
        <p className="st-big">{right} of {cards.length} right on the first try</p>
        {missed.length > 0 ? (
          <>
            <p className="st-muted">These come back tomorrow so they stick:</p>
            <ul className="st-list">
              {missed.map((card) => <li key={card.id}><strong>{card.term}</strong><span>{card.definition}</span></li>)}
            </ul>
          </>
        ) : <p className="st-muted">Nothing missed. Each card will come back right before you&apos;d normally forget it.</p>}
        <div className="st-actions">
          <button type="button" className="btn btn-p" onClick={onExit}>Done</button>
          {children}
        </div>
      </div>
    )
  }

  return (
    <div className="st-panel st-session">
      <div className="st-session-top">
        <div className="ph-eye">{title}</div>
        <button type="button" className="st-link" onClick={onExit}>Save and exit</button>
      </div>
      <div className="st-bar" role="progressbar" aria-label="Cards finished" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={done.size}>
        <span style={{ width: `${(done.size / cards.length) * 100}%` }} />
      </div>
      <p className="st-count">{done.size} of {cards.length} cards done</p>
      <Step key={position} step={step} pool={pool} isRetry={Boolean(results[step.card.id])} onAnswer={answer} onNext={next} />
    </div>
  )
}

function Step({ step, pool, isRetry, onAnswer, onNext }) {
  if (step.type === 'learn') return <Learn card={step.card} onNext={onNext} />
  if (step.type === 'recall') return <Recall card={step.card} onAnswer={onAnswer} onNext={onNext} />
  if (step.type === 'spell') return <Spell card={step.card} onAnswer={onAnswer} onNext={onNext} />
  return <Choice card={step.card} pool={pool} isRetry={isRetry} onAnswer={onAnswer} onNext={onNext} />
}

function Learn({ card, onNext }) {
  return (
    <>
      <span className="st-tag">New card · {card.topic}</span>
      <h2>{card.term}</h2>
      <p className="st-answer">{card.definition}</p>
      {card.why && <p className="st-muted">{card.why}</p>}
      <p className="st-muted">Read it, then say it in your own words. You&apos;ll be asked about it in a moment.</p>
      <NextButton onClick={onNext}>Got it</NextButton>
    </>
  )
}

function Choice({ card, pool, isRetry, onAnswer, onNext }) {
  // Fixed when the step appears, so the choices don't reshuffle after answering.
  const [question] = useState(() => makeQuestion(card, pool))
  const [label] = useState(isRetry ? 'Try again' : card.topic)
  const [picked, setPicked] = useState(null)
  const report = useRef({ owed: false, onAnswer })
  useEffect(() => { report.current.onAnswer = onAnswer })
  // Leaving before pressing Next still counts a right answer.
  useEffect(() => {
    const last = report.current
    return () => { if (last.owed) last.onAnswer('correct') }
  }, [])

  function pick(option) {
    if (picked !== null) return
    setPicked(option)
    // A right answer waits for Next, in case it was a guess.
    if (option === question.answer) report.current.owed = true
    else onAnswer('wrong')
  }
  function settle(result) {
    if (report.current.owed) { report.current.owed = false; onAnswer(result) }
    onNext()
  }

  useKeys((key) => {
    const option = question.options[Number(key) - 1]
    if (option) pick(option)
  })

  return (
    <>
      <span className="st-tag">{label}</span>
      <h2 className="st-question">{question.prompt}</h2>
      <Options question={question} picked={picked} onPick={pick} />
      {picked !== null && <Feedback card={card} correct={picked === question.answer} onNext={() => settle('correct')} onGuess={() => settle('almost')} />}
    </>
  )
}

export function Options({ question, picked, onPick, reveal = true }) {
  return (
    <div className="st-options">
      {question.options.map((option, index) => {
        let tone = ''
        if (picked !== null && reveal) tone = option === question.answer ? 'right' : option === picked ? 'wrong' : 'dim'
        else if (option === picked) tone = 'picked'
        return (
          <button type="button" key={option} className={tone} onClick={() => onPick(option)} disabled={reveal && picked !== null}>
            <span aria-hidden="true">{tone === 'right' ? '✓' : tone === 'wrong' ? '✕' : index + 1}</span>
            {option}
          </button>
        )
      })}
    </div>
  )
}

function Recall({ card, onAnswer, onNext }) {
  const [shown, setShown] = useState(false)
  const rate = (result) => { onAnswer(result); onNext() }

  useKeys((key) => {
    if (!shown && key === ' ') setShown(true)
    else if (shown && key === '1') rate('wrong')
    else if (shown && key === '2') rate('almost')
    else if (shown && key === '3') rate('correct')
  })

  return (
    <>
      <span className="st-tag">From memory · {card.topic}</span>
      <h2>{card.term}</h2>
      {!shown ? (
        <>
          <p className="st-muted">Say the answer out loud or in your head before you look.</p>
          <div className="st-actions"><button type="button" className="btn btn-p" onClick={() => setShown(true)}>Show answer</button></div>
        </>
      ) : (
        <>
          <p className="st-answer">{card.definition}</p>
          {card.why && <p className="st-muted">{card.why}</p>}
          <p className="st-muted">Be honest: how did you do?</p>
          <div className="st-rate">
            <button type="button" className="bad" onClick={() => rate('wrong')}>Missed it</button>
            <button type="button" className="mid" onClick={() => rate('almost')}>Almost</button>
            <button type="button" className="good" onClick={() => rate('correct')}>Knew it</button>
          </div>
        </>
      )}
    </>
  )
}

function Spell({ card, onAnswer, onNext }) {
  const [text, setText] = useState('')
  const [correct, setCorrect] = useState(null)

  function submit(event) {
    event.preventDefault()
    if (correct !== null || !text.trim()) return
    const isRight = text.trim().toLowerCase() === card.term.toLowerCase()
    setCorrect(isRight)
    onAnswer(isRight ? 'correct' : 'wrong')
  }

  return (
    <>
      <span className="st-tag">Spell it · {card.topic}</span>
      <h2 className="st-question">{card.definition}</h2>
      <form className="st-spell" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} disabled={correct !== null} aria-label="Type the term"
          placeholder="Type the term" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false" autoFocus />
        {correct === null && <button className="btn btn-p" type="submit" disabled={!text.trim()}>Check</button>}
      </form>
      {correct !== null && <Feedback card={card} correct={correct} onNext={onNext} />}
    </>
  )
}

function Feedback({ card, correct, onNext, onGuess }) {
  return (
    <div className={`st-feedback ${correct ? 'right' : 'wrong'}`} role="status">
      <strong>{correct ? 'Correct' : "Not quite. You'll see this one again shortly."}</strong>
      <p><b>{card.term}</b>{card.term.endsWith('?') || card.term.endsWith('.') ? ' ' : ': '}{card.definition}</p>
      {card.why && <p>{card.why}</p>}
      <NextButton onClick={onNext} extra={correct && onGuess && <button type="button" className="btn btn-o" onClick={onGuess}>I was guessing</button>}>Next</NextButton>
      <ReportCard card={card} />
    </div>
  )
}

function NextButton({ onClick, extra, children }) {
  const ref = useRef(null)
  // Focus it so Enter moves on, and scroll it into view on small screens.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return <div className="st-actions"><button type="button" ref={ref} className="btn btn-p" onClick={onClick}>{children}</button>{extra}</div>
}

function useKeys(handler) {
  const latest = useRef(handler)
  useEffect(() => { latest.current = handler })
  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select, button')) {
        // Space and Enter already press a focused button.
        if (event.key === ' ' || event.key === 'Enter' || !event.target.closest('button')) return
      }
      if (event.key === ' ') event.preventDefault()
      latest.current(event.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
