import { Link } from 'react-router-dom'
import { useChapter } from '../../contexts/ChapterContext.jsx'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { COMPETITION } from '../../lib/competition.js'
import { caseNumber, dailyResults, dailyStreak } from '../../lib/daily.js'
import { daysBetween } from '../../lib/studyEngine.js'
import { useCoach } from '../../lib/useCoach.js'
import CheckIn from '../CheckIn.jsx'

export default function CoachHero() {
  const { event, today, stats } = useStudy()
  const { status } = useChapter()
  const coach = useCoach()
  const left = daysBetween(today, COMPETITION.start)
  const [first, ...rest] = coach.steps
  const daily = dailyResults(stats.checks.daily?.done)
  const streak = dailyStreak(daily, today)
  const isProject = event.kind === 'project'

  return (
    <section className="co-hero" aria-label="Your coach">
      <div className="co-now">
        {!coach.settled ? <><small>Your coach</small><h2>Looking at your progress...</h2></>
          : first ? (
            <>
              <small>Do this now · about {first.minutes} min</small>
              <h2>{first.title}</h2>
              <p>{first.why}</p>
              <Link className="co-go" to={first.to}>Start</Link>
              {rest.length > 0 && <div className="co-then"><span>Then</span>{rest.slice(0, 3).map((step) => <Link key={step.id} to={step.to}>{step.title}</Link>)}</div>}
            </>
          ) : <><small>Your coach</small><h2>You&apos;re done for today</h2><p>Everything that matters is finished. Rest, or play a round for fun.</p><Link className="co-go" to="/lab">Open Event Lab</Link></>}
      </div>
      <div className="co-score">{isProject ? <ProjectScore coach={coach} /> : <TestScore coach={coach} event={event} left={left} />}</div>
      <div className="co-side">
        <Link className={`co-daily${daily[today] === undefined ? '' : ' done'}`} to="/daily">
          <small>Daily Diagnosis #{caseNumber(today) + 1}</small>
          <strong>{daily[today] === undefined ? 'New patient waiting' : daily[today] ? `Solved for ${daily[today]} points` : 'See today\'s answer'}</strong>
          <span>{streak > 0 ? `🔥 ${streak} day streak` : 'Five clues. How few do you need?'}</span>
        </Link>
        <CheckIn />
        {status === 'visitor' && <Link className="co-in join" to="/collaborators"><strong>Have your chapter code?</strong><span>Enter it once to unlock partner judging, teams, and Live Arena.</span></Link>}
      </div>
    </section>
  )
}

function TestScore({ coach, event, left }) {
  const { estimate, scores } = coach
  const skills = scores.filter((item) => item.sheet.kind === 'skill')
  const passing = skills.filter((item) => item.last?.percent >= 70).length
  if (event.id === 'medical-reading') return <><small>Your score</small><p>Every question comes from five assigned books, so these cards can&apos;t predict your score. Track your reading instead.</p><Link to="/study?tab=round2">Open my books</Link></>
  if (!estimate) return <><small>Estimated test score</small><div className="co-num">??</div><p>Take the placement test to get your starting score.</p></>
  return (
    <>
      <small>Estimated test score</small>
      <div className="co-trip"><div><strong>{estimate.now}%</strong><span>now</span></div><i aria-hidden="true">→</i><div className={estimate.later > estimate.now ? 'up' : ''}><strong>{estimate.later}%</strong><span>{left > 0 ? 'March 4, at your pace' : 'competition'}</span></div></div>
      {estimate.best >= estimate.later + 3 && <p className="co-best">Study every day and it could be <b>{estimate.best}%</b>.</p>}
      {skills.length > 0 && <p>{passing} of {skills.length} skills at 70% or higher. <Link to="/judge">Get judged</Link></p>}
      <p className="co-fine">An estimate from your practice, give or take {estimate.margin} points. Not a promise.</p>
    </>
  )
}

function ProjectScore({ coach }) {
  return (
    <>
      <small>Your project</small>
      <div className="co-trip"><div><strong>{coach.project ?? 0}%</strong><span>steps done</span></div><div><strong>{coach.judged === null ? '--' : `${coach.judged}%`}</strong><span>latest judged score</span></div></div>
      <p>{coach.judged === null ? <>No one has judged you yet. <Link to="/judge">Get your first score</Link></> : <><Link to="/judge">Get judged again</Link> and watch it rise.</>}</p>
      <p><Link to="/warroom">Open the War Room</Link></p>
    </>
  )
}
