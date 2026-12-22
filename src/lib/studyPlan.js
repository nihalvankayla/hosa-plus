import { COMPETITION } from './competition.js'
import { addDays, dayKey, daysBetween } from './studyEngine.js'
import { weekdayOf } from './planner.js'

/* Study tasks carry a link so they open the right activity and check themselves off:
   session | test | fulltest | topic:<name> | skill:<id>, or a page: lab:<id> | patients | daily | judge | speech */
export const stageDue = (stage) => addDays(COMPETITION.start, -7 * stage.weeks)
export const isStageDone = (stage, checks) => (checks[stage.id]?.done.length || 0) >= stage.steps.length

// Links outside Study Suite, such as lab:cpr or judge.
const PAGES = { lab: (id) => `/lab?t=${id}`, patients: '/patients', daily: '/daily', judge: '/judge', speech: '/speech', warroom: '/warroom', placement: '/placement', mock: '/mock' }
export function linkPath(link) {
  const [type, name] = splitLink(link)
  const page = PAGES[type]
  return typeof page === 'function' ? page(name) : page || `/study?start=${encodeURIComponent(link)}`
}

// Week-by-week plan from today to competition, built from the student's real progress.
export function buildWeeks(today, { topics, runs, checks }, skills) {
  const daysLeft = Math.max(0, daysBetween(today, COMPETITION.start))
  const count = Math.ceil(daysLeft / 7)
  const weakestFirst = [...topics].sort((a, b) => a.mastery - b.mastery)
  const practiced = (skill) => (skill.keep ? checks[skill.id]?.done.length || 0 : runs.filter((run) => run.skill === skill.id).length)
  const stages = skills.filter((skill) => skill.weeks && practiced(skill) < skill.steps.length)
  const isProject = skills.some((skill) => skill.weeks)
  const late = stages.filter((stage) => stageDue(stage) < today)
  const upcoming = stages.filter((stage) => stageDue(stage) >= today)
  const unfinished = skills.filter((skill) => !skill.keep || practiced(skill) < skill.steps.length)
  const byNeed = [...unfinished].sort((a, b) => practiced(a) - practiced(b))

  return Array.from({ length: count }, (_, i) => {
    const start = addDays(today, i * 7)
    const end = addDays(today, Math.min(daysLeft, (i + 1) * 7) - 1)
    const topic = weakestFirst[i % weakestFirst.length]?.name
    const isLast = i === count - 1
    const isLearning = i < Math.ceil(count * 0.6)
    const rehearsals = skills.filter((skill) => !skill.keep)
    // Presentation events: catch up on late stages, then follow each stage's target date. Rehearse in the second half.
    const projectPicks = [late[i] || upcoming.find((stage) => stageDue(stage) >= start) || stages.at(-1), (i >= count / 2 || !stages.length) && rehearsals[i % rehearsals.length]].filter(Boolean)
    const picks = isProject ? projectPicks : byNeed.length ? [...new Set([byNeed[(i * 2) % byNeed.length], byNeed[(i * 2 + 1) % byNeed.length]])] : []

    return {
      start,
      end,
      phase: isLast ? 'Final review' : isLearning ? 'Learn' : 'Strengthen',
      tasks: [
        { title: 'Study session', link: 'session', daily: true, text: isLast ? "Do today's session every day. Every card comes back once this week." : "Do today's session at least 5 days this week." },
        topic && { title: `Practice topic: ${topic}`, link: `topic:${topic}`, on: 1 },
        picks[0] && { title: `${picks[0].weeks ? 'Project' : 'Practice'}: ${picks[0].name}`, link: `skill:${picks[0].id}`, on: 2 },
        picks[1] && { title: `${picks[1].weeks ? 'Project' : 'Practice'}: ${picks[1].name}`, link: `skill:${picks[1].id}`, on: 4 },
        isProject || (isLearning && !isLast)
          ? { title: 'Take a 10-question practice test', link: 'test', on: 5 }
          : { title: 'Take a full timed test', link: 'fulltest', on: isLast ? 1 : 5 },
      ].filter(Boolean),
    }
  })
}

// Spreads one week of the plan over real days: a session daily except Sunday, plus one extra most days.
export function weekToTasks(week) {
  const lastDay = daysBetween(week.start, week.end)
  return week.tasks.flatMap((task) => {
    const base = { title: task.title, link: task.link, cat: task.link === 'session' ? 'study' : 'practice', pri: 'med' }
    if (!task.daily) return [{ ...base, due: addDays(week.start, Math.min(task.on, lastDay)) }]
    return Array.from({ length: lastDay + 1 }, (_, i) => addDays(week.start, i))
      .filter((day) => weekdayOf(day) !== 0)
      .map((day) => ({ ...base, due: day }))
  })
}

// The day a linked task was finished in Study Suite, or null if it hasn't been.
export function linkDoneOn(task, { stats, days, cards, progress, sessionCleared, today }) {
  const { link } = task
  const [type, name] = splitLink(link)
  const after = (item) => item.at > task.createdAt
  if (type === 'session') {
    const answered = days[task.due]?.r || 0
    return answered >= 5 || (answered > 0 && task.due === today && sessionCleared) ? task.due : null
  }
  if (type === 'test' || type === 'fulltest') {
    const test = stats.tests.find((item) => after(item) && (type === 'test' || item.total > 10))
    return test ? dayKey(new Date(test.at)) : null
  }
  const ran = (match) => { const run = stats.runs.find((item) => match(item.skill) && after(item)); return run ? dayKey(new Date(run.at)) : null }
  if (type === 'lab') return ran((skill) => skill === link)
  if (type === 'patients') return ran((skill) => skill.startsWith('patient:'))
  if (type === 'judge') return ran((skill) => skill.startsWith('sheet:'))
  if (type === 'speech') return ran((skill) => skill === 'speech')
  if (type === 'daily' || type === 'placement') { const saved = stats.checks[type]; return saved && after(saved) ? dayKey(new Date(saved.at)) : null }
  if (type === 'skill') {
    const run = stats.runs.find((item) => item.skill === name && after(item))
    const check = stats.checks[name]
    const at = run?.at || (check && after(check) ? check.at : null)
    return at ? dayKey(new Date(at)) : null
  }
  if (type === 'topic') {
    const times = cards
      .filter((card) => card.topic === name)
      .map((card) => progress[card.id]?.updated_at)
      .filter((at) => at && new Date(at) > new Date(task.createdAt))
    return times.length >= 5 ? dayKey(new Date(Math.max(...times.map((at) => new Date(at))))) : null
  }
  return null
}

export function splitLink(link) {
  const at = link.indexOf(':')
  return at < 0 ? [link, ''] : [link.slice(0, at), link.slice(at + 1)]
}
