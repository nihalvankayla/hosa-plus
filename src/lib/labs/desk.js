import { sample } from './random.js'

// Case desks deal a mixed set of ten. Item kinds, drawn by src/components/labs/CaseDesk.jsx:
//   choice: { tag, scene, q, options, answer, why }     number: { tag, q, answer, unit, within, steps }
//   order:  { tag, q, items, shown, why }                spot:   { tag, q, head, rows, bad, why }
// Any item can also carry a `table` ({ head, rows }) or a food `label`.
const used = new Map()

// Picks cases you haven't seen lately. Once the list runs out, it starts over.
export function unseen(rand, name, list, count) {
  let seen = used.get(name) || new Set()
  if (list.length - seen.size < count) seen = new Set()
  const picked = sample(rand, list.filter((item) => !seen.has(item)), count)
  picked.forEach((item) => seen.add(item))
  used.set(name, seen)
  return picked
}
export const mix = (rand, list) => sample(rand, list, list.length)

// Bank rows look like [scene, answer, [wrong, wrong, wrong], why, question?].
export const choice = (rand, tag, question, [scene, answer, wrong, why, own]) => ({ kind: 'choice', tag, scene, q: own || question, options: mix(rand, [answer, ...wrong]), answer, why })
export const fromBank = (rand, tag, question, bank, count) => unseen(rand, tag, bank, count).map((row) => choice(rand, tag, question, row))

// "$1,250" and "12.5%" both count as numbers.
export function checkNumber(item, text) {
  const value = Number(String(text).replace(/[^0-9.-]/g, ''))
  if (!String(text).match(/\d/) || !Number.isFinite(value)) return null
  return Math.abs(value - item.answer) <= (item.within || 0) + 1e-9
}
