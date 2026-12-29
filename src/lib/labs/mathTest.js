import { makeProblem } from './math.js'
import { pick, sample } from './random.js'

// Multiple-choice math that's new every time, in the same mix as the Medical Math test plan.
const MIX = [
  ['Dosages & IV', 38, ['Tablets and liquids', 'Weight-based doses', 'IV rates']],
  ['Measurement & Conversion', 31, ['Metric conversions']],
  ['Dilutions & Concentrations', 31, ['Dilutions and solutions']],
]
const decimals = (value) => (String(value).split('.')[1] || '').length
const show = (value, unit) => `${value.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${unit}`.trim()

// Wrong answers come from real slips: a misplaced decimal, doubling, halving, or rounding the wrong way.
export function slips({ answer, q }, rand = Math.random) {
  const places = decimals(answer)
  const tidy = (value) => Number(value.toFixed(places || (value < 10 && value % 1 ? 1 : 0)))
  const near = /pediatric rule/.test(q)
    ? [answer + 0.1, answer - 0.1, answer + 0.2, answer + 1]
    : [answer * 2, answer / 2, answer * 1.25, answer * 0.8, answer * 1.5, answer * 0.75, answer * 1.1, answer + 1, answer + 2]
  const far = /pediatric rule/.test(q) ? [] : [answer * 10, answer / 10]
  const usable = (list, taken) => [...new Set(list.map(tidy))].filter((value) => value > 0 && !taken.includes(value))
  const decimal = far.length ? sample(rand, [...new Set(far.map((value) => Number(value.toFixed(4))))].filter((value) => value > 0 && value !== answer), 1) : []
  return [...decimal, ...sample(rand, usable(near, [answer, ...decimal]), 3 - decimal.length)]
}

export function makeMathTest(count, rand = Math.random) {
  const seen = new Set()
  const cards = []
  const taken = MIX.map(() => 0)
  while (cards.length < count) {
    const next = MIX.reduce((best, [, weight], i) => ((taken[i] + 1) / weight < (taken[best] + 1) / MIX[best][1] ? i : best), 0)
    const [topic, , types] = MIX[next]
    const problem = makeProblem(pick(rand, types), pick(rand, [2, 3, 3]), rand)
    const wrong = slips(problem, rand)
    if (seen.has(problem.q) || wrong.length < 3) continue
    seen.add(problem.q)
    taken[next] += 1
    cards.push({ id: `math-${cards.length}`, kind: 'question', topic, term: problem.q, definition: show(problem.answer, problem.unit), wrong: wrong.map((value) => show(value, problem.unit)), why: `${problem.steps.join('. ')}.` })
  }
  return sample(rand, cards, cards.length)
}
