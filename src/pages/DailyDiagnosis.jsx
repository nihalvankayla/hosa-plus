import { useState } from 'react'
import { useStudy } from '../contexts/StudyContext.jsx'
import { FIRST_DAY } from '../data/dailyCases.js'
import { caseFor, dailyResults, dailyStreak, isRight, shareText, suggest } from '../lib/daily.js'
import { addDays, daysBetween } from '../lib/studyEngine.js'

const nice = (day) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

export default function DailyDiagnosis() {
  const { stats, today, saveChecks, flush, ready } = useStudy()
  const [day, setDay] = useState(today)
  const saved = stats.checks.daily?.done || []
  const results = dailyResults(saved)
  const streak = dailyStreak(results, today)
  const past = Array.from({ length: Math.max(0, daysBetween(FIRST_DAY, today)) }, (_, i) => addDays(today, -i - 1)).slice(0, 14)
  const finish = (points) => {
    if (results[day] !== undefined) return
    saveChecks('daily', [...saved, `${day}:${points}`])
    flush()
  }
  const solved = Object.values(results).filter((points) => points > 0)

  return (
    <div id="v-daily" className="view active st">
      <div className="ph"><div><div className="ph-eye">Team &amp; chapter</div><h1 className="ph-title">Daily Diagnosis</h1></div></div>
      <div className="dd-stats"><div><strong>{streak}</strong><span>day streak</span></div><div><strong>{solved.length}</strong><span>solved</span></div><div><strong>{solved.length ? (solved.reduce((sum, points) => sum + 6 - points, 0) / solved.length).toFixed(1) : '--'}</strong><span>clues on average</span></div></div>
      {ready ? <Case key={day} day={day} isToday={day === today} result={results[day]} onFinish={finish} /> : <p className="st-muted">Loading...</p>}
      {(past.length > 0 || day !== today) && (
        <section className="st-panel">
          <h3>Missed a day?</h3>
          <p className="st-muted">Everyone in the chapter gets the same case each day, so compare tonight and catch up here.</p>
          <div className="dd-past">
            {[today, ...past].map((item) => <button type="button" key={item} aria-pressed={item === day} onClick={() => setDay(item)}>{item === today ? 'Today' : new Date(`${item}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}<small>{results[item] === undefined ? 'Play' : results[item] ? `${results[item]} pts` : 'Missed'}</small></button>)}
          </div>
        </section>
      )}
    </div>
  )
}

function Case({ day, isToday, result, onFinish }) {
  const item = caseFor(day)
  const [guesses, setGuesses] = useState([])
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  // A finished case stays finished, even after a refresh.
  const won = guesses.some((guess) => isRight(guess, item))
  const over = result !== undefined || won || guesses.length >= 5
  const points = result ?? (won ? 6 - guesses.length : 0)
  const open = over ? 5 : guesses.length + 1
  const choices = suggest(text, guesses)

  function guess(name) {
    const next = [...guesses, name]
    setGuesses(next)
    setText('')
    if (isRight(name, item)) onFinish(6 - next.length)
    else if (next.length === 5) onFinish(0)
  }
  async function share() {
    const message = shareText(item, points)
    try {
      if (navigator.share) await navigator.share({ text: message })
      else { await navigator.clipboard.writeText(message); setCopied(true) }
    } catch { /* The student closed the share sheet. */ }
  }

  return (
    <section className="st-panel dd-case">
      <div className="ph-eye">Case #{item.number} · {isToday ? 'Today' : nice(day)}</div>
      <ol className="dd-clues">
        {item.clues.map((clue, index) => <li key={index} className={index < open ? 'open' : ''}><b>{index + 1}</b>{index < open ? <span>{clue}</span> : <span className="shut">Clue {index + 1}</span>}{guesses[index] && !isRight(guesses[index], item) && index < open && <em>{guesses[index] === '-' ? 'Skipped' : `Not ${guesses[index]}`}</em>}</li>)}
      </ol>
      {!over && (
        <form onSubmit={(event) => { event.preventDefault(); if (text.trim().length > 1) guess(choices[0] && !isRight(text, item) ? choices[0] : text.trim()) }}>
          <label className="st-label" htmlFor="dd-guess">What&apos;s the diagnosis? Solve it now for {6 - open} {open === 5 ? 'point' : 'points'}.</label>
          <input id="dd-guess" className="st-input" autoComplete="off" placeholder="Start typing a condition" value={text} onChange={(event) => setText(event.target.value)} />
          {choices.length > 0 && <div className="dd-choices">{choices.map((name) => <button type="button" key={name} onClick={() => guess(name)}>{name}</button>)}</div>}
          <button type="button" className="st-link" onClick={() => guess('-')}>{open === 5 ? 'Give up and see the answer' : 'Skip to the next clue'}</button>
        </form>
      )}
      {over && (
        <div className={`dd-answer${points ? '' : ' missed'}`} role="status">
          <small>{points ? `Solved with ${6 - points} ${points === 5 ? 'clue' : 'clues'}` : 'The answer was'}</small>
          <h2>{item.answer}</h2>
          <p>{item.learn}</p>
          <div className="st-actions"><button type="button" className="btn btn-p" onClick={share}>{copied ? 'Copied' : 'Share without spoilers'}</button></div>
          {isToday && <p className="st-muted">Come back tomorrow for the next patient.</p>}
        </div>
      )}
    </section>
  )
}
