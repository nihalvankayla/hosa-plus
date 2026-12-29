import { useEffect, useEffectEvent, useState } from 'react'
import { clock } from '../../lib/clock.js'
import { makeQuestion } from '../../lib/studyEngine.js'
import { useKeys } from '../../lib/useKeys.js'
import ReportCard from './ReportCard.jsx'
import { Options } from './StudySession.jsx'

// Like the real thing: no feedback until the end, then a full review.
// onSave keeps the unfinished test on the device after every answer; `resume` brings one back.
export default function PracticeTest({ title = 'Practice test', cards, pool, seconds, resume, onSave, onAnswer, onFinish, onExit, onRetry }) {
  const [questions] = useState(() => resume?.questions || cards.map((card) => ({ card, ...makeQuestion(card, pool) })))
  const [answers, setAnswers] = useState(resume?.answers || {})
  const [flags, setFlags] = useState(resume?.flags || [])
  const [index, setIndex] = useState(resume?.index || 0)
  const [finished, setFinished] = useState(false)
  const [length] = useState(resume ? resume.seconds : seconds)
  const [end] = useState(() => (resume ? resume.end : seconds ? Date.now() + seconds * 1000 : null))
  const [left, setLeft] = useState(() => (end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : null))

  const isRight = (i) => answers[i] === questions[i].answer
  const score = questions.filter((_, i) => isRight(i)).length
  const answered = Object.keys(answers).length
  const blank = questions.length - answered
  const flagged = flags.includes(index)
  // On a timed test, how many questions behind an even pace?
  const behind = end ? Math.floor(((length - left) / length) * questions.length) - answered : 0

  const save = useEffectEvent(() => onSave?.({ title, seconds: length, questions, answers, flags, index, end }))
  useEffect(() => { if (!finished) save() }, [answers, flags, index, finished])

  function finish() {
    // Blank answers lower the score but say nothing about whether the student knows the card.
    if (onAnswer) questions.forEach(({ card }, i) => { if (answers[i]) onAnswer(card, isRight(i) ? 'correct' : 'wrong') })
    onSave?.(null)
    onFinish(score, questions.length)
    setFinished(true)
  }

  function quit() {
    if (onSave && !answered) onSave(null)
    if (onSave || !answered || window.confirm('Quit this test? Your answers will be lost.')) onExit()
  }
  const pick = (option) => setAnswers((current) => ({ ...current, [index]: option }))
  const flag = () => setFlags(flagged ? flags.filter((own) => own !== index) : [...flags, index])
  const go = (to) => { if (to >= 0 && to < questions.length) setIndex(to) }
  useKeys((key) => {
    if (finished) return
    const option = questions[index].options[Number(key) - 1]
    if (option) pick(option)
    else if (key === 'ArrowRight') go(index + 1)
    else if (key === 'ArrowLeft') go(index - 1)
    else if (key.toLowerCase() === 'f') flag()
  })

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
        <div className="st-actions">
          <button type="button" className="btn btn-p" onClick={onExit}>Done</button>
          {onRetry && missed.length > 0 && <button type="button" className="btn btn-o" onClick={() => onRetry(missed.map((q) => q.card))}>Retry the {missed.length === 1 ? 'one' : missed.length} I missed</button>}
        </div>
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
        <button type="button" className="st-link" onClick={quit}>{onSave ? 'Save and leave' : 'Quit without saving'}</button>
      </div>
      <div className="st-bar"><span style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      <p className="st-count">Question {index + 1} of {questions.length}{behind >= 3 && <strong className="pt-behind"> · About {behind} questions behind pace</strong>}</p>
      <h2 className="st-question">{question.prompt}</h2>
      <Options question={question} picked={answers[index] ?? null} reveal={false}
        onPick={pick} />
      <div className="st-actions">
        <button type="button" className="btn btn-o" onClick={() => go(index - 1)} disabled={index === 0}>Back</button>
        {!isLast && <button type="button" className="btn btn-p" onClick={() => go(index + 1)}>{answers[index] ? 'Next' : 'Skip'}</button>}
        <button type="button" className={`btn btn-o pt-flag${flagged ? ' on' : ''}`} aria-pressed={flagged} onClick={flag}>{flagged ? 'Flagged' : 'Flag for later'}</button>
        {(isLast || !blank) && (
          <button type="button" className="btn btn-p" disabled={!answered}
            onClick={() => { const loose = [blank && `${blank} blank`, flags.length && `${flags.length} flagged`].filter(Boolean); if (!loose.length || window.confirm(`You still have ${loose.join(' and ')}. Finish anyway?`)) finish() }}>Finish test</button>
        )}
      </div>
      <div className="pt-map" role="group" aria-label="Jump to a question">
        {questions.map((q, i) => <button type="button" key={q.card.id} aria-current={i === index} aria-label={`Question ${i + 1}${answers[i] ? ', answered' : ''}${flags.includes(i) ? ', flagged' : ''}`} className={`${answers[i] ? 'done' : ''}${flags.includes(i) ? ' flag' : ''}`} onClick={() => go(i)}>{i + 1}</button>)}
      </div>
      <p className="pt-keys">Keyboard: 1 to 4 to answer, arrow keys to move, F to flag.</p>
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
