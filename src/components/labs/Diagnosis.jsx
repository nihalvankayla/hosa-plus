import { useState } from 'react'
import { CASES } from '../../data/diagnoses.js'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { caseAt, diagnosisResults, isRight, pickCase, suggest } from '../../lib/diagnosis.js'

export default function Diagnosis({ onExit }) {
  const { stats, saveChecks, recordRun, flush } = useStudy()
  const saved = stats.checks.diagnosis?.done || []
  const results = diagnosisResults(saved)
  const [round, setRound] = useState(() => ({ number: 0, index: pickCase(results) }))
  const solved = Object.values(results).filter((points) => points > 0)
  function finish(points) {
    const { answer } = caseAt(round.index)
    saveChecks('diagnosis', [...saved.filter((entry) => !entry.startsWith(`${answer}:`)), `${answer}:${points}`])
    recordRun({ skill: 'lab:diagnosis', done: points, total: 5, seconds: 0 })
    flush()
  }
  return (
    <div className="dd-case">
      <div className="st-panel">
        <div className="st-session-top"><div className="ph-eye">Mystery Diagnosis · {solved.length} of {CASES.length} solved</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <Case key={round.number} item={caseAt(round.index)} onFinish={finish} onNext={() => setRound((current) => ({ number: current.number + 1, index: pickCase(diagnosisResults(stats.checks.diagnosis?.done)) }))} />
      </div>
    </div>
  )
}

function Case({ item, onFinish, onNext }) {
  const [guesses, setGuesses] = useState([])
  const [text, setText] = useState('')
  const won = guesses.some((guess) => isRight(guess, item))
  const over = won || guesses.length >= 5
  const points = won ? 6 - guesses.length : 0
  const open = over ? 5 : guesses.length + 1
  const choices = suggest(text, guesses)
  function guess(name) {
    const next = [...guesses, name]
    setGuesses(next)
    setText('')
    if (isRight(name, item)) onFinish(6 - next.length)
    else if (next.length === 5) onFinish(0)
  }
  return (
    <>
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
          <div className="st-actions"><button type="button" className="btn btn-p" autoFocus onClick={onNext}>Next patient</button></div>
        </div>
      )}
    </>
  )
}
