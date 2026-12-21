import { useEffect, useEffectEvent, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PracticeTest from '../components/study/PracticeTest.jsx'
import { Drafts, ProjectPlan, SelfScore } from '../components/study/ProjectPanels.jsx'
import { SkillList, SkillPractice } from '../components/study/SkillPractice.jsx'
import StudySession from '../components/study/StudySession.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { isStageDone, splitLink, stageDue } from '../lib/studyPlan.js'
import { buildQueue, cardLevel, pickTest, shuffle } from '../lib/studyEngine.js'

const FULL_TEST = 50
const LEVELS = { new: 'New', learning: 'Learning', strong: 'Strong' }
const EXTRA_NEW = 5
const PRACTICE_SIZE = 15
const SUITES = { study: 'Study Suite', presentation: 'Presentation Suite' }

export default function Study({ suite = 'study' }) {
  const study = useStudy()
  const { event, cards, skills, rubrics, drafts, today, saveDraft, progress, plan, stats, ready, status, deckError, recordAnswer, recordTest, recordRun, saveChecks, flush } = study
  const isProject = event.kind === 'project'
  const stages = skills.filter((skill) => skill.weeks)
  const tabs = suite === 'presentation'
    ? [['project', 'Project'], ['rehearse', 'Rehearse'], ['drafts', 'Drafts']]
    : [['today', 'Today'], ['practice', isProject ? 'Quiz' : 'Practice'], ...(!isProject && skills.length ? [['round2', event.round2.tab]] : []), ['progress', 'Progress'], ['cards', 'Cards']]
  const [firstTab] = tabs[0]
  const scoreName = (rubric) => `score:${event.id}:${rubric[0]}`
  const [params, setParams] = useSearchParams()
  const [activity, setActivity] = useState(null)
  const tab = tabs.some(([id]) => id === params.get('tab')) ? params.get('tab') : firstTab

  const start = (title, set) => setActivity({ id: Date.now(), title, steps: buildQueue(set, progress) })
  const startPractice = (title, list) => start(title, { due: shuffle(list).slice(0, PRACTICE_SIZE) })
  const startTest = (count, timed) => {
    const questions = pickTest(cards, event.plan, count)
    // Same pace as the real test: 50 questions in 60 (or 90) minutes.
    setActivity({ id: Date.now(), questions, seconds: timed ? Math.round((questions.length * event.minutes * 60) / FULL_TEST) : null })
  }
  const testSize = Math.min(FULL_TEST, event.plan ? cards.filter((card) => event.plan.some(([topic]) => topic === card.topic)).length : cards.length)

  // Links from My Planner and Study Plan open an activity directly, e.g. /study?start=skill:choking
  const wanted = params.get('start')
  const canStart = ready && status !== 'loading'
  const open = useEffectEvent((link) => {
    setParams({}, { replace: true })
    const [type, name] = splitLink(link)
    const skill = type === 'skill' && skills.find((item) => item.id === name)
    const topicCards = type === 'topic' ? cards.filter((card) => card.topic === name) : []
    if (type === 'session' && plan.due.length + plan.fresh.length) start("Today's session", plan)
    if (type === 'test') startTest(10)
    if (type === 'fulltest') startTest(testSize, true)
    if (skill) setActivity({ id: Date.now(), skill })
    if (topicCards.length) startPractice(name, topicCards)
  })
  useEffect(() => {
    if (!wanted || !canStart) return undefined
    const timer = setTimeout(() => open(wanted), 0)
    return () => clearTimeout(timer)
  }, [canStart, wanted])

  const exit = () => { flush(); setActivity(null) }

  if (deckError) {
    return <Page event={event} suite={suite}><div className="st-panel" role="alert"><h2>Your cards didn&apos;t load</h2><p className="st-muted">Check your connection, then refresh the page.</p></div></Page>
  }
  if (!ready) return <Page event={event} suite={suite}><p className="st-muted">Loading your cards...</p></Page>

  // Typing or checking boxes before the saved copy arrives could overwrite it.
  const waiting = status === 'loading' && <p className="st-muted">Loading your saved work...</p>

  if (activity) {
    return (
      <Page event={event} suite={suite}>
        {activity.skill && ((activity.skill.keep && waiting) || <SkillPractice key={activity.id} skill={activity.skill} checks={stats.checks} onFinish={recordRun} onCheck={saveChecks} onExit={exit} />)}
        {activity.rubric && <SelfScore key={activity.id} title={activity.rubric[0]} items={activity.rubric[1]} onFinish={(done, total) => recordRun({ skill: scoreName(activity.rubric), done, total, seconds: 0 })} onExit={exit} />}
        {activity.questions && <PracticeTest key={activity.id} cards={activity.questions} pool={cards} seconds={activity.seconds} onAnswer={recordAnswer} onFinish={recordTest} onExit={exit} />}
        {activity.steps && (
            <StudySession key={activity.id} title={activity.title} steps={activity.steps} pool={cards} onAnswer={recordAnswer} onExit={exit}>
              <button type="button" className="btn btn-o" onClick={() => startTest(10)}>Take a 10-question test</button>
            </StudySession>
          )}
      </Page>
    )
  }

  return (
    <Page event={event} suite={suite}>
      <SaveStatus />
      <div className="st-tabs" role="tablist" aria-label={SUITES[suite]}>
        {tabs.map(([id, label]) => (
          <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''}
            onClick={() => setParams(id === firstTab ? {} : { tab: id }, { replace: true })}>{label}</button>
        ))}
      </div>
      {tab === 'today' && <Today event={event} plan={plan} stats={stats} total={cards.length} onStart={start} next={stages.find((stage) => !isStageDone(stage, stats.checks))} today={today} onOpen={(skill) => setActivity({ id: Date.now(), skill })} />}
      {tab === 'practice' && (
        <Practice cards={cards} stats={stats} progress={progress} onPractice={startPractice} onTest={startTest} testSize={testSize} />
      )}
      {tab === 'project' && <ProjectPlan event={event} stages={stages} checks={stats.checks} today={today} onOpen={(skill) => setActivity({ id: Date.now(), skill })} />}
      {tab === 'rehearse' && (
        <>
          <SkillList event={event} skills={skills.filter((skill) => !skill.keep)} runs={stats.runs} checks={stats.checks} onOpen={(skill) => setActivity({ id: Date.now(), skill })} />
          <section className="st-panel">
            <h3>Score yourself like a judge</h3>
            <div className="st-topics">
              {rubrics.map((rubric) => {
                const last = stats.runs.findLast((run) => run.skill === scoreName(rubric))
                return <button type="button" key={rubric[0]} onClick={() => setActivity({ id: Date.now(), rubric })}><span>{rubric[0]}</span><small>{last ? `Last score ${Math.round((last.done / last.total) * 100)}%` : `${rubric[1].length} things judges look for`}</small></button>
              })}
            </div>
          </section>
        </>
      )}
      {tab === 'drafts' && (waiting || <Drafts event={event} drafts={drafts} rubrics={rubrics} saved={Object.fromEntries(drafts.map((draft) => [draft.id, stats.drafts[`${event.id}:${draft.id}`]]))} onSave={saveDraft} />)}
      {tab === 'round2' && <SkillList event={event} skills={skills} runs={stats.runs} checks={stats.checks} onOpen={(skill) => setActivity({ id: Date.now(), skill })} />}
      {tab === 'progress' && <Progress stats={stats} total={cards.length} />}
      {tab === 'cards' && <Cards />}
    </Page>
  )
}

