import { useEffect, useEffectEvent, useState } from 'react'
import { clock } from '../../lib/clock.js'
import { makeQuestion } from '../../lib/studyEngine.js'
import ReportCard from './ReportCard.jsx'
import { Options } from './StudySession.jsx'

// Like the real thing: no feedback until the end, then a full review.
export default function PracticeTest({ title = 'Practice test', cards, pool, seconds, onAnswer, onFinish, onExit }) {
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
    if (onAnswer) questions.forEach(({ card }, i) => { if (answers[i]) onAnswer(card, isRight(i) ? 'correct' : 'wrong') })
    onFinish(score, questions.length)
    setFinished(true)
  }

  function quit() {
    if (!answered || window.confirm('Quit this test? Your answers will be lost.')) onExit()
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
    const topics = byTopic(questions.map((q, i) => ({ name: q.card.topic, right: isRight(i) })))
    return (
      <div className="st-panel st-session">
        <div className="ph-eye">{title}</div>
        <h1>{Math.round((score / questions.length) * 100)}%</h1>
        <p className="st-big">{score} of {questions.length} correct</p>
        {topics.length > 1 && (
          <div className="st-weights">
            {topics.map((topic) => <div key={topic.name}><span>{topic.name}</span><div className="st-bar"><span style={{ width: `${(topic.right / topic.total) * 100}%` }} /></div><strong>{topic.right}/{topic.total}</strong></div>)}
          </div>
        )}
        {missed.length > 0 ? (
          <>
            <p className="st-muted">Review what you missed.{onAnswer && ' Wrong answers are now in your weak cards.'}</p>
            <ul className="st-list">
              {missed.map((q) => (
                <li key={q.card.id}>
                  <strong>{q.prompt}</strong>
                  <span className="st-wrong-text">{q.given ? `You said: ${q.given}` : 'Left blank'}</span>
                  <span className="st-right-text">Answer: {q.answer}</span>
                  {q.card.why && <span>{q.card.why}</span>}
                  {onAnswer && <ReportCard card={q.card} />}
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
        <div className="ph-eye">{title}</div>
        {end && <strong className="st-clock" role="timer">{clock(left)}</strong>}
        <button type="button" className="st-link" onClick={quit}>Quit without saving</button>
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

// Weakest topics first, so students see what to work on.
function byTopic(results) {
  const topics = new Map()
  results.forEach(({ name, right }) => {
    if (!name) return
    const topic = topics.get(name) || { name, right: 0, total: 0 }
    topic.right += right ? 1 : 0
    topic.total += 1
    topics.set(name, topic)
  })
  return [...topics.values()].sort((a, b) => a.right / a.total - b.right / b.total)
}
