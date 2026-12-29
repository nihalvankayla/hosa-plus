import { COMPETITION } from './competition.js'

// Spaced repetition: each correct answer on a due card moves it to the next gap (in days).
const GAPS = [1, 3, 7, 14, 30, 60]
const STRONG_GAP = 7
const MAX_DUE_PER_SESSION = 25
const FINAL_REVIEW_DAYS = 7

/* ── Dates (calendar days in the student's own time zone) ── */
export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(key, days) {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + days))
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000)
}

/* ── Card state ── */
function gapOf(row) {
  if (!row || row.rating === 'review-again') return 0
  return Math.max(0, daysBetween(dayKey(new Date(row.last_seen)), row.next_review_date))
}

export function cardLevel(row) {
  if (!row) return 'new'
  return gapOf(row) >= STRONG_GAP ? 'strong' : 'learning'
}

export function isWeak(row) {
  if (!row) return false
  return row.rating === 'review-again' || (row.times_seen >= 3 && row.times_correct / row.times_seen < 0.6)
}

export function isDue(row, today) {
  if (!row) return false
  if (row.next_review_date <= today) return true
  // In the last week before competition, every card comes back once more.
  const finalStart = addDays(COMPETITION.start, -FINAL_REVIEW_DAYS)
  return today >= finalStart && today < COMPETITION.start && dayKey(new Date(row.last_seen)) < finalStart
}

function strength(row) {
  if (!row) return 0
  const gap = gapOf(row)
  if (gap === 0) return 0.1
  if (gap < 3) return 0.25
  if (gap < 7) return 0.45
  if (gap < 14) return 0.75
  if (gap < 30) return 0.9
  return 1
}

// Returns the updated progress row after an answer. result: 'correct' | 'almost' | 'wrong'
export function applyAnswer(previous, result, { userId, eventId, cardId, now = new Date() }) {
  const today = dayKey(now)
  const stamp = now.toISOString()
  const row = {
    user_id: userId,
    event_id: eventId,
    card_id: cardId,
    rating: previous?.rating,
    next_review_date: previous?.next_review_date,
    last_seen: previous?.last_seen,
    times_seen: (previous?.times_seen || 0) + 1,
    times_correct: (previous?.times_correct || 0) + (result === 'correct' ? 1 : 0),
    updated_at: stamp,
  }

  if (result === 'wrong') {
    return { ...row, rating: 'review-again', next_review_date: addDays(today, 1), last_seen: stamp }
  }

  // Extra practice before a card is due counts toward accuracy, but doesn't stretch
  // its schedule: cramming a card five times in a day isn't the same as remembering it.
  if (previous && !isDue(previous, today)) return row

  const gap = gapOf(previous)
  const nextGap = result === 'correct' ? GAPS.find((g) => g > gap) || GAPS.at(-1) : Math.max(1, gap)
  return {
    ...row,
    rating: result === 'correct' ? 'got-it' : 'almost',
    next_review_date: addDays(today, nextGap),
    last_seen: stamp,
  }
}

/* ── Building a session ── */
export function planToday(cards, progress, log, today = dayKey()) {
  const due = cards
    .filter((card) => isDue(progress[card.id], today))
    .sort((a, b) => Number(isWeak(progress[b.id])) - Number(isWeak(progress[a.id]))
      || progress[a.id].next_review_date.localeCompare(progress[b.id].next_review_date))
  const unseen = cards.filter((card) => !progress[card.id])
  // Spread new cards out so all are learned about two weeks before competition.
  const daysToLearn = Math.max(1, daysBetween(today, COMPETITION.start) - 14)
  const dailyNew = Math.min(15, Math.max(5, Math.ceil(unseen.length / daysToLearn)))
  const newLeft = Math.max(0, dailyNew - (log.days?.[today]?.n || 0))

  return { due: due.slice(0, MAX_DUE_PER_SESSION), dueTotal: due.length, fresh: unseen.slice(0, newLeft), unseen }
}

export function buildQueue({ due = [], fresh = [] }, progress) {
  const steps = shuffle(due).map((card) => ({ card, type: reviewType(card, progress[card.id]) }))
  // New cards come in threes: see all three, then get quizzed on them.
  for (let i = 0; i < fresh.length; i += 3) {
    const group = fresh.slice(i, i + 3)
    steps.push(...group.map((card) => ({ card, type: 'learn' })))
    steps.push(...shuffle(group).map((card) => ({ card, type: 'choice' })))
  }
  return steps
}

// Start with recognizing the answer; once a card is familiar, make them produce it.
function reviewType(card, row) {
  if (gapOf(row) < 3) return 'choice'
  return card.kind === 'spelling' ? 'spell' : 'recall'
}

export function makeQuestion(card, pool) {
  if (card.kind === 'spelling') {
    return { prompt: `Which spelling is correct? (${card.definition})`, answer: card.term, options: shuffle([card.term, ...card.wrong]) }
  }
  if (card.kind === 'question') {
    return { prompt: card.term, answer: card.definition, options: shuffle([card.definition, ...card.wrong]) }
  }
  const others = shuffle(pool.filter((c) => c.kind === 'term' && c.id !== card.id && c.term !== card.term && c.definition !== card.definition))
  const ranked = [...others.filter((c) => c.topic === card.topic), ...others.filter((c) => c.topic !== card.topic)]
  const wrong = [...new Set(ranked.map((c) => c.term))].slice(0, 3)
  return { prompt: hideTerm(card), answer: card.term, options: shuffle([card.term, ...wrong]) }
}

