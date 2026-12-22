import { useState } from 'react'
import { checkAnswer, makeProblem, MATH_TYPES } from '../../lib/labs/math.js'
import { Done, Round, Verdict } from './shared.jsx'

const SET = 10

// Problems get harder after two right in a row and easier after a miss.
export default function MathLab({ onFinish, onExit }) {
  const [types, setTypes] = useState(() => new Set(MATH_TYPES))
  const [run, setRun] = useState(null) // { index, right, level, streak, problem, startedAt, misses }
  const [text, setText] = useState('')
  const [verdict, setVerdict] = useState(null)

  const deal = (level) => makeProblem([...types][Math.floor(Math.random() * types.size)], level)
  const begin = () => { setRun({ index: 0, right: 0, level: 1, streak: 0, problem: deal(1), startedAt: Date.now(), misses: [] }); setVerdict(null); setText('') }

  if (!run) {
    return (
      <div className="st-panel lb-round">
        <div className="st-session-top"><div className="ph-eye">Endless Math</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <h2>What do you want to practice?</h2>
        <p className="st-muted">Every problem is new. Get two right in a row and they get harder. Use a basic calculator, like at competition.</p>
        <div className="pl-filters">{MATH_TYPES.map((type) => <button type="button" key={type} aria-pressed={types.has(type)} onClick={() => setTypes((current) => { const next = new Set(current); if (!next.delete(type)) next.add(type); return next })}>{type}</button>)}</div>
        <button type="button" className="btn btn-p" disabled={!types.size} onClick={begin}>Start {SET} problems</button>
      </div>
    )
  }
  if (run.index >= SET) {
    return (
      <Done title="Endless Math" done={run.right} total={SET} onAgain={() => setRun(null)} onExit={onExit}>
        {run.misses.length > 0 && <ul className="st-list">{run.misses.map((miss) => <li key={miss.q}><strong>{miss.q}</strong><span className="st-right-text">{miss.answer.toLocaleString('en-US', { maximumFractionDigits: 6 })} {miss.unit}</span><span>{miss.steps.join('. ')}</span></li>)}</ul>}
      </Done>
    )
  }

  const { problem } = run
  function check(event) {
    event.preventDefault()
    const right = checkAnswer(problem, text)
    if (right !== null && !verdict) setVerdict({ right })
  }
  function next() {
    const streak = verdict.right ? run.streak + 1 : 0
    const level = verdict.right ? (streak >= 2 ? Math.min(3, run.level + 1) : run.level) : Math.max(1, run.level - 1)
    const index = run.index + 1
    const right = run.right + (verdict.right ? 1 : 0)
    if (index === SET) onFinish(right, SET, Math.round((Date.now() - run.startedAt) / 1000))
    setRun({ ...run, index, right, level, streak: streak >= 2 ? 0 : streak, problem: deal(level), misses: verdict.right ? run.misses : [...run.misses, problem] })
    setVerdict(null)
    setText('')
  }
  return (
    <Round title={`${problem.type} · level ${problem.level}`} step={run.index} total={SET} right={run.right} onExit={onExit}>
      <h2 className="st-question">{problem.q}</h2>
      <form className="lb-answer" onSubmit={check}>
        <input key={run.index} className="st-input" inputMode="decimal" autoComplete="off" autoFocus aria-label="Your answer" value={text} disabled={Boolean(verdict)} onChange={(e) => setText(e.target.value)} />
        <span>{problem.unit}</span>
        {!verdict && <button type="submit" className="btn btn-p" disabled={!/\d/.test(text)}>Check</button>}
      </form>
      {verdict && <Verdict right={verdict.right} onNext={next}>{!verdict.right && <>The answer is <b>{problem.answer.toLocaleString('en-US', { maximumFractionDigits: 6 })} {problem.unit}</b>.</>}<ol className="lb-steps">{problem.steps.map((step) => <li key={step}>{step}</li>)}</ol></Verdict>}
    </Round>
  )
}
