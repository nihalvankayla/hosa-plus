import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Options } from '../components/study/StudySession.jsx'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { estimateScore } from '../lib/coach.js'
import { makeQuestion, pickTest } from '../lib/studyEngine.js'

const SIZE = 20

export default function Placement() {
  const study = useStudy()
  const { event, ready, status } = study
  return (
    <div id="v-placement" className="view active st">
      <div className="ph"><div><div className="ph-eye">Smart Coach</div><h1 className="ph-title">Placement test</h1></div></div>
      {event.kind === 'project' ? <section className="st-panel"><h3>Your event has no written test</h3><p className="st-muted">Judges score your project, so get your starting score from a partner instead.</p><Link className="btn btn-p" to="/judge">Open Judge Mode</Link></section>
        : ready && status !== 'loading' ? <Test study={study} /> : <p className="st-muted" role="status">Loading your questions...</p>}
    </div>
  )
}

function Test({ study }) {
  const { event, cards, recordAnswer, saveChecks, flush } = study
  const [questions] = useState(() => pickTest(cards.filter((card) => !card.custom), event.plan, SIZE).map((card) => ({ card, ...makeQuestion(card, cards) })))
  const [index, setIndex] = useState(-1)
  const [picked, setPicked] = useState(null)
  const [answers, setAnswers] = useState([]) // { right, sure }

  function next(sure) {
    const right = picked === questions[index].answer
    const all = [...answers, { right, sure }]
    setAnswers(all)
    setPicked(null)
    if (all.length < questions.length) { setIndex(index + 1); return }
    const topics = {}
    all.forEach((answer, i) => {
      const { card } = questions[i]
      const topic = topics[card.topic] ||= { points: 0, count: 0 }
      topic.count += 1
      // A lucky guess isn't knowledge, so it counts for a quarter.
      topic.points += answer.right ? (answer.sure ? 1 : 0.25) : 0
      recordAnswer(card, answer.right ? (answer.sure ? 'correct' : 'almost') : 'wrong', { placement: true })
    })
    saveChecks('placement', Object.entries(topics).map(([name, topic]) => `${name}|${topic.points}|${topic.count}`))
    flush()
  }

  if (index < 0) {
    return (
      <section className="st-hero"><div><h2>Find your starting line</h2><p>{questions.length} questions from every part of {event.name}. After each one, say whether you were sure or guessing. Be honest, because lucky guesses hide the topics you need. You won&apos;t see answers until the end.</p><button type="button" className="st-cta" onClick={() => setIndex(0)}>Start</button></div></section>
    )
  }
  if (answers.length === questions.length) return <Result study={study} questions={questions} answers={answers} />
  const question = questions[index]
  return (
    <section className="st-panel st-session">
      <div className="st-bar"><span style={{ width: `${(index / questions.length) * 100}%` }} /></div>
      <p className="st-count">Question {index + 1} of {questions.length}</p>
      <h2 className="st-question">{question.prompt}</h2>
      <Options question={question} picked={picked} onPick={setPicked} reveal={false} />
      <div className="co-sure"><button type="button" disabled={picked === null} onClick={() => next(true)}>I&apos;m sure</button><button type="button" disabled={picked === null} onClick={() => next(false)}>Guessing</button></div>
      <button type="button" className="st-link" onClick={() => { setPicked(null); next(false) }}>I don&apos;t know this one</button>
    </section>
  )
}

function Result({ study, questions, answers }) {
  const { planWeek, isWeekPlanned, loaded } = usePlanner()
  const estimate = estimateScore(study)
  const right = answers.filter((answer) => answer.right).length
  const lucky = answers.filter((answer) => answer.right && !answer.sure).length
  const unaware = answers.filter((answer) => !answer.right && answer.sure).length
  const topics = Object.entries(questions.reduce((all, { card }, i) => {
    const topic = all[card.topic] || { right: 0, count: 0 }
    return { ...all, [card.topic]: { right: topic.right + (answers[i].right && answers[i].sure ? 1 : 0), count: topic.count + 1 } }
  }, {})).sort((a, b) => a[1].right / a[1].count - b[1].right / b[1].count)
  return (
    <>
      <section className="st-hero"><div><h2>Your starting line: about {estimate?.now ?? Math.round((right / answers.length) * 100)}%</h2><p>{right} of {answers.length} right{lucky ? `, and ${lucky} of those ${lucky === 1 ? 'was a guess' : 'were guesses'}` : ''}. {estimate?.best > estimate?.now ? `Study every day and this could reach ${estimate.best}% by March 4.` : ''}</p><Link className="st-cta co-cta" to="/study?start=session">Start your first session</Link></div></section>
      <section className="st-panel">
        <h3>What you know for sure</h3>
        <div className="st-weights">{topics.map(([name, topic]) => <div key={name}><span>{name}</span><div className="st-bar"><span style={{ width: `${(topic.right / topic.count) * 100}%` }} /></div><strong>{topic.right}/{topic.count}</strong></div>)}</div>
        {unaware > 0 && <p><strong>Watch these:</strong> you were sure about {unaware} {unaware === 1 ? 'answer that was' : 'answers that were'} wrong. Those hurt most on test day because you won&apos;t double-check them. They&apos;re now first in your reviews.</p>}
        <p className="st-muted">This is an estimate from a short test. It gets more accurate as you study.</p>
        <div className="st-actions">{!isWeekPlanned && <button type="button" className="btn btn-p" disabled={!loaded} onClick={planWeek}>Plan my week</button>}<Link className="btn btn-o" to="/coach">See my next step</Link></div>
      </section>
    </>
  )
}