function Page({ event, suite, children }) {
  return (
    <div id="v-studysuite" className="view active st">
      <div className="ph"><div><div className="ph-eye">{SUITES[suite]}</div><h1 className="ph-title">{event.name}</h1></div></div>
      {children}
    </div>
  )
}

function SaveStatus() {
  const { status, retry } = useStudy()
  if (status === 'error') {
    return (
      <div className="st-save error" role="alert">
        Your progress is saved on this device, but not to your account yet.
        <button type="button" className="st-link" onClick={retry}>Try again</button>
      </div>
    )
  }
  return <div className="st-save">{{ loading: 'Loading your progress...', saving: 'Saving...', saved: 'Progress saved to your account' }[status]}</div>
}

/* ── Today ── */
function Today({ event, plan, stats, total, onStart, next, today, onOpen }) {
  const { due, dueTotal, fresh, unseen } = plan
  const count = due.length + fresh.length
  const minutes = Math.max(1, Math.round(due.length * 0.3 + fresh.length * 0.7))

  return (
    <>
      <section className="st-hero">
        <div>
          {count > 0 ? (
            <>
              <h2>Today&apos;s session</h2>
              <p>{describe(due.length, fresh.length)} About {minutes} {minutes === 1 ? 'minute' : 'minutes'}.</p>
              {dueTotal > due.length && <p>{dueTotal - due.length} more reviews will be waiting after this one.</p>}
              <button type="button" className="st-cta" onClick={() => onStart("Today's session", { due, fresh })}>Start studying</button>
            </>
          ) : (
            <>
              <h2>You&apos;re done for today</h2>
              <p>Come back tomorrow for your next reviews. Spacing them out is what makes them stick.</p>
              {unseen.length > 0 && (
                <button type="button" className="st-cta" onClick={() => onStart('Extra new cards', { fresh: unseen.slice(0, EXTRA_NEW) })}>
                  Learn {Math.min(EXTRA_NEW, unseen.length)} more
                </button>
              )}
            </>
          )}
        </div>
        <div className="st-hero-stat"><strong>{stats.mastery}%</strong><span>mastery</span></div>
      </section>
      <div className="st-stats">
        <Stat value={stats.streak} label={stats.streak === 1 ? 'day in a row' : 'days in a row'} />
        <Stat value={`${stats.counts.strong} / ${total}`} label="cards strong" />
        <Stat value={stats.accuracy === null ? '–' : `${stats.accuracy}%`} label="answered right" />
        <Stat value={stats.studiedToday} label="answers today" />
      </div>
      {next && (
        <section className="st-panel pj-next">
          <div><h3>Next in your project: {next.name}</h3><p className="st-muted">{stats.checks[next.id]?.done.length || 0} of {next.steps.length} steps done. {stageDue(next) < today ? 'This is behind schedule, so start here.' : `Aim to finish by ${shortDate(stageDue(next))}.`}</p></div>
          <button type="button" className="btn btn-p" onClick={() => onOpen(next)}>Open</button>
        </section>
      )}
      <EventInfo event={event} />
      <section className="st-panel">
        <h3>How it works</h3>
        <ol className="st-steps">
          <li><strong>Do today&apos;s session.</strong> You&apos;ll learn a few new cards and review older ones.</li>
          <li><strong>Answer honestly.</strong> Cards you know wait longer each time: 1 day, then 3, 7, 14, and up. Cards you miss come back tomorrow.</li>
          <li><strong>Test yourself weekly.</strong> Take a practice test, then drill your weak cards.</li>
        </ol>
      </section>
    </>
  )
}

