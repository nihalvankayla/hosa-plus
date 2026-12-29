import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toolsFor } from '../data/tools.js'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { dateLabel, loadPosts, sortEvents } from '../lib/chapter.js'
import { columnOf } from '../lib/planner.js'
import { COMPETITION, getCompetitionCountdown } from '../lib/competition.js'
import { dayKey, daysBetween } from '../lib/studyEngine.js'
import { phaseAt, phasesFor } from '../lib/studyPlan.js'
import { useCoach } from '../lib/useCoach.js'

function Dashboard() {
  const { event, cards, plan, stats } = useStudy()
  const { tasks, today } = usePlanner()
  useCoach() // keeps the officers' readiness board current, since every member opens this page
  const openToday = tasks.filter((task) => !task.done && columnOf(task, today) === 'today').length
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const metrics = buildMetrics(stats, plan)
  const fact = factOfTheDay(cards, today)
  const countdown = getCompetitionCountdown()
  const nextDate = useNextChapterDate(today)
  const quick = ['/project', '/books', '/study', '/patients', '/scenarios', '/judge', '/lab', '/testing', '/speech', '/arena'].map((path) => toolsFor(event).find((tool) => tool.path === path)).filter(Boolean).slice(0, 5)
  const search = useRef(null)

  useEffect(() => {
    const onKey = (press) => {
      if ((press.ctrlKey || press.metaKey) && press.key.toLowerCase() === 'k') { press.preventDefault(); search.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const firstFocus = metrics.areas[0]?.name || 'your cards'

  const handleAsk = () => {
    if (query.trim()) navigate(`/analytics?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div id="v-dashboard" className="view active">
      <div className="dash5-cmdbar">
        <div>
          <div className="dash5-greeting">HOSA<span style={{ color: 'var(--maroon)', fontWeight: 700 }}>+</span><span> // </span>Command Center</div>
          <div className="dash5-date-sub">{formatToday()}</div>
        </div>
        <div className="dash5-event-control">
          <span>Your event</span>
          <strong>{event.name}</strong>
        </div>
        <div className="dash5-stats">
          <DashboardStat value={`${metrics.readiness}%`} label="Mastery" detail={`${stats.counts.strong} of ${cards.length} cards strong`} />
          <div className="dash5-divider" />
          <DashboardStat value={metrics.dueCount} label="Due Today" detail={`${metrics.weakCount} weak cards`} />
          <div className="dash5-divider" />
          <DashboardStat value={stats.streak} label="Day Streak" detail={`${stats.studiedToday} answers today`} />
        </div>
      </div>

      <div className="dash5-ai-wrap">
        <div className="ai-command-bar">
          <div className="command-wave" aria-hidden="true">✦</div>
          <input ref={search} className="ai-cmd-inp" aria-label="Ask the AI coach" placeholder={`Ask about ${event.name} or your study plan`} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAsk()} />
          <span className="ai-cmd-kbd">Ctrl K</span>
          <button className="ai-ask-btn" type="button" onClick={handleAsk}>Ask</button>
        </div>
        <div className="ai-quick-chips">
          {['Start today’s session', `Review ${firstFocus}`, 'Build a study plan'].map((chip) => <button key={chip} type="button" className="ai-qchip" onClick={() => navigate(chip.startsWith('Start') ? '/study?start=session' : chip.startsWith('Review') ? '/study?tab=practice' : '/study-plan')}>{chip}</button>)}
        </div>
      </div>

      <div className="dash5-mid">
        <div className="card dash5-radar-card" style={{ padding: '14px 13px' }}>
          {metrics.started ? (
            <>
              <div className="card-hd" style={{ marginBottom: 9 }}><div className="card-title">Knowledge Radar</div><div className="ctag maroon">{metrics.weakCount} weak {metrics.weakCount === 1 ? 'card' : 'cards'}</div></div>
              <div className="radar-dashboard-content"><Radar areas={metrics.areas} readiness={metrics.readiness} /><div className="radar-dashboard-legend">{metrics.areas.map((area, index) => <div key={area.name} className="radar-legend-row"><span className={`radar-legend-num ${toneOf(area)}`}>{index + 1}</span><span className="radar-legend-name">{area.name}</span><span className={`radar-legend-pct ${toneOf(area)}`}>{area.started ? `${area.score}%` : 'New'}</span></div>)}</div></div>
            </>
          ) : (
            <>
              <div className="card-hd" style={{ marginBottom: 9 }}><div className="card-title">{event.plan ? 'What your test covers' : 'What you’ll learn'}</div><div className="ctag">{cards.length} cards</div></div>
              <ul className="dash5-topics">{topicsAhead(event, stats.topics).map(({ name, share, label }) => <li key={name}><div><span>{name}</span><b>{label}</b></div><i style={{ width: `${share}%` }} /></li>)}</ul>
              <p className="dash5-topics-note">Study a few cards, and this turns into a radar of what you know.</p>
            </>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, overflow: 'hidden' }}>
          <div className="card card-ai-fused" style={{ flex: 1, overflow: 'auto' }}>
            <div className="card-hd situation-header" style={{ marginBottom: 10 }}>
              <div className="situation-title-group"><div className="card-title">Situation Report</div><span className="ctag">From your progress</span></div>
            </div>
            <div className="ai-situation-bubble"><div className="ai-avatar">✦</div><div className="ai-situation-copy">{buildReport(event, metrics, stats)}<div className="situation-actions"><Link className="ai-action-chip" to="/study?start=session">Today's session</Link><Link className="ai-action-chip" to="/study?tab=practice">Practice</Link><Link className="ai-action-chip" to="/planner">My Planner</Link></div></div></div>
            <div className="insight-label">NEXT STEPS</div>
            <div className="insight-list">{buildInsights(metrics, stats, openToday, { nextDate, today, project: quick.find((tool) => tool.path === '/project') }).map(([label, text]) => <Insight key={label} label={label} text={text} />)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, overflow: 'hidden' }}>
          <div className="cd2" style={{ flexShrink: 0 }}><div className="cd2-eyebrow">States Competition</div><div className="cd2-num-row"><div className="cd2-num">{countdown.value}</div><div className="cd2-unit">{countdown.unit}</div></div><div className="cd2-event">{COMPETITION.dateLabel}</div><SeasonTrack event={event} /></div>
          <div className="card" style={{ flex: 1, overflow: 'auto' }}><div className="card-hd"><div className="card-title">Your tools</div><div className="quick-launch-label">Quick Launch</div></div><div className="quick-launch-stack">{quick.map((tool, index) => <QuickLaunch key={tool.path} to={tool.path} label={tool.name} sub={tool.text} icon={tool.icon} tone={index % 2 ? 'maroon' : 'navy'} />)}</div></div>
        </div>
      </div>

      {fact && <div className="dash5-quote-bar"><div className="dash5-quote-icon" aria-hidden="true">✦</div><div className="dash5-quote-body"><div className="dash5-quote-attr">Today’s fact for {event.name}</div><div className="dash5-quote-text"><strong>{fact.term}:</strong> {fact.definition}</div></div><div className="dash5-quote-rule" /><Link className="dash5-quote-badge" to="/study?tab=cards"><span className="dash5-quote-badge-dot" />See all cards</Link></div>}
    </div>
  )
}

// The next date officers shared with students. The page works fine without it.
function useNextChapterDate(today) {
  const [posts, setPosts] = useState([])
  useEffect(() => {
    let alive = true
    loadPosts().then((found) => alive && setPosts(found || [])).catch((error) => console.warn('Could not load chapter dates:', error))
    return () => { alive = false }
  }, [])
  return sortEvents(posts).find((post) => post.for_students && post.event_date >= today)
}

function buildMetrics(stats, plan) {
  // Topics you've started come first, weakest at the top, so the radar is about what you know.
  const areas = stats.topics.map((topic) => ({ name: topic.name, score: topic.mastery, started: topic.started })).sort((a, b) => Boolean(b.started) - Boolean(a.started) || a.score - b.score).slice(0, 6)
  return { areas, started: stats.counts.learning + stats.counts.strong > 0, readiness: stats.mastery, weakCount: stats.weak.length, dueCount: plan.dueTotal + plan.fresh.length }
}

const toneOf = (area) => (area.started ? scoreTone(area.score) : 'neutral')

// For someone brand new: the share of the test each topic gets, or how many cards it has.
function topicsAhead(event, topics) {
  const list = event.plan ? event.plan.map(([name, percent]) => ({ name, size: percent, label: `${percent}%` })) : topics.map((topic) => ({ name: topic.name, size: topic.total, label: `${topic.total} cards` }))
  const most = Math.max(1, ...list.map((item) => item.size))
  return list.sort((a, b) => b.size - a.size).slice(0, 8).map((item) => ({ ...item, share: Math.round((item.size / most) * 100) }))
}

// One term from the student's own event, a new one each day.
function factOfTheDay(cards, today) {
  const terms = cards.filter((card) => card.kind === 'term' && !card.custom && card.definition.length > 25)
  return terms.length ? terms[Math.floor(Date.parse(today) / 86400000) % terms.length] : null
}

function scoreTone(score) { return score < 25 ? 'critical' : score < 60 ? 'warn' : score >= 80 ? 'healthy' : 'neutral' }

function buildReport(event, metrics, stats) {
  const started = stats.counts.learning + stats.counts.strong
  if (!started) return <>Welcome! You haven’t studied any <strong>{event.name}</strong> cards yet. Your first session teaches you a few at a time, and this report fills in as you go.</>
  const weakest = metrics.areas[0]
  const strongest = metrics.areas.filter((area) => area.started).at(-1)
  return <>You’ve started <strong>{started}</strong> {event.name} cards and <strong>{stats.counts.strong}</strong> are strong. Mastery is <strong>{metrics.readiness}%</strong>, and you’ve answered <strong>{stats.accuracy}%</strong> right.{strongest.score > weakest.score && <><br /><br />Your best topic is <strong>{strongest.name}</strong> ({strongest.score}%). <strong className="situation-warning">{weakest.name}</strong> ({weakest.score}%) needs the most work.</>}</>
}

function buildInsights(metrics, stats, openToday, { nextDate, today, project }) {
  const lastTest = stats.tests.at(-1)
  return [
    ...(nextDate ? [['Chapter', `${nextDate.title}: ${dateLabel(nextDate.event_date, today)}.`]] : []),
    ['Today', metrics.dueCount ? `${metrics.dueCount} cards are ready to study.` : 'You’re caught up. Come back tomorrow.'],
    ['My Planner', openToday ? `${openToday} ${openToday === 1 ? 'task' : 'tasks'} left today.` : 'Nothing left for today.'],
    ['Weak cards', metrics.weakCount ? `${metrics.weakCount} to drill in the Practice tab.` : 'None right now.'],
    project ? ['My project', `Open ${project.name} to see your next step.`] : ['Practice test', lastTest ? `Your last score was ${Math.round((lastTest.score / lastTest.total) * 100)}%.` : 'Take a 10-question test to see where you stand.'],
  ]
}

function formatToday() { return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date()) }
function DashboardStat({ value, label, detail }) { return <div className="dash5-stat"><div className="dash5-stat-num">{value}</div><div className="dash5-stat-lbl">{label}</div><div className="dash5-stat-delta">{detail}</div></div> }
function Radar({ areas, readiness }) { const size = 260; const center = size / 2; const radius = 96; const labelRadius = 114; const points = areas.map((area, index) => { const angle = (index / areas.length) * Math.PI * 2 - Math.PI / 2; const r = radius * (area.score / 100); return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}` }).join(' '); return <div className="radar-dashboard"><svg width="260" height="188" viewBox="-50 0 360 260" role="img" aria-label="Knowledge readiness radar">{[.25, .5, .75, 1].map((scale) => <circle key={scale} cx={center} cy={center} r={radius * scale} fill="none" stroke="rgba(9,87,134,.12)" />)}{areas.map((area, index) => { const angle = (index / areas.length) * Math.PI * 2 - Math.PI / 2; const x = center + radius * Math.cos(angle); const y = center + radius * Math.sin(angle); const labelX = center + labelRadius * Math.cos(angle); const labelY = center + labelRadius * Math.sin(angle); return <g key={area.name}><line x1={center} y1={center} x2={x} y2={y} stroke="rgba(9,87,134,.12)" /><text x={labelX} y={labelY} textAnchor="middle" dominantBaseline="middle" className={`radar-axis-label ${toneOf(area)}`}>{index + 1}</text></g> })}<polygon points={points} fill="rgba(9,87,134,.22)" stroke="var(--navy)" strokeWidth="2" />{areas.map((area, index) => { const angle = (index / areas.length) * Math.PI * 2 - Math.PI / 2; const r = radius * (area.score / 100); return <circle key={`${area.name}-dot`} cx={center + r * Math.cos(angle)} cy={center + r * Math.sin(angle)} r="3.5" className={`radar-point ${toneOf(area)}`} /> })}</svg><div className="radar-center-label">{readiness}%</div></div> }
function Insight({ label, text }) { return <div className="insight-item"><div className="insight-k">{label}</div><div>{text}</div></div> }
function QuickLaunch({ to, label, sub, icon, tone = 'navy' }) { return <Link className={`dash5-ql ${tone === 'maroon' ? 'maroon-ql' : 'navy-ql'}`} to={to}><div className={`dash5-ql-ico ${tone === 'maroon' ? 'ghost-maroon' : 'navy-bg'}`}>{icon}</div><div><div className="dash5-ql-lbl">{label}</div><div className="dash5-ql-sub">{sub}</div></div></Link> }
// Where this student is on the road to States, by date.
function SeasonTrack({ event }) {
  const names = [...phasesFor(event.kind === 'project').slice(0, 2), 'Review', 'States']
  const daysLeft = daysBetween(dayKey(), COMPETITION.start)
  const now = daysLeft > 0 ? phaseAt(daysLeft) : 3
  return (
    <ol className="season-track" aria-label={`You are in the ${names[now]} phase`}>
      {names.map((name, index) => <li key={name} className={index < now ? 'done' : index === now ? 'now' : ''}><b aria-hidden="true">{index < now ? '✓' : index + 1}</b><span>{name}</span></li>)}
    </ol>
  )
}

export default Dashboard
