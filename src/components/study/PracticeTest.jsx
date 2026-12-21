import { useEffect, useEffectEvent, useState } from 'react'
import { clock } from '../../lib/clock.js'
import { makeQuestion } from '../../lib/studyEngine.js'
import { Options } from './StudySession.jsx'

// Like the real thing: no feedback until the end, then a full review.
export default function PracticeTest({ cards, pool, seconds, onAnswer, onFinish, onExit }) {
  const [questions] = useState(() => cards.map((card) => ({ card, ...makeQuestion(card, pool) })))
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [end] = useState(() => (seconds ? Date.now() + seconds * 1000 : null))
  const [left, setLeft] = useState(seconds)

  const isRight = (i) => answers[i] === questions[i].answer
  const score = questions.filter((_, i) => isRight(i)).length
  const answered = Object.keys(answers).length
  const blank = questions.length - answered

  function finish() {
    // Blank answers lower the score but say nothing about whether the student knows the card.
    questions.forEach(({ card }, i) => { if (answers[i]) onAnswer(card, isRight(i) ? 'correct' : 'wrong') })
    onFinish(score, questions.length)
    setFinished(true)
  }

  const tick = useEffectEvent(() => {
    const now = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    setLeft(now)
    if (!now) finish()
  })
  useEffect(() => {
    if (!end || finished) return undefined
    const timer = setInterval(() => tick(), 500)
    return () => clearInterval(timer)
  }, [end, finished])

  if (finished) {
    const missed = questions.map((q, i) => ({ ...q, given: answers[i] })).filter((q) => q.given !== q.answer)
    return (
      <div className="st-panel st-session">
        <div className="ph-eye">Practice test</div>
        <h1>{Math.round((score / questions.length) * 100)}%</h1>
        <p className="st-big">{score} of {questions.length} correct</p>
        {missed.length > 0 ? (
          <>
            <p className="st-muted">Review what you missed. Wrong answers are now in your weak cards.</p>
            <ul className="st-list">
              {missed.map((q) => (
                <li key={q.card.id}>
                  <strong>{q.prompt}</strong>
                  <span className="st-wrong-text">{q.given ? `You said: ${q.given}` : 'Left blank'}</span>
                  <span className="st-right-text">Answer: {q.answer}</span>
                  {q.card.why && <span>{q.card.why}</span>}
                </li>
              ))}
            </ul>
          </>
        ) : <p className="st-muted">Perfect score!</p>}
        <div className="st-actions"><button type="button" className="btn btn-p" onClick={onExit}>Done</button></div>
      </div>
    )
  }

  const question = questions[index]
  const isLast = index === questions.length - 1
  return (
    <div className="st-panel st-session">
      <div className="st-session-top">
        <div className="ph-eye">Practice test</div>
        {end && <strong className="st-clock" role="timer">{clock(left)}</strong>}
        <button type="button" className="st-link" onClick={onExit}>Quit without saving</button>
      </div>
      <div className="st-bar"><span style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      <p className="st-count">Question {index + 1} of {questions.length}</p>
      <h2 className="st-question">{question.prompt}</h2>
      <Options question={question} picked={answers[index] ?? null} reveal={false}
        onPick={(option) => setAnswers((current) => ({ ...current, [index]: option }))} />
      <div className="st-actions">
        <button type="button" className="btn btn-o" onClick={() => setIndex(index - 1)} disabled={index === 0}>Back</button>
        {!isLast && <button type="button" className="btn btn-p" onClick={() => setIndex(index + 1)}>{answers[index] ? 'Next' : 'Skip'}</button>}
        {(isLast || !blank) && (
          <button type="button" className="btn btn-p" disabled={!answered}
            onClick={() => { if (!blank || window.confirm(`${blank} left blank. Finish anyway?`)) finish() }}>Finish test</button>
        )}
      </div>
    </div>
  )
}
