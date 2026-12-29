import { useState } from 'react'
import { Link } from 'react-router-dom'
import PracticeTest from '../components/study/PracticeTest.jsx'
import ResumeTest from '../components/study/ResumeTest.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { describeEvent } from '../data/events.js'
import { cleanQuestions, parseList } from '../lib/aiJson.js'
import { askGemini, getAiErrorMessage } from '../lib/gemini.js'
import { makeMathTest } from '../lib/labs/mathTest.js'
import { clearTest, readTest, writeTest } from '../lib/savedTest.js'
import { dayKey, makeTest, shuffle, testSize } from '../lib/studyEngine.js'

const QUESTION_COUNT = 10
const MATH_COUNT = 50
const MIN_QUESTIONS = 6 // a slightly short test is better than wasting one of the day's AI questions

export default function Testing() {
  const { user } = useAccount()
  const { event, cards, progress, stats, ready, deckError, today, recordAnswer, recordTest, flush } = useStudy()
  const storageKey = `hosa-plus-ai-test-${user.id}`
  const [test, setTest] = useState(null) // { id, questions, seconds, kind }
  const [paused, setPaused] = useState(() => readTest(user.id, event.id))
  const [saved, setSaved] = useState(() => readDailyTest(storageKey))
  const [writing, setWriting] = useState(false)
  const [error, setError] = useState('')
  const size = testSize(cards, event)
  const todaysAi = saved?.date === today && saved.eventId === event.id && saved.questions?.length >= MIN_QUESTIONS ? saved.questions : null

  const canReplace = () => !paused || window.confirm('You have a test in progress. Start a new one and throw that one away?')
  const start = (count, timed) => { if (canReplace()) setTest({ id: Date.now(), ...makeTest(cards, event, count, timed, progress) }) }
  const startAi = (questions) => { if (canReplace()) setTest({ id: Date.now(), kind: 'ai', questions: questions.map(toCard), seconds: null }) }
  const startMath = () => { if (canReplace()) setTest({ id: Date.now(), kind: 'math', questions: makeMathTest(MATH_COUNT), seconds: event.minutes * 60 }) }
  const isMade = test?.kind === 'ai' || test?.kind === 'math' // not cards in the deck, so they only count as a test score
  const keep = (draft) => { if (draft) writeTest(user.id, event.id, { ...draft, kind: test.kind }); else clearTest(user.id, event.id) }
  const close = () => { flush(); setTest(null); setPaused(readTest(user.id, event.id)) }

  async function openAiTest() {
    setError('')
    if (todaysAi) { startAi(todaysAi); return }
    setWriting(true)
    try {
      const answer = await askGemini(buildQuestionPrompt(event), 'You write difficult HOSA practice questions for high school competitors. Return compact JSON only, with no other text. Each question has exactly 4 options, one correct answer copied exactly from the options, and a brief explanation.')
      const questions = cleanQuestions(parseList(answer), QUESTION_COUNT)
      if (questions.length < MIN_QUESTIONS) throw Object.assign(new Error('The AI did not write enough usable questions. Please try again.'), { readable: true })
      const record = { date: dayKey(), eventId: event.id, questions }
      setSaved(record)
      try {
        localStorage.setItem(storageKey, JSON.stringify(record))
      } catch {
        // Storage is full or blocked: the test still works until the page closes.
      }
      startAi(questions)
    } catch (problem) {
      console.error(problem)
      setError(getAiErrorMessage(problem))
    } finally {
      setWriting(false)
    }
  }

  if (test) {
    return (
      <Page event={event}>
        <PracticeTest key={test.id} title={test.retry ? 'Second try' : test.kind === 'ai' ? 'AI challenge test' : test.kind === 'math' ? 'All-new math test' : 'Practice test'} cards={test.questions} pool={cards} seconds={test.seconds} resume={test.resume}
          onAnswer={isMade ? undefined : recordAnswer}
          // A second try at missed questions is practice, so it doesn't change the score chart.
          onSave={test.retry ? undefined : keep}
          onFinish={(score, total) => { if (!test.retry) recordTest(score, total, test.kind) }}
          onRetry={(missed) => setTest({ id: Date.now(), kind: test.kind, retry: true, questions: shuffle(missed), seconds: null })}
          onExit={close} />
      </Page>
    )
  }

  if (event.kind === 'project') {
    return <Page event={event}><section className="st-panel"><h3>Your event has no written test</h3><p className="st-muted">You&apos;re judged on your project and presentation.</p><Link className="btn btn-p" to="/project">Open my project</Link></section></Page>
  }
  if (deckError) return <Page event={event}><p className="st-error" role="alert">Your questions didn&apos;t load. Check your connection, then refresh the page.</p></Page>
  if (!ready) return <Page event={event}><p className="st-muted">Loading your questions...</p></Page>

  return (
    <Page event={event}>
      {paused && <ResumeTest test={paused} onResume={() => setTest({ id: Date.now(), kind: paused.kind, resume: paused })} onDelete={() => { clearTest(user.id, event.id); setPaused(null) }} />}
      <div className="st-grid">
        <section className="st-panel">
          <h3>Quick test</h3>
          <p className="st-muted">10 mixed questions, starting with ones you haven&apos;t seen. No time limit.</p>
          <button type="button" className="btn btn-p" onClick={() => start(10)}>Start quick test</button>
        </section>
        <section className="st-panel">
          <h3>Full timed test</h3>
          <p className="st-muted">{size} questions at the same pace as the real test{event.plan ? ', with the same topic mix' : ''}.</p>
          <button type="button" className="btn btn-p" onClick={() => start(size, true)}>Start full test</button>
        </section>
        {event.id === 'medical-math' && (
          <section className="st-panel">
            <h3>All-new math test</h3>
            <p className="st-muted">{MATH_COUNT} problems nobody has seen before, in {event.minutes} minutes. Take as many as you want. The numbers change every time.</p>
            <button type="button" className="btn btn-p" onClick={startMath}>Start a new one</button>
          </section>
        )}
        <section className="st-panel">
          <h3>AI challenge test</h3>
          <p className="st-muted">{todaysAi ? 'Today\'s test is ready. You can take it again for free.' : '10 harder, brand-new questions once a day. Uses 1 of your 5 daily AI questions.'}</p>
          <button type="button" className="btn btn-o" onClick={openAiTest} disabled={writing}>{writing ? 'Writing your test...' : todaysAi ? 'Take today\'s test' : 'Write my test'}</button>
          {error && <p className="st-error" role="alert">{error}</p>}
        </section>
      </div>
      <Scores tests={stats.tests} />
    </Page>
  )
}

