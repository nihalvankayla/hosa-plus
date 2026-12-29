import { useState } from 'react'
import { clock } from '../../lib/clock.js'

// Shown when a test was left unfinished. A timed test keeps its clock running, like the real one.
export default function ResumeTest({ test, onResume, onDelete }) {
  const [now] = useState(() => Date.now())
  const done = Object.keys(test.answers).length
  const left = test.end ? Math.ceil((test.end - now) / 1000) : null
  const expired = left !== null && left <= 0
  return (
    <section className="st-panel pt-resume">
      <div>
        <h3>{expired ? 'Time ran out on your test' : 'You have a test in progress'}</h3>
        <p className="st-muted">{done} of {test.questions.length} answered.{left > 0 && ` ${clock(left)} left, and the clock is still running.`}</p>
      </div>
      <div className="st-actions">
        <button type="button" className="btn btn-p" onClick={onResume}>{expired ? 'See my score' : 'Resume'}</button>
        <button type="button" className="st-link" onClick={() => { if (window.confirm('Throw this test away? It won’t be scored.')) onDelete() }}>Throw it away</button>
      </div>
    </section>
  )
}
