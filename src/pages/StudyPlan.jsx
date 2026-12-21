import { Link } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'
import { COMPETITION } from '../lib/competition.js'
import { addDays, dayKey, daysBetween } from '../lib/studyEngine.js'

// A week-by-week plan from today to competition, rebuilt from the student's real progress.
export default function StudyPlan() {
  const { event, stats, skills, ready } = useStudy()
  const today = dayKey()
  const daysLeft = daysBetween(today, COMPETITION.start)

  return (
    <div id="v-study-plan" className="view active st">
      <div className="ph"><div>
        <div className="ph-eye">Study Plan</div>
        <h1 className="ph-title">{event.name}</h1>
        <div className="ph-sub">{daysLeft > 0 ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} until competition on ${COMPETITION.dateLabel}. Weakest topics come first.` : 'Competition has started. Good luck!'}</div>
      </div></div>
      {!ready && <p className="st-muted">Loading your plan...</p>}
      {ready && buildWeeks(today, daysLeft, stats, skills).map((week, index) => (
        <section className={`st-panel st-week${index === 0 ? ' now' : ''}`} key={week.start}>
          <div className="st-week-head">
            <h2>{index === 0 ? 'This week' : `Week ${index + 1}`}</h2>
            <span>{format(week.start)} – {format(week.end)}</span>
            <em>{week.phase}</em>
          </div>
          <ul className="st-plan">{week.tasks.map((task) => <li key={task}>{task}</li>)}</ul>
          {index === 0 && <Link className="btn btn-p" to="/study">Go to today&apos;s session</Link>}
        </section>
      ))}
    </div>
  )
}

function buildWeeks(today, daysLeft, { topics, runs, checks }, skills) {
  const count = Math.ceil(Math.max(0, daysLeft) / 7)
  const weakestFirst = [...topics].sort((a, b) => a.mastery - b.mastery)

  // Least-practiced activities first, two a week.
  const practiced = (skill) => (skill.keep ? checks[skill.id]?.done.length || 0 : runs.filter((run) => run.skill === skill.id).length)
  const byNeed = [...skills].sort((a, b) => practiced(a) - practiced(b))
  const skillTask = (i) => {
    if (!byNeed.length) return []
    const names = [...new Set([byNeed[(i * 2) % byNeed.length].name, byNeed[(i * 2 + 1) % byNeed.length].name])]
    return [`Round two: work on ${names.join(' and ')}.`]
  }

  return Array.from({ length: count }, (_, i) => {
    const start = addDays(today, i * 7)
    const end = addDays(today, Math.min(daysLeft, (i + 1) * 7) - 1)
    const focus = weakestFirst[i % weakestFirst.length]?.name

    if (i === count - 1) {
      return { start, end, phase: 'Final review', tasks: [
        "Do today's session every day. Every card comes back once this week.",
        'Drill your weak cards until the list is empty.',
        ...(skills.length ? ['Round two: run through each activity once, with the timer on.'] : []),
        'Take one last full timed test early in the week, then rest the night before.',
      ] }
    }
    if (i < Math.ceil(count * 0.6)) {
      return { start, end, phase: 'Learn', tasks: [
        "Do today's session at least 5 days this week.",
        `Practice one topic: ${focus}.`,
        ...skillTask(i),
        'Take a 10-question practice test at the end of the week.',
      ] }
    }
    return { start, end, phase: 'Strengthen', tasks: [
      "Do today's session at least 5 days this week.",
        `Drill weak cards twice, plus one round of ${focus}.`,
        ...skillTask(i),
        'Take a full timed test and review every miss.',
    ] }
  })
}

function format(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
