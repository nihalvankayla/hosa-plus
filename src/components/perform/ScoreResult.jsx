import { clock } from '../../lib/clock.js'
import { attemptsAt, lostPoints, passes, percentOf } from '../../lib/scores.js'

// One finished judging: score, where the points went, and progress over time.
export default function ScoreResult({ judging, sheet, judgings, children }) {
  const lost = lostPoints(judging.items)
  const tries = attemptsAt(judgings, judging.sheet_id)
  const isSkill = sheet?.kind === 'skill'
  const passed = passes(judging)
  const short = Math.ceil(judging.possible * 0.7) - judging.total
  return (
    <section className="st-panel pf-result">
      <div className="ph-eye">{judging.mock ? 'Mock competition' : judging.judge === 'You' ? 'You judged yourself' : `Judged by ${judging.judge}`} · {new Date(judging.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
      <div className="pf-score">
        <div className="pf-ring" style={{ '--p': percentOf(judging), '--c': isSkill && !passed ? 'var(--maroon)' : 'var(--navy)' }}><strong>{percentOf(judging)}%</strong></div>
        <div>
          <h2>{sheet?.name || judging.sheet_id}</h2>
          <p className="st-big">{judging.total} of {judging.possible} points{judging.seconds > 0 && ` in ${clock(judging.seconds)}`}</p>
          {isSkill && <p className={passed ? 'pf-pass' : 'pf-fail'}>{passed ? 'Above the 70% needed to place.' : `${short} more ${short === 1 ? 'point' : 'points'} would reach the 70% you need.`}</p>}
        </div>
      </div>
      {tries.length > 1 && (
        <div className="ts-chart" role="img" aria-label={`Scores over time: ${tries.map((item) => `${percentOf(item)}%`).join(', ')}`}>
          {tries.slice(-10).map((item) => <div key={item.id}><small>{percentOf(item)}</small><span style={{ height: `${Math.max(3, percentOf(item))}%`, opacity: item.id === judging.id ? 1 : 0.45 }} /></div>)}
        </div>
      )}
      {judging.comments && <blockquote className="pf-quote">{judging.comments}</blockquote>}
      <h3>{lost.length ? 'Where you lost points' : 'You got every point!'}</h3>
      <ul className="pf-lost">{lost.map((item, index) => <li key={index}><em>-{item.lost}</em><span>{item.text}</span></li>)}</ul>
      {children}
    </section>
  )
}