function EventInfo({ event }) {
  const team = event.team === true ? 'Team event' : event.team ? `Team of ${event.team}` : 'Individual event'
  return (
    <section className="st-panel">
      <h3>Your event</h3>
      {event.topic && <p className="st-answer"><strong>This year&apos;s topic:</strong> {event.topic}</p>}
      <ul className="st-facts">
        <li><strong>{team}</strong></li>
        {event.rounds?.map((round, index) => <li key={round}><strong>{event.rounds.length > 1 ? `Round ${index + 1}:` : 'How it works:'}</strong> {round}</li>)}
        {!event.rounds && <li><strong>Round one:</strong> 50-question test in {event.minutes} minutes{event.team ? '. Your scores are averaged.' : '.'}</li>}
        {event.round2?.text && <li><strong>Round two:</strong> {event.round2.text}</li>}
        {event.tip && <li>{event.tip}</li>}
      </ul>
      {event.plan && (
        <>
          <p className="st-muted">What&apos;s on the test. Your cards and practice tests follow this mix.</p>
          <div className="st-weights">
            {event.plan.map(([topic, percent]) => (
              <div key={topic}><span>{topic}</span><div className="st-bar"><span style={{ width: `${percent}%` }} /></div><strong>{percent}%</strong></div>
            ))}
          </div>
        </>
      )}
      <p className="st-muted"><a href={event.guide} target="_blank" rel="noreferrer">Read the official 2026-27 guidelines (PDF)</a>. State and regional rules can differ, so ask your advisor.</p>
    </section>
  )
}

