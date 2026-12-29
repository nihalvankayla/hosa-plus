import { useState } from 'react'

// Frame shared by every trainer: progress, score, and a way out.
export function Round({ title, step, total, right, onExit, children }) {
  return (
    <div className="st-panel lb-round">
      <div className="st-session-top"><div className="ph-eye">{title}</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
      {total && <div className="st-bar"><span style={{ width: `${(step / total) * 100}%` }} /></div>}
      {total && <p className="st-count">{Math.min(step + 1, total)} of {total}{right !== undefined && ` · ${right} right`}</p>}
      {children}
    </div>
  )
}

export function Done({ title, done, total, note, onAgain, onExit, children }) {
  return (
    <div className="st-panel st-session">
      <div className="ph-eye">{title}</div>
      <h1>{total ? `${Math.round((done / total) * 100)}%` : done}</h1>
      <p className="st-big">{note || `${done} of ${total}`}</p>
      {children}
      <div className="st-actions"><button type="button" className="btn btn-p" onClick={onAgain}>Go again</button><button type="button" className="btn btn-o" onClick={onExit}>Done</button></div>
    </div>
  )
}

// Runs a set number of made-up questions, then reports the score once.
// eslint-disable-next-line react-refresh/only-export-components
export function useRounds(total, make, onFinish) {
  const [state, setState] = useState(() => ({ index: 0, right: 0, item: make(0, 0), startedAt: Date.now(), finished: false }))
  function next(wasRight) {
    const right = state.right + (wasRight ? 1 : 0)
    const index = state.index + 1
    if (index < total) { setState({ ...state, index, right, item: make(index, right) }); return }
    onFinish(right, total, Math.round((Date.now() - state.startedAt) / 1000))
    setState({ ...state, index, right, finished: true })
  }
  const again = () => setState({ index: 0, right: 0, item: make(0, 0), startedAt: Date.now(), finished: false })
  return { ...state, total, next, again }
}

export function Choices({ options, answer, picked, onPick, show = (option) => option }) {
  return (
    <div className="lb-choices">
      {options.map((option, index) => <button type="button" key={index} disabled={picked !== null} onClick={() => onPick(option)} className={picked === null ? '' : option === answer ? 'right' : option === picked ? 'wrong' : ''}>{show(option)}</button>)}
    </div>
  )
}

export function Verdict({ right, title, children, onNext, label = 'Next' }) {
  return <div className={`lb-verdict ${right ? 'right' : 'wrong'}`} role="status"><strong>{title || (right ? 'Right!' : 'Not quite.')}</strong> {children}<div className="st-actions"><button type="button" className="btn btn-p" autoFocus onClick={onNext}>{label}</button></div></div>
}
