import { COMPETITION } from './competition.js'
import { dueLabel } from './planner.js'
import { isStageDone, linkPath, stageDue } from './studyPlan.js'
import { addDays, dayKey, daysBetween } from './studyEngine.js'

/* ── Estimated test score ──
   Three honest inputs: how well each card is known, the placement test for topics not studied
   yet, and real practice test scores. It is an estimate, and the app always says so. */
const START = 0.35 // a new member who has taken Health Science classes beats pure guessing
const OUTSIDE = 0.12 // the real test asks things these cards don't cover

const average = (list) => (list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0)

// Placement answers are saved as "topic|points|questions". A right guess counts for a quarter.
export function placementOf(checks) {
  const topics = {}
  ;(checks.placement?.done || []).forEach((entry) => { const [name, points, count] = entry.split('|'); topics[name] = { points: Number(points), count: Number(count) } })
  const all = Object.values(topics)
  const count = all.reduce((sum, topic) => sum + topic.count, 0)
  const base = count ? all.reduce((sum, topic) => sum + topic.points, 0) / count : START
  // With only a few questions per topic, lean on the overall result.
  return { taken: count > 0, base, of: (name) => (topics[name] ? (topics[name].points + 2 * base) / (topics[name].count + 2) : base) }
}

function known(row, today) {
  if (row.rating === 'review-again') return 0.4
  const gap = Math.max(0, daysBetween(dayKey(new Date(row.last_seen)), row.next_review_date))
  const base = gap < 3 ? 0.6 : gap < 7 ? 0.7 : gap < 14 ? 0.82 : gap < 30 ? 0.9 : 0.94
  const late = daysBetween(row.next_review_date, today)
  return late > Math.max(7, gap) ? base - 0.12 : base
}

export function estimateScore({ event, cards, progress, stats, days, today }) {
  if (event.kind === 'project' || event.id === 'medical-reading' || !cards.length) return null
  const placement = placementOf(stats.checks)
  const started = stats.counts.learning + stats.counts.strong
  const tests = stats.tests.filter((test) => daysBetween(dayKey(new Date(test.at)), today) <= 45)
  if (!placement.taken && started < 15 && !tests.length) return null

  const own = cards.filter((card) => !card.custom)
  const weights = new Map(event.plan || [])
  const topics = new Map()
  own.forEach((card) => { if (!event.plan || weights.has(card.topic)) topics.set(card.topic, [...(topics.get(card.topic) || []), card]) })
  // seenLevel and freshLevel say how well studied and newly learned cards will be known later.
  const model = (extra = 0, seenLevel = null, freshLevel = 0.85) => {
    let sum = 0
    let total = 0
    const unseen = own.filter((card) => !progress[card.id]).length
    const share = unseen ? Math.min(1, extra / unseen) : 0
    topics.forEach((list, name) => {
      const guess = placement.of(name)
      const mean = average(list.map((card) => {
        const row = progress[card.id]
        if (row) { const now = known(row, today); return seenLevel ? seenLevel(now) : now }
        return share * freshLevel + (1 - share) * guess
      }))
      const weight = weights.get(name) || list.length
      sum += weight * ((1 - OUTSIDE) * mean + OUTSIDE * placement.base)
      total += weight
    })
    return total ? sum / total : placement.base
  }

  const now = model()
  const weigh = (test) => test.total * 0.5 ** (daysBetween(dayKey(new Date(test.at)), today) / 14)
  const evidence = tests.reduce((sum, test) => sum + weigh(test), 0)
  const measured = evidence ? tests.reduce((sum, test) => sum + weigh(test) * (test.score / test.total), 0) / evidence : now
  const trust = Math.min(0.6, evidence / (evidence + 60))
  const score = now * (1 - trust) + measured * trust
  // How far real tests sit from the card model. Half of that gap is assumed to stay.
  const offset = (score - now) / 2

  const left = Math.max(0, daysBetween(today, COMPETITION.start))
  const window = Array.from({ length: 14 }, (_, i) => addDays(today, -i))
  const first = Object.keys(days).sort()[0] || today
  const length = Math.min(14, Math.max(5, daysBetween(first, today) + 1))
  const pace = { share: window.filter((day) => days[day]?.r >= 5).length / length, fresh: window.reduce((sum, day) => sum + (days[day]?.n || 0), 0) / length }
  const unseen = own.filter((card) => !progress[card.id]).length
  const answers = own.reduce((sum, card) => sum + (progress[card.id]?.times_seen || 0), 0)
  const right = own.reduce((sum, card) => sum + (progress[card.id]?.times_correct || 0), 0)
  // Students who miss a lot now will still miss some later, even with steady study.
  const struggle = answers >= 30 ? Math.max(0, 0.82 - right / answers) * 0.7 : 0
  const later = (share, fresh) => {
    const effort = Math.min(1, share * 1.3)
    const time = Math.min(1, left / 14)
    const level = (now) => (effort < 0.1 ? now - 0.08 * time : now + Math.max(0, 0.93 - struggle - now) * effort * time)
    return model(fresh * Math.max(0, left - 7), level, 0.72 + 0.16 * effort - struggle) + offset
  }
  const tidy = (value) => Math.round(Math.min(0.97, Math.max(0.2, value)) * 100)
  return {
    now: tidy(score),
    later: left ? tidy(later(pace.share, pace.fresh)) : tidy(score),
    best: left ? Math.max(tidy(later(0.9, unseen / Math.max(1, left - 14))), tidy(later(pace.share, pace.fresh))) : tidy(score),
    margin: Math.round(15 - Math.min(9, answers / 40 + evidence / 15)),
  }
}

