import { SQT1_EVENTS } from '../data/events.js'
import { trainersFor } from '../data/trainers.js'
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
  ['session', 'Finish a study session'], ['test', 'Take a 10-question test'], ['fulltest', 'Take a full timed test'], ['placement', 'Take the placement test'], ['judge', 'Get judged on a real score sheet'],
  ['patients', 'Save a virtual patient'], ['speech', 'Rehearse with the Speech Coach'], ['daily', 'Solve a Daily Diagnosis'], ['warroom', 'Update the War Room'],
]

// One fitting mission for each event that has members, changing from week to week.
export function weeklyMissions(eventIds, today) {
  const week = Math.max(0, Math.floor(daysBetween('2026-12-21', today) / 7))
  const due = addDays(today, 7)
  return eventIds.map((id) => {
    const event = SQT1_EVENTS.find((item) => item.id === id)
    const trainer = trainersFor(id)[week % Math.max(1, trainersFor(id).length)]
    const options = id === 'health-policy-writing' ? [['judge', 'Write a practice letter and get it judged'], ['session', 'Finish a study session']]
      : ['prepared-speaking', 'researched-persuasive-writing'].includes(id) ? [['speech', 'Rehearse with the Speech Coach'], ['judge', 'Give your speech to a partner and get judged']]
      : event?.kind === 'project' ? [['warroom', 'Log what you did this week in the War Room'], ['speech', 'Rehearse with the Speech Coach'], ['judge', 'Present to a partner and get judged']]
      : [trainer ? [`lab:${trainer[0]}`, `Practice with ${trainer[1]}`] : ['test', 'Take a 10-question test'], event?.round2?.tab === 'Skills' ? ['judge', 'Get judged on one skill'] : ['test', 'Take a 10-question test'], ['fulltest', 'Take a full timed test']]
    const [link, title] = options[week % options.length]
    return { event_id: id, link, title, due }
  })
}
