import { useEffect, useRef, useState } from 'react'
import { LEVELS, PASSING, possible } from '../../data/sheets.js'
import { clock } from '../../lib/clock.js'
import { useStopwatch } from '../../lib/useTimer.js'

// The judge's view: a timer, one row per item, a running score, and comments.
export default function ScoreSheet({ sheet, performer, onSubmit, onExit }) {
  const [given, setGiven] = useState({})
  const [comments, setComments] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const timer = useStopwatch()
  const limit = sheet.minutes ? sheet.minutes * 60 : null
  const left = limit === null ? null : limit - timer.seconds
  const isRubric = sheet.kind === 'rubric'
  const most = possible(sheet)
  const earned = Object.values(given).reduce((sum, points) => sum + points, 0)
  const unscored = isRubric ? sheet.items.length - Object.keys(given).length : 0
  const warned = useRef(false)

  useEffect(() => {
    if (left !== null && left <= 60 && left > 0 && timer.running && !warned.current) {
      warned.current = true
      navigator.vibrate?.(300)
    }
  }, [left, timer.running])

  function award(index, points) {
    setGiven((current) => {
      const next = { ...current }
      if (!isRubric && next[index]) delete next[index]
      else next[index] = points
      return next
    })
  }

  async function submit() {
    setBusy(true)
    setError('')
    timer.pause()
    try {
      await onSubmit(sheet.items.map(([text, points], index) => [text.slice(0, 300), points, given[index] || 0]), comments.trim(), timer.seconds)
    } catch (problem) {
      console.error(problem)
      setError(problem.shown || 'The score did not send. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <div className="pf-sheet">
      <header className={`pf-judgebar${left !== null && left <= 60 ? ' warn' : ''}`}>
        <div><small>{performer ? `Judging ${performer}` : 'Judging yourself'}</small><strong>{sheet.name}</strong></div>
        <div className="pf-clock" role="timer">
          <strong>{clock(left === null ? timer.seconds : Math.abs(left))}</strong>
          <small>{left === null ? 'time' : left < 0 ? 'over time' : left <= 60 && timer.running ? '1 minute left' : 'left'}</small>
        </div>
        <button type="button" className="btn pf-light" onClick={timer.running ? timer.pause : timer.start}>{timer.running ? 'Pause' : timer.seconds ? 'Resume' : 'Start time'}</button>
      </header>

      <div className="pf-running">
        <div className="st-bar">
          <span style={{ width: `${(earned / most) * 100}%` }} />
          {!isRubric && <i style={{ left: `${PASSING * 100}%` }} title="70% needed to pass" />}
        </div>
        <strong>{earned} / {most}</strong>
      </div>
      <p className="st-muted">{isRubric ? 'Pick a level for every item.' : 'Tap each step you SEE done completely. HOSA gives all the points or none.'}{sheet.estimated && ' Points per step are estimates.'}</p>

      <ol className="pf-items">
        {sheet.items.map(([text, points, look], index) => (isRubric ? (
          <li key={text} className="pf-level">
            <div><strong>{text}</strong><small>{look}</small><em>{given[index] ?? '–'} / {points}</em></div>
            <div role="group" aria-label={text}>
              {LEVELS.map(([name, share]) => {
                const value = Math.round(points * share)
                return <button type="button" key={name} aria-pressed={given[index] === value} onClick={() => award(index, value)}><b>{value}</b>{name}</button>
              })}
            </div>
          </li>
        ) : (
          <li key={index}>
            <button type="button" aria-pressed={Boolean(given[index])} onClick={() => award(index, points)}><i aria-hidden="true">{given[index] ? '✓' : ''}</i><span>{text}</span><em>{points}</em></button>
          </li>
        )))}
      </ol>

      <label className="st-label" htmlFor="judge-comments">Comments</label>
      <textarea id="judge-comments" className="st-input" rows={3} maxLength={2000} placeholder="One thing they did well, and one thing to fix" value={comments} onChange={(e) => setComments(e.target.value)} />
      {error && <p className="st-error" role="alert">{error}</p>}
      <div className="st-actions">
        <button type="button" className="btn btn-p" disabled={busy || unscored > 0} onClick={submit}>{busy ? 'Saving...' : unscored ? `${unscored} left to score` : `Finish: ${earned} / ${most}`}</button>
        <button type="button" className="st-link" onClick={() => { if (!Object.keys(given).length || window.confirm('Leave without saving this score?')) onExit() }}>Leave</button>
      </div>
    </div>
  )
}
