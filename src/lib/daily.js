import { CASES, DECOYS, FIRST_DAY } from '../data/dailyCases.js'
import { addDays, daysBetween } from './studyEngine.js'

export const caseNumber = (day) => daysBetween(FIRST_DAY, day)
export function caseFor(day) {
  const number = caseNumber(day)
  const [answer, others, clues, learn] = CASES[((number % CASES.length) + CASES.length) % CASES.length]
  return { number: number + 1, answer, others: others.split('|').filter(Boolean), clues, learn }
}

const plain = (text) => text.toLowerCase().replace(/['’]s?\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
export const isRight = (guess, item) => [item.answer, ...item.others].some((name) => plain(name) === plain(guess))

const NAMES = [...new Set([...CASES.map(([answer]) => answer), ...DECOYS])].sort((a, b) => a.localeCompare(b))
export function suggest(text, used = []) {
  const want = plain(text)
  if (want.length < 2) return []
  // Other names lead to the main one, so "mono" finds mononucleosis.
  const matches = (name) => [name, ...(CASES.find(([answer]) => answer === name)?.[1].split('|') || [])].map(plain)
  const rank = (name) => (matches(name).some((item) => item.startsWith(want)) ? 0 : matches(name).some((item) => item.includes(` ${want}`)) ? 1 : 2)
  return NAMES.filter((name) => !used.includes(name) && rank(name) < 2).sort((a, b) => rank(a) - rank(b)).slice(0, 6)
}

// Points: 5 for one clue, down to 1 for all five, 0 for a miss. Saved in the study log as checks.daily: ['2027-01-05:4', ...].
export const dailyResults = (saved = []) => Object.fromEntries(saved.map((entry) => { const [day, points] = entry.split(':'); return [day, Number(points)] }))
export function dailyStreak(results, today) {
  let day = results[today] === undefined ? addDays(today, -1) : today
  let count = 0
  while (results[day] !== undefined) { count += 1; day = addDays(day, -1) }
  return count
}
export const shareText = (item, points) => `HOSA Plus Daily Diagnosis #${item.number}: ${points ? `solved with ${6 - points} ${points === 5 ? 'clue' : 'clues'}` : 'stumped me'}\n${'🟥'.repeat(points ? 5 - points : 5)}${points ? '🟩' : ''}${'⬜'.repeat(points ? points - 1 : 0)}`
