import { Link } from 'react-router-dom'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { COMPETITION } from '../lib/competition.js'
import { daysBetween } from '../lib/studyEngine.js'
import { buildWeeks, linkPath } from '../lib/studyPlan.js'

export default function StudyPlan() {
  const { event, stats, skills, ready, today } = useStudy()
  const { isWeekPlanned, planWeek, loaded } = usePlanner()
  const daysLeft = daysBetween(today, COMPETITION.start)

  return (
    <div id="v-study-plan" className="view active st">
      <div className="ph"><div>
        <div className="ph-eye">Study Plan</div>
        <h1 className="ph-title">{event.name}</h1>
        <div className="ph-sub">{daysLeft > 0 ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} until competition on ${COMPETITION.dateLabel}. Weakest topics come first.` : 'Competition has started. Good luck!'}</div>
      </div></div>
      {!ready && <p className="st-muted">Loading your plan...</p>}
      {ready && buildWeeks(today, stats, skills, null, event.id === 'medical-reading').map((week, index) => (
        <section className={`st-panel st-week${index === 0 ? ' now' : ''}`} key={week.start}>
          <div className="st-week-head">
            <h2>{index === 0 ? 'This week' : `Week ${index + 1}`}</h2>
            <span>{format(week.start)} – {format(week.end)}</span>
            <em>{week.phase}</em>
          </div>
          <ul className="st-plan">
            {week.tasks.map((task) => <li key={task.link}>{index === 0 ? <Link to={linkPath(task.link)}>{task.text || task.title}</Link> : task.text || task.title}</li>)}
          </ul>
          {index === 0 && (
            <div className="st-actions">
              <Link className="btn btn-p" to="/study?start=session">Start today&apos;s session</Link>
              {isWeekPlanned
                ? <Link className="btn btn-o" to="/planner">See this week in My Planner</Link>
                : <button type="button" className="btn btn-o" onClick={planWeek} disabled={!loaded}>Add this week to My Planner</button>}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}

function format(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
