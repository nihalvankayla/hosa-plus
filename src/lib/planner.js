import { addDays, dayKey } from './studyEngine.js'

export const COLUMNS = [
  ['today', 'Today', 'var(--maroon)'],
  ['week', 'Next 7 days', 'var(--navy)'],
  ['later', 'Later', 'var(--beige3)'],
]

export const CATEGORIES = [['study', 'Study'], ['practice', 'Practice'], ['event', 'Event'], ['chapter', 'Chapter']]

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

// A task: { id, title, cat, pri, due: 'YYYY-MM-DD' | null, done, doneOn, createdAt, link }
// link ties it to Study Suite, e.g. 'session' or 'skill:choking' (see studyPlan.js).
export function normalizeTask(task, today = dayKey()) {
  return {
    id: task.id ? String(task.id) : crypto.randomUUID(),
    title: String(task.title || '').trim(),
    cat: CATEGORIES.some(([key]) => key === task.cat) ? task.cat : 'study',
    pri: ['high', 'med', 'low'].includes(task.pri) ? task.pri : 'med',
    due: task.due !== undefined ? task.due : oldColumnToDate(task.col, today),
    done: Boolean(task.done),
    doneOn: task.done ? task.doneOn || today : null,
    createdAt: task.createdAt || new Date().toISOString(),
    ...(task.link && { link: task.link }),
  }
}

export function normalizeTasks(tasks) {
  return Array.isArray(tasks) ? tasks.map((task) => normalizeTask(task)).filter((task) => task.title) : []
}

// Tasks from the first planner had a column instead of a date.
function oldColumnToDate(column, today) {
  if (column === 'today') return today
  if (column === 'week') return addDays(today, 3)
  return null
}

export function columnOf(task, today) {
  const day = task.done ? task.doneOn : task.due
  if (!day) return 'later'
  if (day <= today) return 'today'
  return day <= addDays(today, 6) ? 'week' : 'later'
}

// Finished tasks stay for the day they're done, then drop off the board.
export function isVisible(task, today) {
  return !task.done || task.doneOn >= today
}

// Turns "Review pharm friday high" into a task due Friday with high priority.
export function parseTask(raw, today = dayKey()) {
  const lower = raw.toLowerCase()
  const has = (words) => new RegExp(`\\b(${words})\\b`).test(lower)

  let cat = 'study'
  if (has('practice|drill|test|skills?|debate')) cat = 'practice'
  if (has('event|states|competition|regionals')) cat = 'event'
  if (has('chapter|officers?|meeting|fundraiser')) cat = 'chapter'

  const pri = has('high|urgent') ? 'high' : has('low') ? 'low' : 'med'

  let due = null
  const date = lower.match(/\b(\d{1,2})\/(\d{1,2})\b/)
  const weekday = WEEKDAYS.findIndex((day) => has(day))
  if (has('today|tonight')) due = today
  else if (has('tomorrow')) due = addDays(today, 1)
  else if (date) due = upcoming(Number(date[1]), Number(date[2]), today)
  else if (weekday >= 0) due = addDays(today, (weekday - weekdayOf(today) + 7) % 7)

  const title = raw
    .replace(/\b(high|urgent|low|today|tonight|tomorrow|(on )?(sun|mon|tues|wednes|thurs|fri|satur)day)\b/gi, '')
    .replace(due && date ? /\b(on )?\d{1,2}\/\d{1,2}\b/ : /$^/, '')
    .replace(/\s+/g, ' ')
    .trim()

  return { title: title || raw.trim(), cat, pri, due }
}

function upcoming(month, day, today) {
  const year = Number(today.slice(0, 4))
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return dayKey(date) >= today ? dayKey(date) : dayKey(new Date(year + 1, month - 1, day))
}

export function weekdayOf(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).getDay()
}

export function dueLabel(due, today) {
  if (!due) return 'No date'
  if (due === today) return 'Today'
  if (due === addDays(today, 1)) return 'Tomorrow'
  const [year, month, day] = due.split('-').map(Number)
  const text = new Date(year, month - 1, day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return due < today ? `Overdue: ${text}` : text
}