/* ── Judged work ── */
// Latest score for each sheet, from other people's judging or your own.
export function latestScores(sheets, judgings, runs) {
  return sheets.map((sheet) => {
    const tries = [
      ...judgings.filter((item) => item.done && item.sheet_id === sheet.id).map((item) => ({ at: item.at, percent: Math.round((item.total / item.possible) * 100) })),
      ...runs.filter((run) => run.skill === `sheet:${sheet.id}`).map((run) => ({ at: run.at, percent: Math.round((run.done / run.total) * 100) })),
    ].sort((a, b) => a.at.localeCompare(b.at))
    return { sheet, last: tries.at(-1) || null }
  })
}

export function projectProgress(stages, checks) {
  const total = stages.reduce((sum, stage) => sum + stage.steps.length, 0)
  const done = stages.reduce((sum, stage) => sum + Math.min(stage.steps.length, checks[stage.id]?.done.length || 0), 0)
  return total ? Math.round((done / total) * 100) : null
}

/* ── What to do next, most useful first ── */
export function nextSteps({ event, plan, stats, skills, today, scores, missions, trainers }) {
  const steps = []
  const add = (id, title, why, to, minutes) => { if (!steps.some((step) => step.to === to)) steps.push({ id, title, why, to, minutes }) }
  const isProject = event.kind === 'project'
  const started = stats.counts.learning + stats.counts.strong
  const age = (at) => (at ? daysBetween(dayKey(new Date(at)), today) : Infinity)
  const lastRun = (match) => stats.runs.filter((run) => match(run.skill)).at(-1)?.at
  const left = daysBetween(today, COMPETITION.start)

  missions.filter((mission) => !mission.done && daysBetween(today, mission.due) <= 2)
    .forEach((mission) => add(`mission:${mission.id}`, mission.title, `A chapter mission from your officers. Due: ${dueLabel(mission.due, today).replace('Overdue: ', 'it was ')}.`, linkPath(mission.link), 15))

  if (!isProject && event.id !== 'medical-reading' && !stats.checks.placement && !stats.tests.length && started < 40) {
    add('placement', 'Take your placement test', '20 questions. It finds your weak topics and gives you a starting score to beat.', '/placement', 10)
  }

  const stages = skills.filter((skill) => skill.weeks && !isStageDone(skill, stats.checks))
  const late = stages.find((stage) => stageDue(stage) < today)
  const project = late || stages[0]
  const projectStep = () => project && add('stage', project.name, late ? `This step of your project was due ${dueLabel(stageDue(late), today).replace('Overdue: ', '')}. Do one part of it now.` : `The next step of your project. Aim to finish by ${dueLabel(stageDue(project), today)}.`, `/presentation?start=${encodeURIComponent(`skill:${project.id}`)}`, 25)
  if (isProject) projectStep()

  const ready = plan.due.length + plan.fresh.length
  if (ready) {
    add('session', "Do today's study session", plan.due.length ? `${plan.due.length} ${plan.due.length === 1 ? 'card is' : 'cards are'} about to slip out of memory${plan.fresh.length ? `, and ${plan.fresh.length} new ones are ready` : ''}.` : `Learn ${plan.fresh.length} new cards.`, '/study?start=session', Math.max(3, Math.ceil(plan.due.length * 0.4 + plan.fresh.length * 0.8)))
  }

  const weakest = [...scores].sort((a, b) => (a.last?.percent ?? -1) - (b.last?.percent ?? -1) || 0)[0]
  if (weakest && age(weakest.last?.at) >= 2 && (!weakest.last || weakest.last.percent < 85 || age(weakest.last.at) > 10)) {
    add('judge', weakest.last ? `Beat ${weakest.last.percent}% on ${weakest.sheet.name}` : `Get your first score on ${weakest.sheet.name}`,
      weakest.sheet.kind === 'skill' ? (weakest.last?.percent < 70 ? 'You need 70% on skills to place.' : 'Judges score every step, so practice on the real score sheet.') : 'Present to a partner and see where the points go.', '/judge', (weakest.sheet.minutes || 6) + 4)
  }

  const lastTest = stats.tests.at(-1)?.at
  if (!isProject && started >= 30 && age(lastTest) > 5) {
    add('test', left <= 21 ? 'Take a full timed test' : 'Take a 10-question test', lastTest ? `Your last one was ${age(lastTest)} days ago.` : 'See whether you know it without hints.', left <= 21 ? '/study?start=fulltest' : '/study?start=test', left <= 21 ? event.minutes : 5)
  }

  if (isProject && age(lastRun((skill) => skill === 'speech')) > 6) add('speech', 'Rehearse with the Speech Coach', 'Hear your pace, pauses, and filler words. Recordings stay on your phone.', '/speech', 8)

  const trainer = trainers.map((item) => ({ item, at: lastRun((skill) => skill === `lab:${item[0]}`) })).sort((a, b) => (a.at || '').localeCompare(b.at || ''))[0]
  if (trainer && age(trainer.at) > 2) add('lab', trainer.item[1], trainer.item[2] + '.', `/lab?t=${trainer.item[0]}`, 6)

  const topic = [...stats.topics].filter((item) => item.name !== 'My Cards' && item.started).sort((a, b) => a.mastery - b.mastery)[0]
  if (topic && topic.mastery < 80) add('topic', `Practice ${topic.name}`, `Your lowest topic so far, at ${topic.mastery}%.`, `/study?start=${encodeURIComponent(`topic:${topic.name}`)}`, 7)
  return steps
}
