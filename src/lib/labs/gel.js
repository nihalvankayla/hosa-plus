import { int, pick, round, sample } from './random.js'

// DNA gels: small pieces travel farther, in a straight line against the log of their size.
export const LADDER = [10000, 5000, 3000, 2000, 1500, 1000, 750, 500, 250]
const TOP = 6
const BOTTOM = 94
const log = Math.log10
export const distance = (size) => TOP + ((log(12000) - log(size)) / (log(12000) - log(200))) * (BOTTOM - TOP)

const PUZZLES = [
  (r) => { const ladder = pick(r, LADDER.slice(1, 8)); return { kind: 'size', lanes: [[ladder]], q: 'About how big is the band in lane 1?', answer: ladder, options: [ladder, ...sample(r, LADDER.filter((size) => size !== ladder), 3)], show: (size) => `${size.toLocaleString()} bp`, why: 'Line the band up with the size standard on the left.' } },
  (r) => { const sizes = sample(r, LADDER, 4); const small = Math.min(...sizes); return { kind: 'smallest', lanes: sizes.map((size) => [size]), q: 'Which lane holds the smallest piece of DNA?', answer: sizes.indexOf(small), options: [0, 1, 2, 3], show: (lane) => `Lane ${lane + 1}`, why: 'Small pieces slip through the gel faster, so they end up farthest from the wells.' } },
  (r) => { const total = pick(r, [4000, 5000, 6000]); const cuts = int(r, 1, 3); const parts = split(r, total, cuts); return { kind: 'cuts', lanes: [parts], q: `A circular plasmid of ${total.toLocaleString()} bp was cut by one enzyme. How many cut sites does it have?`, answer: cuts, options: [1, 2, 3, 4], show: (n) => `${n}`, why: `A circle cut ${cuts} ${cuts === 1 ? 'time gives 1 piece' : `times gives ${cuts} pieces`}. The bands add up to ${total.toLocaleString()}.` } },
  (r) => { const people = Array.from({ length: 4 }, () => sample(r, [5000, 3000, 2000, 1500, 1000, 750, 500], 3)); const guilty = int(r, 1, 3); return { kind: 'match', lanes: [people[guilty], ...people.slice(1)], labels: ['Scene', 'A', 'B', 'C'], q: 'Whose DNA matches the crime scene?', answer: guilty, options: [1, 2, 3], show: (n) => `Suspect ${'ABC'[n - 1]}`, why: 'Every band must line up. One extra or missing band rules a person out.', distinct: people.slice(1).every((p, i) => i + 1 === guilty || p.slice().sort().join() !== people[guilty].slice().sort().join()) } },
]

function split(rand, total, pieces) {
  if (pieces === 1) return [total]
  if (pieces === 2) { const a = total * pick(rand, [0.6, 0.7, 0.75]); return [a, total - a] }
  return [total * 0.5, total * 0.35, total * 0.15]
}

export function makeGel(rand = Math.random) {
  for (;;) {
    const puzzle = pick(rand, PUZZLES)(rand)
    if (puzzle.distinct !== false) return puzzle
  }
}

// Micropipettes: pick the right one, then dial the right number.
export const PIPETTES = [{ name: 'P20', min: 2, max: 20, places: 1 }, { name: 'P200', min: 20, max: 200, places: 0 }, { name: 'P1000', min: 100, max: 1000, places: 0 }]
export const rightPipette = (volume) => PIPETTES.find((tool) => volume >= tool.min && volume <= tool.max).name
export function makeTransfer(rand = Math.random) {
  const tool = pick(rand, PIPETTES)
  const volume = tool.name === 'P20' ? round(int(rand, 4, 38) / 2, 1) : tool.name === 'P200' ? int(rand, 5, 40) * 5 : int(rand, 21, 100) * 10
  return { volume, tool: rightPipette(volume) }
}
// The three numbers in a pipette's window.
export const windowDigits = (name, volume) => (name === 'P20' ? Math.round(volume * 10) : name === 'P200' ? Math.round(volume) : Math.round(volume / 10)).toString().padStart(3, '0')
