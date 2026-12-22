import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'
import { mainTool } from '../data/tools.js'
import { loadTeam } from '../lib/chapter.js'
import { COMPETITION } from '../lib/competition.js'
import { daysBetween } from '../lib/studyEngine.js'
import { useCoach } from '../lib/useCoach.js'
import CheckIn from '../components/CheckIn.jsx'

export default function Coach() {
  const { event, today } = useStudy()
  const coach = useCoach()
  const left = daysBetween(today, COMPETITION.start)
  const [first, ...rest] = coach.steps
  const tool = mainTool(event)
  const alone = useAlone(event)
  const isProject = event.kind === 'project'

  return (
    <div id="v-coach" className="view active st">
      <div className="ph"><div><div className="ph-eye">{event.name}</div><h1 className="ph-title">My Coach</h1></div></div>
      <section className="co-hero" aria-label="Your next step">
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
            ) : <><small>Your coach</small><h2>You&apos;re done for today</h2><p>Everything that matters is finished. Rest, or play a round for fun.</p><Link className="co-go" to={tool.path}>{tool.name}</Link></>}
        </div>
        <div className="co-score">{isProject ? <ProjectScore coach={coach} /> : <TestScore coach={coach} left={left} />}</div>
        <div className="co-side">
          <Link className="co-daily" to={tool.path}><small>Made for {event.name}</small><strong>{tool.name}</strong><span>{tool.text}</span></Link>
          {alone && <Link className="co-in join" to="/collaborators"><strong>Add your teammates</strong><span>Trade codes once, and you share your work.</span></Link>}
          <CheckIn />
        </div>
      </section>
    </div>
  )
}

function TestScore({ coach, left }) {
  const { estimate, scores } = coach
  const skills = scores.filter((item) => item.sheet.kind === 'skill')
  const passing = skills.filter((item) => item.last?.percent >= 70).length
  if (coach.reading) return <><small>Your five books</small><div className="co-trip"><div><strong>{coach.reading.percent}%</strong><span>read</span></div>{coach.reading.goal > 0 && <div><strong>{coach.reading.goal}</strong><span>pages a day</span></div>}</div><p>Every question comes from these books, so pages read predict your score better than flashcards do.</p><Link to="/books">Open my books</Link></>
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
      <div className="co-trip"><div><strong>{coach.project ?? 0}%</strong><span>built</span></div><div><strong>{coach.judged === null ? '--' : `${coach.judged}%`}</strong><span>latest judged score</span></div></div>
      <p>{coach.judged === null ? <>No one has judged you yet. <Link to="/judge">Get your first score</Link></> : <><Link to="/judge">Get judged again</Link> and watch it rise.</>}</p>
    </>
  )
}

// True once we know this student is in a team event with no teammates yet.
function useAlone(event) {
  const [alone, setAlone] = useState(false)
  useEffect(() => {
    if (!event.team) return undefined
    let alive = true
    loadTeam().then((team) => alive && setAlone(!team || team.members.length < 2)).catch((error) => console.error(error))
    return () => { alive = false }
  }, [event.team])
  return alone
}
