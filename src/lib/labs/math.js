import { int, pick, round } from './random.js'

// Endless dosage and lab math. Each problem: { type, level, q, answer, unit, steps, places }.
// Numbers are built backward from clean answers, so every problem can be done with a basic calculator.
const comma = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 4 })
const PEOPLE = ['patient', 'resident', 'adult patient']
const DRUGS = ['amoxicillin', 'ibuprofen', 'metoprolol', 'furosemide', 'cephalexin', 'gabapentin']

const MAKERS = {
  'Metric conversions': [
    [1, (r) => { const g = pick(r, [0.25, 0.4, 0.5, 0.75, 1.2, 1.5, 2.5, 3.2]); return { q: `Convert ${g} g to mg.`, answer: g * 1000, unit: 'mg', steps: ['1 g = 1,000 mg', `${g} × 1,000 = ${comma(g * 1000)}`] } }],
    [1, (r) => { const mcg = pick(r, [50, 75, 88, 112, 125, 250, 500, 750]); return { q: `Convert ${mcg} mcg to mg.`, answer: mcg / 1000, unit: 'mg', places: 3, steps: ['1 mg = 1,000 mcg', `${mcg} ÷ 1,000 = ${mcg / 1000}`] } }],
    [1, (r) => { const kg = int(r, 9, 95); const lb = round(kg * 2.2, 1); return { q: `Convert ${lb} lb to kg.`, answer: kg, unit: 'kg', steps: ['1 kg = 2.2 lb', `${lb} ÷ 2.2 = ${kg}`] } }],
    [1, (r) => { const oz = int(r, 3, 24); return { q: `A ${pick(r, PEOPLE)} drinks ${oz} fl oz. How many mL is that?`, answer: oz * 30, unit: 'mL', steps: ['1 fl oz = 30 mL', `${oz} × 30 = ${oz * 30}`] } }],
    [2, (r) => { const inch = int(r, 50, 75); return { q: `A ${pick(r, PEOPLE)} is ${Math.floor(inch / 12)} ft ${inch % 12} in tall. What is that in cm, to the nearest whole number?`, answer: round(inch * 2.54), unit: 'cm', steps: [`${Math.floor(inch / 12)} × 12 + ${inch % 12} = ${inch} in`, `${inch} × 2.54 = ${round(inch * 2.54, 2)}`, `Round to ${round(inch * 2.54)}`] } }],
    [2, (r) => { const c = int(r, 360, 405) / 10; const f = round(c * 1.8 + 32, 1); return { q: `Convert ${f} °F to °C, to the nearest tenth.`, answer: round((f - 32) / 1.8, 1), unit: '°C', places: 1, steps: ['°C = (°F − 32) ÷ 1.8', `(${f} − 32) ÷ 1.8 = ${round((f - 32) / 1.8, 2)}`] } }],
  ],
  'Tablets and liquids': [
    [1, (r) => { const have = pick(r, [5, 10, 20, 25, 50, 125, 250]); const n = pick(r, [1.5, 2, 2.5, 3]); return { q: `Ordered: ${pick(r, DRUGS)} ${comma(have * n)} mg. On hand: ${have} mg scored tablets. How many tablets?`, answer: n, unit: 'tablets', places: 1, steps: ['Desired ÷ have', `${comma(have * n)} ÷ ${have} = ${n}`] } }],
    [2, (r) => { const have = pick(r, [100, 125, 200, 250, 400]); const ml = pick(r, [7.5, 10, 12.5, 15, 20]); const want = (have * ml) / 5; return { q: `Ordered: ${comma(want)} mg. On hand: ${have} mg per 5 mL. How many mL?`, answer: ml, unit: 'mL', places: 1, steps: ['(Desired ÷ have) × volume', `(${comma(want)} ÷ ${have}) × 5 = ${ml}`] } }],
    [2, (r) => { const tabs = pick(r, [2, 3, 4]); const mg = pick(r, [125, 250, 500]); const g = (tabs * mg) / 1000; return { q: `Ordered: ${g} g. On hand: ${mg} mg tablets. How many tablets?`, answer: tabs, unit: 'tablets', steps: [`${g} g = ${comma(g * 1000)} mg`, `${comma(g * 1000)} ÷ ${mg} = ${tabs}`] } }],
    [3, (r) => { const units = pick(r, [5000, 10000, 20000]); const ml = pick(r, [0.25, 0.4, 0.5, 0.6, 0.75, 0.8]); return { q: `Ordered: heparin ${comma(units * ml)} units. On hand: ${comma(units)} units per mL. How many mL?`, answer: ml, unit: 'mL', places: 2, steps: ['Desired ÷ have', `${comma(units * ml)} ÷ ${comma(units)} = ${ml}`] } }],
  ],
  'Weight-based doses': [
    [2, (r) => { const kg = int(r, 8, 40); const per = pick(r, [5, 10, 15, 20, 25]); return { q: `A child weighs ${kg} kg. The order is ${per} mg/kg. What is the dose?`, answer: kg * per, unit: 'mg', steps: [`${kg} × ${per} = ${comma(kg * per)}`] } }],
    [2, (r) => { const kg = pick(r, [10, 15, 20, 25, 30, 35]); const per = pick(r, [4, 5, 10, 15]); return { q: `A child weighs ${kg * 2.2 % 1 ? round(kg * 2.2, 1) : kg * 2.2} lb. The order is ${per} mg/kg. What is the dose?`, answer: kg * per, unit: 'mg', steps: [`${round(kg * 2.2, 1)} ÷ 2.2 = ${kg} kg`, `${kg} × ${per} = ${comma(kg * per)}`] } }],
    [3, (r) => { const doses = pick(r, [2, 3, 4]); const each = pick(r, [50, 75, 100, 125, 150]); const kg = pick(r, [10, 15, 20, 25]); const per = (each * doses) / kg; return { q: `A child weighs ${kg} kg. The order is ${round(per, 2)} mg/kg/day in ${doses} equal doses. How much is each dose?`, answer: each, unit: 'mg', steps: [`${kg} × ${round(per, 2)} = ${comma(each * doses)} mg a day`, `${comma(each * doses)} ÷ ${doses} = ${each}`] } }],
    [3, (r) => { const raw = int(r, 105, 489) / 100; const down = Math.floor(raw * 10 + 1e-9) / 10; return { q: `A child's dose works out to ${raw.toFixed(2)} mL. What do you give, to the nearest tenth, using the pediatric rule?`, answer: down, unit: 'mL', places: 1, steps: ['Children\'s doses are always rounded DOWN.', `${raw.toFixed(2)} becomes ${down}`] } }],
  ],
  'IV rates': [
    [2, (r) => { const rate = pick(r, [50, 75, 100, 125, 150]); const h = pick(r, [4, 6, 8, 10, 12]); return { q: `${comma(rate * h)} mL is infused over ${h} hours. What is the rate?`, answer: rate, unit: 'mL/hr', steps: ['Volume ÷ hours', `${comma(rate * h)} ÷ ${h} = ${rate}`] } }],
    [2, (r) => { const ml = pick(r, [50, 100, 150, 200]); const min = pick(r, [20, 30, 45]); return { q: `${ml} mL must infuse in ${min} minutes. What pump rate do you set, to the nearest whole number?`, answer: round((ml * 60) / min), unit: 'mL/hr', steps: ['Volume ÷ minutes × 60', `${ml} ÷ ${min} × 60 = ${round((ml * 60) / min, 1)}`] } }],
    [3, (r) => { const ml = pick(r, [250, 500, 750, 1000]); const h = pick(r, [4, 5, 6, 8, 10]); const drop = pick(r, [10, 15, 20]); const x = (ml * drop) / (h * 60); return { q: `${comma(ml)} mL over ${h} hours with ${drop} gtt/mL tubing. What is the drip rate, to the nearest whole drop?`, answer: round(x), unit: 'gtt/min', steps: ['(Volume × drop factor) ÷ minutes', `(${comma(ml)} × ${drop}) ÷ ${h * 60} = ${round(x, 1)}`, `Round to ${round(x)}`] } }],
    [3, (r) => { const units = pick(r, [20000, 25000]); const rate = pick(r, [12, 15, 18, 20, 24]); return { q: `Heparin ${comma(units)} units in 500 mL runs at ${rate} mL/hr. How many units per hour?`, answer: (units / 500) * rate, unit: 'units/hr', steps: [`${comma(units)} ÷ 500 = ${units / 500} units per mL`, `${units / 500} × ${rate} = ${comma((units / 500) * rate)}`] } }],
  ],
  'Dilutions and solutions': [
    [2, (r) => { const pct = pick(r, [0.9, 2, 3, 5, 10]); const ml = pick(r, [50, 100, 250, 500, 1000]); return { q: `How many grams are in ${comma(ml)} mL of a ${pct}% solution?`, answer: round((pct * ml) / 100, 2), unit: 'g', places: 2, steps: [`${pct}% means ${pct} g per 100 mL`, `${pct} × ${ml / 100} = ${round((pct * ml) / 100, 2)}`] } }],
    [3, (r) => { const stock = pick(r, [10, 20, 40, 50]); const want = pick(r, [1, 2, 4, 5]); const v = pick(r, [100, 200, 500, 1000]); return { q: `How many mL of ${stock}% stock make ${comma(v)} mL of ${want}% solution?`, answer: (want * v) / stock, unit: 'mL', places: 1, steps: ['C1 × V1 = C2 × V2', `${stock} × V = ${want} × ${comma(v)}`, `V = ${comma((want * v) / stock)}`] } }],
    [2, (r) => { const parts = pick(r, [5, 10, 20, 50]); const total = parts * pick(r, [1, 2, 5]); return { q: `You need ${total} mL of a 1:${parts} dilution. How much sample do you use?`, answer: total / parts, unit: 'mL', steps: [`One part in ${parts} total`, `${total} ÷ ${parts} = ${total / parts}`] } }],
    [3, (r) => { const f = pick(r, [2, 5, 10]); const n = pick(r, [3, 4]); return { q: `A sample is diluted 1:${f}, ${n} times in a row. The final dilution is 1 to what number?`, answer: f ** n, unit: '', steps: ['Multiply the dilutions', `${Array(n).fill(f).join(' × ')} = ${comma(f ** n)}`] } }],
  ],
  'Pipettes and lab': [
    [1, (r) => { const ml = pick(r, [0.02, 0.05, 0.1, 0.25, 0.5, 1.5]); return { q: `Convert ${ml} mL to µL.`, answer: ml * 1000, unit: 'µL', steps: ['1 mL = 1,000 µL', `${ml} × 1,000 = ${round(ml * 1000)}`] } }],
    [2, (r) => { const x = pick(r, [2, 5, 10]); const v = pick(r, [50, 100, 200, 500]); return { q: `How many mL of ${x}X buffer make ${v} mL of 1X?`, answer: v / x, unit: 'mL', places: 1, steps: ['C1 × V1 = C2 × V2', `${v} ÷ ${x} = ${v / x}`] } }],
    [3, (r) => { const colonies = int(r, 40, 220); const ng = pick(r, [5, 10, 20]); return { q: `You count ${colonies} colonies from ${ng} ng of plasmid spread on the plate. What is the efficiency in colonies per µg?`, answer: (colonies / ng) * 1000, unit: 'colonies/µg', steps: [`${ng} ng = ${ng / 1000} µg`, `${colonies} ÷ ${ng / 1000} = ${comma((colonies / ng) * 1000)}`] } }],
    [3, (r) => { const s = pick(r, [2, 5, 10]); const total = pick(r, [100, 200, 500]); return { q: `${s} µL of sample goes into ${total - s} µL of buffer. The dilution is 1 to what number?`, answer: total / s, unit: '', steps: [`Total: ${s} + ${total - s} = ${total} µL`, `${total} ÷ ${s} = ${total / s}`] } }],
  ],
}

export const MATH_TYPES = Object.keys(MAKERS)

export function makeProblem(type, level, rand = Math.random) {
  const all = MAKERS[type]
  const fits = all.filter(([difficulty]) => difficulty <= level)
  // Mostly at the student's level, with an easier one now and then.
  const top = fits.filter(([difficulty]) => difficulty === Math.max(...fits.map(([d]) => d)))
  const pool = fits.length ? (rand() < 0.7 ? top : fits) : all
  const [difficulty, make] = pick(rand, pool)
  const problem = make(rand)
  return { type, level: difficulty, places: 0, ...problem, answer: round(problem.answer, 6) }
}

// Accepts "1,250", "1250 mg", and ".5".
export function checkAnswer(problem, text) {
  const match = String(text).replace(/,/g, '').match(/-?\d*\.?\d+/)
  if (!match) return null
  return Math.abs(Number(match[0]) - problem.answer) < Math.max(1e-6, Math.abs(problem.answer) * 1e-6)
}