// Students' own cards often repeat the term in the definition, which would give it away.
function hideTerm(card) {
  const escaped = card.term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return card.term.trim().length < 4 ? card.definition : card.definition.replace(new RegExp(escaped, 'gi'), '_____')
}

// Picks test questions in the same proportions as the official test plan. With progress, questions
// the student hasn't seen come first, then the ones seen longest ago, so tests don't repeat.
export function pickTest(cards, plan, count, progress = {}) {
  const seen = (card) => progress[card.id]?.updated_at || ''
  const freshLast = (list) => shuffle(list).sort((a, b) => seen(b).localeCompare(seen(a)))
  if (!plan) return shuffle(freshLast(cards).slice(-count))
  const groups = plan.map(([topic, weight]) => ({ weight, left: freshLast(cards.filter((card) => card.topic === topic)), taken: 0 }))
  const picked = []
  while (picked.length < count) {
    const open = groups.filter((group) => group.left.length)
    if (!open.length) break
    // Next question comes from the topic furthest below its share.
    const next = open.reduce((a, b) => ((b.taken + 1) / b.weight < (a.taken + 1) / a.weight ? b : a))
    next.taken += 1
    picked.push(next.left.pop())
  }
  return shuffle(picked)
}

// Questions with their choices already mixed, for paper.
export const makeQuiz = (cards, plan, count) => pickTest(cards, plan, count).map((card) => ({ card, ...makeQuestion(card, cards) }))

// The real test has 50 questions in 60 (or 90) minutes; timed tests here keep that pace.
const FULL_TEST = 50
export function testSize(cards, event) {
  const tested = event.plan ? cards.filter((card) => event.plan.some(([topic]) => topic === card.topic)) : cards
  return Math.min(FULL_TEST, tested.length)
}

export function makeTest(cards, event, count, timed, progress) {
  const questions = pickTest(cards, event.plan, count, progress)
  return { questions, seconds: timed ? Math.round((questions.length * event.minutes * 60) / FULL_TEST) : null }
}

export function shuffle(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/* ── Metrics ── */
export function getStats(cards, progress, log, today = dayKey()) {
  const topics = new Map()
  const counts = { new: 0, learning: 0, strong: 0 }
  let seen = 0
  let correct = 0
  let total = 0

  cards.forEach((card) => {
    const row = progress[card.id]
    const level = cardLevel(row)
    counts[level] += 1
    seen += row?.times_seen || 0
    correct += row?.times_correct || 0
    total += strength(row)
    const topic = topics.get(card.topic) || { name: card.topic, total: 0, started: 0, strong: 0, sum: 0 }
    topic.total += 1
    topic.started += row ? 1 : 0
    topic.strong += level === 'strong' ? 1 : 0
    topic.sum += strength(row)
    topics.set(card.topic, topic)
  })

  const days = log.days || {}
  return {
    counts,
    mastery: cards.length ? Math.round((total / cards.length) * 100) : 0,
    accuracy: seen ? Math.round((correct / seen) * 100) : null,
    weak: cards.filter((card) => isWeak(progress[card.id])),
    topics: [...topics.values()].map(({ sum, ...t }) => ({ ...t, mastery: Math.round((sum / t.total) * 100) })),
    streak: getStreak(days, today),
    studiedToday: days[today]?.r || 0,
    recentDays: Array.from({ length: 14 }, (_, i) => {
      const key = addDays(today, i - 13)
      return { key, answered: days[key]?.r || 0, correct: days[key]?.c || 0 }
    }),
    tests: log.tests || [],
    runs: log.runs || [],
    checks: log.checks || {},
    drafts: log.drafts || {},
  }
}

function getStreak(days, today) {
  // Today doesn't break a streak until it's over.
  let key = days[today]?.r ? today : addDays(today, -1)
  let streak = 0
  while (days[key]?.r) {
    streak += 1
    key = addDays(key, -1)
  }
  return streak
}

/* ── Study log: { days: { '2027-01-05': { r: answered, c: correct, n: new cards } }, tests, runs, checks, drafts } ── */
// runs: round-two practice attempts. checks: saved checklists, { [skill]: { at, done: [step] } }
export function logAnswer(log, { correct, isNew }, today = dayKey()) {
  const day = log.days?.[today] || { r: 0, c: 0, n: 0 }
  return {
    ...log,
    days: { ...log.days, [today]: { r: day.r + 1, c: day.c + (correct ? 1 : 0), n: day.n + (isNew ? 1 : 0) } },
  }
}

export function mergeLogs(a = {}, b = {}) {
  const days = { ...a.days }
  Object.entries(b.days || {}).forEach(([key, day]) => {
    if (!days[key] || day.r > days[key].r) days[key] = day
  })
  // Checklists and drafts: the most recently edited copy wins.
  const newest = (x, y) => {
    const merged = { ...x }
    Object.entries(y || {}).forEach(([key, saved]) => {
      if (!merged[key] || saved.at > merged[key].at) merged[key] = saved
    })
    return merged
  }
  const byTime = (x, y) => [...new Map([...(x || []), ...(y || [])].map((item) => [item.at, item])).values()].sort((p, q) => p.at.localeCompare(q.at))
  return {
    days: Object.fromEntries(Object.entries(days).sort().slice(-200)),
    tests: byTime(a.tests, b.tests).slice(-50),
    runs: byTime(a.runs, b.runs).slice(-150),
    checks: newest(a.checks, b.checks),
    drafts: newest(a.drafts, b.drafts),
  }
}
