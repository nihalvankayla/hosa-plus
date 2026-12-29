import { COMPETITION } from './competition.js'
import { addDays, dayKey, daysBetween } from './studyEngine.js'
import { weekdayOf } from './planner.js'

/* Study tasks carry a link so they open the right activity and check themselves off:
   session | test | fulltest | topic:<name> | skill:<id>, or a page: lab:<id> | project:<tab> | patients | scenarios | judge | speech */

// Links outside Study Suite, such as lab:cpr or judge.
const PAGES = { lab: (id) => `/lab?t=${id}`, project: (tab) => `/project${tab ? `?tab=${tab}` : ''}`, patients: '/patients', scenarios: '/scenarios', books: '/books', judge: '/judge', speech: '/speech', placement: '/placement', mock: '/mock', custom: '/planner' }
export function linkPath(link) {
  const [type, name] = splitLink(link)
  const page = PAGES[type]
  return typeof page === 'function' ? page(name) : page || `/study?start=${encodeURIComponent(link)}`
}

// Phases are tied to the competition date. The plan is rebuilt from today each time, so counting
// weeks from today would keep everyone in the first phase.
const LATE = 28 // days left when learning turns into testing and rehearsing
const LAST = 7
export const phasesFor = (isProject) => (isProject ? ['Build', 'Rehearse', 'Final review'] : ['Learn', 'Strengthen', 'Final review'])
export const phaseAt = (daysLeft) => (daysLeft > LATE ? 0 : daysLeft > LAST ? 1 : 2)

// Week-by-week plan from today to competition, built from the student's real progress.
export function buildWeeks(today, { topics, runs, checks }, skills, project = null, isReading = false) {
  const daysLeft = Math.max(0, daysBetween(today, COMPETITION.start))
  const count = Math.ceil(daysLeft / 7)
  const range = (i) => ({ start: addDays(today, i * 7), end: addDays(today, Math.min(daysLeft, (i + 1) * 7) - 1) })
  const phaseOf = (i) => (i === count - 1 ? 2 : Math.min(1, phaseAt(daysLeft - i * 7)))
  if (project) {
    // Build first, then rehearse more and more as competition gets close.
    const tools = project.tabs.filter(([id]) => !['talk', 'check'].includes(id))
    const talks = project.tabs.find(([id]) => id === 'talk')
    return Array.from({ length: count }, (_, i) => {
      const isLate = phaseOf(i) > 0
      const [tool, name] = isLate ? project.tabs.at(-1) : tools[i % tools.length] || talks
      return {
        ...range(i),
        phase: phasesFor(true)[phaseOf(i)],
        tasks: [
          { title: `${project.name}: ${name}`, link: `project:${tool}`, on: 1 },
          talks && { title: 'Rehearse with your notecards', link: 'project:talk', on: isLate ? 2 : 4 },
          (isLate || i % 2) && { title: 'Get judged by a partner', link: 'judge', on: 5 },
        ].filter(Boolean),
      }
    })
  }
  const weakestFirst = [...topics].sort((a, b) => a.mastery - b.mastery)
  const practiced = (skill) => (skill.keep ? checks[skill.id]?.done.length || 0 : runs.filter((run) => run.skill === skill.id).length)
  const unfinished = skills.filter((skill) => !skill.keep || practiced(skill) < skill.steps.length)
  const byNeed = [...unfinished].sort((a, b) => practiced(a) - practiced(b))

  return Array.from({ length: count }, (_, i) => {
    const topic = weakestFirst[i % weakestFirst.length]?.name
    const isLast = i === count - 1
    const isLearning = phaseOf(i) === 0
    const picks = byNeed.length ? [...new Set([byNeed[(i * 2) % byNeed.length], byNeed[(i * 2 + 1) % byNeed.length]])] : []

    return {
      ...range(i),
      phase: phasesFor(false)[phaseOf(i)],
      tasks: [
        isReading && !isLast && { title: 'Read today\'s pages', link: 'books', daily: true, text: 'Read your daily pages from the Reading Tracker. All 50 questions come from the books.' },
        { title: 'Study session', link: 'session', daily: true, text: isLast ? "Do today's session every day. Every card comes back once this week." : "Do today's session at least 5 days this week." },
        topic && { title: `Practice topic: ${topic}`, link: `topic:${topic}`, on: 1 },
        picks[0] && { title: `Practice: ${picks[0].name}`, link: `skill:${picks[0].id}`, on: 2 },
        picks[1] && { title: `Practice: ${picks[1].name}`, link: `skill:${picks[1].id}`, on: 4 },
        isLearning && !isLast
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
  if (type === 'scenarios') return ran((skill) => skill.startsWith('case:'))
  if (type === 'project') return name === 'talk' ? ran((skill) => skill === 'rehearse') : null
  if (type === 'placement' || type === 'books') { const saved = stats.checks[type]; return saved && after(saved) ? dayKey(new Date(saved.at)) : null }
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