function Page({ event, children }) {
  return (
    <div id="v-testing" className="view active st">
      <div className="ph"><div><div className="ph-eye">Testing</div><h1 className="ph-title">{event.name}</h1></div></div>
      {children}
    </div>
  )
}

const percent = (test) => Math.round((test.score / test.total) * 100)
const typeOf = (test) => (test.kind === 'ai' ? 'AI challenge' : test.kind === 'math' ? 'New math test' : test.total > 10 ? 'Full test' : 'Quick test')

function Scores({ tests }) {
  if (!tests.length) return <section className="st-panel"><h3>Your scores</h3><p className="st-muted">Finish a test and your scores will show up here.</p></section>
  const recent = tests.slice(-12)
  const best = Math.max(...tests.map(percent))
  const average = Math.round(recent.reduce((sum, test) => sum + percent(test), 0) / recent.length)
  return (
    <section className="st-panel">
      <h3>Your scores</h3>
      <p className="st-muted">Best {best}% · Average of your last {recent.length}: {average}%</p>
      <div className="ts-chart" role="img" aria-label={`Recent scores: ${recent.map((test) => `${percent(test)}%`).join(', ')}`}>
        {recent.map((test) => <div key={test.at}><small>{percent(test)}</small><span style={{ height: `${Math.max(3, percent(test))}%` }} /></div>)}
      </div>
      <ul className="st-tests">
        {recent.slice(-6).reverse().map((test) => (
          <li key={test.at}><span>{new Date(test.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {typeOf(test)}</span><span>{test.score} of {test.total}</span><strong>{percent(test)}%</strong></li>
        ))}
      </ul>
    </section>
  )
}

const toCard = (question, index) => ({
  id: `ai-${index}`, kind: 'question', term: question.question, definition: question.answer,
  wrong: question.options.filter((option) => option !== question.answer), why: question.explanation,
})

function buildQuestionPrompt(event) {
  return [
    `Write exactly ${QUESTION_COUNT} hard practice questions for this event. ${describeEvent(event)} Spread the questions across the test topics by weight.`,
    'Use realistic competition-level wording and avoid easy definition-only questions unless the term is unusually subtle.',
    'Return a JSON array only. Each item must be {"question":"...","options":["...","...","...","..."],"answer":"...","explanation":"..."}',
    'Keep each question under 35 words and each explanation under 18 words.',
  ].join(' ')
}

function readDailyTest(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
