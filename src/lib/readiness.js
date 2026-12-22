import { SQT1_EVENTS } from '../data/events.js'
import { PROJECTS } from '../data/projects.js'
import { hasTool } from '../data/tools.js'
import { TRAINERS } from '../data/trainers.js'
import { COMPETITION } from './competition.js'
import { addDays, dayKey, daysBetween } from './studyEngine.js'

const average = (list) => (list.length ? Math.round(list.reduce((sum, value) => sum + value, 0) / list.length) : null)
// Projects should be steadily finished over the last 12 weeks.
export const projectTarget = (today) => Math.round(Math.min(1, Math.max(0, 1 - daysBetween(today, COMPETITION.start) / 84)) * 100)

// Why a member may need a hand, or '' when they're on track.
export function concern(member, isProject, today) {
  if (!member.updated_at) return 'Hasn\'t started'
  const quiet = daysBetween(dayKey(new Date(member.updated_at)), today)
  if (quiet > 9) return `Quiet for ${quiet} days`
  if (isProject) return member.project !== null && member.project < projectTarget(today) - 20 ? 'Behind on the project' : ''
  if (member.estimate === null) return 'No score yet'
  return member.estimate < 55 ? 'Low estimate' : ''
}

export function groupReadiness(rows, today) {
  const groups = new Map()
  rows.forEach((row) => { if (row.event_id) groups.set(row.event_id, [...(groups.get(row.event_id) || []), row]) })
  return [...groups].map(([id, list]) => {
    const event = SQT1_EVENTS.find((item) => item.id === id) || { id, name: id }
    const isProject = event.kind === 'project'
    const members = list.map((member) => ({ ...member, concern: concern(member, isProject, today) })).sort((a, b) => Number(!a.concern) - Number(!b.concern) || a.name.localeCompare(b.name))
    const help = members.filter((member) => member.concern).length
    const share = help / members.length
    const pick = (key) => average(members.map((member) => member[key]).filter((value) => value !== null && value !== undefined).map(Number))
    return { id, name: event.name, isProject, members, help, level: share >= 0.5 ? 'red' : share > 0 ? 'amber' : 'green', estimate: pick('estimate'), forecast: pick('forecast'), project: pick('project'), mock: pick('mock') }
  }).sort((a, b) => ['red', 'amber', 'green'].indexOf(a.level) - ['red', 'amber', 'green'].indexOf(b.level) || b.help - a.help || a.name.localeCompare(b.name))
}

export const MISSION_KINDS = [
  ['session', 'Finish a study session', (event) => event.kind !== 'project'], ['test', 'Take a 10-question test', (event) => event.kind !== 'project'], ['fulltest', 'Take a full timed test', (event) => event.kind !== 'project'],
  ['placement', 'Take the placement test', (event) => event.kind !== 'project' && event.id !== 'medical-reading'], ['project', 'Work on your project', (event) => event.kind === 'project'], ['project:talk', 'Rehearse with your notecards', (event) => Boolean(PROJECTS[event.id]?.talk)],
  ['books', 'Read today and update your Reading Tracker', (event) => event.id === 'medical-reading'], ['judge', 'Get judged on the real score sheet', (event) => hasTool(event, '/judge')], ['speech', 'Rehearse with the Speech Coach', (event) => hasTool(event, '/speech')],
  ['patients', 'Save a virtual patient', (event) => hasTool(event, '/patients')], ['scenarios', 'Finish a Scenario Lab case', (event) => hasTool(event, '/scenarios')],
  ...TRAINERS.map(([id, name, , , events]) => [`lab:${id}`, `Practice with ${name}`, (event) => events.includes(event.id)]),
]
// Activities that fit one event, or everyone when no event is chosen.
export function missionsFor(eventId) {
  const events = eventId ? SQT1_EVENTS.filter((event) => event.id === eventId) : SQT1_EVENTS
  return MISSION_KINDS.filter(([, , fits]) => events.every(fits)).map(([id, name]) => [id, name])
}

// One fitting mission for each event that has members, changing from week to week.
export function weeklyMissions(eventIds, today) {
  const week = Math.max(0, Math.floor(daysBetween('2026-12-21', today) / 7))
  const due = addDays(today, 7)
  return eventIds.map((id) => {
    const kinds = missionsFor(id).filter(([kind]) => !['session', 'placement'].includes(kind))
    // The most specific activities take turns, week by week.
    const options = kinds.filter(([kind]) => !['test', 'fulltest'].includes(kind)).concat(kinds.filter(([kind]) => kind === 'test'))
    const [link, title] = options[week % options.length]
    return { event_id: id, link, title, due }
  })
}
