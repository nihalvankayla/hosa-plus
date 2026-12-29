import { COMPETITION } from './competition.js'
import { addDays, daysBetween } from './studyEngine.js'

const day = (key) => new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

// A message officers can paste into their group chat. It never includes names or scores.
// missions: [{ event_id, title, due }], posts: chapter dates, nameOf: event id -> name
export function weeklyMessage({ missions, posts, today, link, nameOf }) {
  const left = daysBetween(today, COMPETITION.start)
  const lines = [left > 0 ? `HOSA update: ${left} ${left === 1 ? 'day' : 'days'} until States (${COMPETITION.dateLabel})` : `HOSA update: States is ${COMPETITION.dateLabel}`]
  // The same mission for several events goes on one line.
  const groups = new Map()
  missions.filter((mission) => mission.due >= today).forEach((mission) => {
    const key = `${mission.title}|${mission.due}`
    groups.set(key, { ...mission, events: [...(groups.get(key)?.events || []), mission.event_id ? nameOf(mission.event_id) : 'Everyone'] })
  })
  const list = [...groups.values()].sort((a, b) => a.due.localeCompare(b.due) || Number(b.events.includes('Everyone')) - Number(a.events.includes('Everyone')))
  if (list.length) lines.push('', 'This week’s missions:', ...list.map(({ title, due, events }) => `• ${events.sort().join(', ')}: ${title} (by ${day(due)})`))
  const soon = posts.filter((post) => post.kind === 'event' && post.for_students && post.event_date >= today && post.event_date <= addDays(today, 21)).sort((a, b) => a.event_date.localeCompare(b.event_date))
  if (soon.length) lines.push('', 'Coming up:', ...soon.map((post) => `• ${day(post.event_date)}: ${post.title}`))
  lines.push('', list.length ? 'Your mission is waiting in My Coach:' : 'Do today’s session in My Coach. It takes about 10 minutes:', link)
  return lines.join('\n')
}
