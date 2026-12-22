import { CASES, DECOYS } from '../data/diagnoses.js'

export const caseAt = (index) => {
  const [answer, others, clues, learn] = CASES[index]
  return { index, answer, others: others.split('|').filter(Boolean), clues, learn }
}
// New cases first, then the ones that took the most clues.
export function pickCase(results, random = Math.random) {
  const fresh = CASES.map(([answer], index) => ({ answer, index })).filter(({ answer }) => results[answer] === undefined)
  if (fresh.length) return fresh[Math.floor(random() * fresh.length)].index
  const lowest = Math.min(...Object.values(results))
  const hard = CASES.map(([answer], index) => ({ answer, index })).filter(({ answer }) => (results[answer] ?? 0) === lowest)
  return hard[Math.floor(random() * hard.length)].index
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

// Points: 5 for one clue, down to 1 for all five, 0 for a miss. Saved in the study log as checks.diagnosis: ['Appendicitis:4', ...].
export const diagnosisResults = (saved = []) => Object.fromEntries(saved.map((entry) => { const at = entry.lastIndexOf(':'); return [entry.slice(0, at), Number(entry.slice(at + 1))] }))
