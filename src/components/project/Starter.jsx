import { useState } from 'react'

const show = (seconds) => (seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`)

// Shown when a talk or storyboard is still empty. It gives the shape and the times, never the words.
export function StartPlan({ beats, word, onStart }) {
  if (!beats.length) return null
  return (
    <section className="st-panel pb-plan">
      <div className="pb-head"><div><h3>Not sure how to start?</h3><p className="st-muted">This shape hits what judges score. It sets up {beats.length} {word}s with times and a hint on each. The words are up to you, and you can move or delete anything.</p></div><button type="button" className="btn btn-p" onClick={onStart}>Use this plan</button></div>
      <ol>{beats.map(([title, seconds, tip]) => <li key={title} style={{ '--share': seconds }}><b>{show(seconds)}</b><div><strong>{title}</strong><span>{tip}</span></div></li>)}</ol>
    </section>
  )
}
export function Tip({ beats, beat }) {
  const found = beat && beats.find(([title]) => title === beat)
  return found ? <p className="pb-tip"><strong>{found[0]}:</strong> {found[2]}</p> : null
}

export function Guide({ guide, open }) {
  const [start] = useState(open)
  if (!guide) return null
  const [questions, weak, strong, why] = guide
  return (
    <details className="pj-guide pb-guide" open={start}>
      <summary>What makes this section strong</summary>
      <p>Answer these:</p>
      <ul>{questions.map((question) => <li key={question}>{question}</li>)}</ul>
      <Example weak={weak} strong={strong} why={why} />
    </details>
  )
}
export function Example({ weak, strong, why }) {
  return (
    <>
      <div className="pb-compare"><div className="weak"><strong>Weak</strong><p>{weak}</p></div><div className="strong"><strong>Strong</strong><p>{strong}</p></div></div>
      <p className="st-muted"><b>Why it works:</b> {why} (Made-up example. Yours has to be your own.)</p>
    </>
  )
}