function describe(due, fresh) {
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  if (due && fresh) return `${count(due, 'card')} to review and ${fresh} new.`
  return due ? `${count(due, 'card')} to review.` : `${count(fresh, 'new card')}.`
}

function Stat({ value, label }) {
  return <div className="st-stat"><strong>{value}</strong><span>{label}</span></div>
}

/* ── Practice ── */
function Practice({ cards, stats, progress, onPractice, onTest, testSize }) {
  const seen = cards.filter((card) => progress[card.id])
  return (
    <>
      <div className="st-grid">
        <section className="st-panel">
          <h3>Weak cards</h3>
          <p className="st-muted">{stats.weak.length ? `${stats.weak.length} ${stats.weak.length === 1 ? 'card' : 'cards'} you've been missing.` : 'None right now. Cards you miss will collect here.'}</p>
          <button type="button" className="btn btn-p" disabled={!stats.weak.length} onClick={() => onPractice('Weak cards', stats.weak)}>Drill weak cards</button>
        </section>
        <section className="st-panel">
          <h3>Practice test</h3>
          <p className="st-muted">Mixed questions, with answers shown at the end.</p>
          <div className="st-actions">
            <button type="button" className="btn btn-p" onClick={() => onTest(10)}>10 questions</button>
            <button type="button" className="btn btn-o" onClick={() => onTest(testSize, true)}>Full timed test ({testSize})</button>
          </div>
        </section>
        <section className="st-panel">
          <h3>Quick mix</h3>
          <p className="st-muted">{seen.length ? "Random cards you've already learned." : "Finish today's session first, then mix those cards here."}</p>
          <button type="button" className="btn btn-p" disabled={!seen.length} onClick={() => onPractice('Quick mix', seen)}>Start mix</button>
        </section>
      </div>
      <section className="st-panel">
        <h3>Practice one topic</h3>
        <div className="st-topics">
          {stats.topics.map((topic) => (
            <button type="button" key={topic.name} onClick={() => onPractice(topic.name, cards.filter((card) => card.topic === topic.name))}>
              <span>{topic.name}</span><small>{topic.total} cards · {topic.mastery}% mastery</small>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

/* ── Progress ── */
function Progress({ stats, total }) {
  const busiest = Math.max(1, ...stats.recentDays.map((day) => day.answered))
  const week = stats.recentDays.slice(-7).reduce((sum, day) => sum + day.answered, 0)
  return (
    <>
      <div className="st-stats">
        <Stat value={`${stats.mastery}%`} label="mastery" />
        <Stat value={stats.counts.new} label="new" />
        <Stat value={stats.counts.learning} label="learning" />
        <Stat value={stats.counts.strong} label="strong" />
      </div>
      <p className="st-muted">Mastery grows as you keep remembering cards over longer gaps, so it rises over weeks, not in one night. A card is strong once you know it well enough to wait a week or more.</p>
      <div className="st-grid two">
        <section className="st-panel">
          <h3>Topics</h3>
          {stats.topics.map((topic) => (
            <div className="st-topic-row" key={topic.name}>
              <div><span>{topic.name}</span><span>{topic.mastery}%</span></div>
              <div className="st-bar"><span style={{ width: `${topic.mastery}%` }} /></div>
              <small>{topic.started} of {topic.total} started · {topic.strong} strong</small>
            </div>
          ))}
        </section>
        <div>
          <section className="st-panel">
            <h3>Last 14 days</h3>
            <div className="st-chart" role="img" aria-label={`${week} answers in the last 7 days`}>
              {stats.recentDays.map((day) => (
                <div key={day.key} title={`${shortDate(day.key)}: ${day.answered} answers, ${day.correct} right`}>
                  <span style={{ height: day.answered ? `${Math.max(6, (day.answered / busiest) * 100)}%` : '2px' }} className={day.answered ? '' : 'empty'} />
                </div>
              ))}
            </div>
            <div className="st-chart-labels"><span>{shortDate(stats.recentDays[0].key)}</span><span>Today</span></div>
            <p className="st-muted">{week} answers in the last 7 days · {stats.streak}-day streak</p>
          </section>
          <section className="st-panel">
            <h3>Practice tests</h3>
            {stats.tests.length ? (
              <ul className="st-tests">
                {stats.tests.slice(-6).reverse().map((test) => (
                  <li key={test.at}><span>{new Date(test.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span>{test.score} of {test.total}</span><strong>{Math.round((test.score / test.total) * 100)}%</strong></li>
                ))}
              </ul>
            ) : <p className="st-muted">No tests yet. Take one from the Practice tab.</p>}
          </section>
        </div>
      </div>
      <p className="st-muted">{total} cards in your deck.</p>
    </>
  )
}

function shortDate(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/* ── Cards ── */
function Cards() {
  const { cards, progress, customCards, saveCustomCards } = useStudy()
  const [term, setTerm] = useState('')
  const [definition, setDefinition] = useState('')
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')

  function add(event) {
    event.preventDefault()
    const clean = term.trim()
    if (!clean || !definition.trim()) return
    if (cards.some((card) => card.term.toLowerCase() === clean.toLowerCase())) {
      setMessage(`"${clean}" is already in your deck.`)
      return
    }
    saveCustomCards([...customCards, { id: `custom-card-${crypto.randomUUID()}`, term: clean, definition: definition.trim() }])
    setTerm('')
    setDefinition('')
    setMessage(`Added "${clean}". It will show up in your sessions.`)
  }

  function remove(card) {
    if (!window.confirm(`Delete your card "${card.term}"?`)) return
    saveCustomCards(customCards.filter((item) => item.id !== card.id))
    setMessage(`Deleted "${card.term}".`)
  }

  const query = search.trim().toLowerCase()
  const shown = cards.filter((card) => !query || `${card.term} ${card.definition} ${card.topic}`.toLowerCase().includes(query))

  return (
    <div className="st-grid two">
      <section className="st-panel">
        <h3>Your deck</h3>
        <input className="st-input" type="search" aria-label="Search cards" placeholder="Search cards" value={search} onChange={(e) => setSearch(e.target.value)} />
        <p className="st-muted">{shown.length} {shown.length === 1 ? 'card' : 'cards'}</p>
        <ul className="st-list scroll">
          {shown.map((card) => {
            const level = cardLevel(progress[card.id])
            return (
              <li key={card.id}>
                <div className="st-card-top"><strong>{card.term}</strong><em className={level}>{LEVELS[level]}</em></div>
                <span>{card.definition}</span>
                <small>{card.topic}{card.custom && <button type="button" className="st-link" onClick={() => remove(card)}>Delete</button>}</small>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="st-panel">
        <h3>Add your own card</h3>
        <form onSubmit={add}>
          <label className="st-label" htmlFor="new-term">Term</label>
          <input id="new-term" className="st-input" value={term} onChange={(e) => setTerm(e.target.value)} maxLength={120} required />
          <label className="st-label" htmlFor="new-definition">Definition</label>
          <textarea id="new-definition" className="st-input" rows={4} value={definition} onChange={(e) => setDefinition(e.target.value)} maxLength={600} required />
          <button type="submit" className="btn btn-p">Add card</button>
        </form>
        {message && <p className="st-muted" role="status">{message}</p>}
      </section>
    </div>
  )
}
