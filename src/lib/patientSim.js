import { ACTIONS } from '../data/patients.js'

// Runs a virtual patient. A run is plain data, so every step can be tested:
// { t, vitals, seen: known vitals?, done: Map(action -> time), log, harms, ended }
export const TIME_LIMIT = 480
export const ALL_ACTIONS = Object.values(ACTIONS).flat()
const LIMITS = { hr: [0, 220], sys: [0, 220], dia: [0, 130], rr: [0, 60], spo2: [0, 100], temp: [90, 110], sugar: [0, 500] }
const clamp = (key, value) => Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], value))

export const startRun = () => ({ t: 0, vitals: null, done: new Map(), log: [], harms: [], ended: null })
export const begin = (patient) => ({ ...startRun(), vitals: { ...patient.vitals }, log: [{ t: 0, text: patient.scene, kind: 'scene' }] })

const isStable = (patient, run) => patient.needs.every((need) => run.done.has(need))
const hasCrashed = (patient, vitals) => (patient.crash ? patient.crash(vitals) : false) || vitals.spo2 < 45 || (patient.vitals.sys > 0 && vitals.sys < 45)

export function tick(patient, run, seconds) {
  if (run.ended) return run
  const vitals = { ...run.vitals }
  const minutes = seconds / 60
  if (isStable(patient, run)) {
    // Recover by closing part of the gap each second; most of the way in about a minute.
    const share = 1 - Math.exp(-seconds / 28)
    Object.entries(patient.goal).forEach(([key, goal]) => { vitals[key] += (goal - vitals[key]) * share })
  } else {
    Object.entries(patient.worse).forEach(([key, change]) => { vitals[key] = clamp(key, vitals[key] + change * minutes) })
    Object.entries(patient.help || {}).forEach(([action, changes]) => {
      if (run.done.has(action)) Object.entries(changes).forEach(([key, change]) => { vitals[key] = clamp(key, vitals[key] + change * minutes) })
    })
  }
  const t = run.t + seconds
  if (hasCrashed(patient, vitals)) return { ...run, t, vitals, ended: 'crashed', log: [...run.log, { t, text: patient.crashText || 'Their heart stopped.', kind: 'bad' }] }
  if (t >= TIME_LIMIT) return { ...run, t, vitals, ended: 'time', log: [...run.log, { t, text: 'EMS arrives and takes over.', kind: 'scene' }] }
  return { ...run, t, vitals }
}

export function act(patient, run, id) {
  if (run.ended) return run
  const [, label, cost] = ALL_ACTIONS.find(([action]) => action === id)
  let next = tick(patient, run, cost)
  if (next.ended) return next
  const first = !next.done.has(id)
  const done = new Map(next.done)
  if (first) done.set(id, next.t)
  const add = (text, kind = '') => { next = { ...next, log: [...next.log, { t: next.t, text, kind }] } }

  const needed = patient.before?.[id]
  if (needed && first && !run.done.has(needed[0])) next = { ...next, harms: [...next.harms, needed[1]] }
  if (patient.harm?.[id] && first) {
    next = { ...next, harms: [...next.harms, patient.harm[id]] }
    add(`${label}: ${patient.harm[id]}`, 'bad')
  } else add(`${label}. ${describe(patient, next.vitals, id, done)}`.trim(), patient.key.some(([action]) => action === id) && first ? 'good' : '')
  next = { ...next, done }
  if (id === 'report') return { ...next, ended: isStable(patient, next) ? 'saved' : 'early' }
  return next
}

function describe(patient, vitals, id, done) {
  if (id === 'temp') return `${vitals.temp.toFixed(1)} °F.`
  if (id === 'glucose') return `${Math.round(vitals.sugar)} mg/dL.`
  if (id === 'monitor' && vitals.hr > 0) return 'Numbers are on the screen.'
  if (id === 'recheck') return look(patient, vitals, done)
  if (id === 'report') return 'You give a clear handoff.'
  if (id === 'aed') return done.has('cpr') || vitals.hr === 0 ? '"Shock advised." Clear! Shock delivered.' : ''
  return patient.find[id] || ''
}

export const look = (patient, vitals, done) => patient.looks.find(([when]) => when(vitals, done))[1]
export const danger = (key, value) => ({ hr: value < 50 || value > 130, sys: value < 90 || value > 180, rr: value < 10 || value > 28, spo2: value < 90, temp: value > 104 || value < 95, sugar: value < 70 || value > 300 }[key] || false)

// Points: full if on time, half if late. Harmful choices cost 10 each.
export function grade(patient, run) {
  const items = patient.key.map(([id, by, points, why]) => {
    const at = run.done.get(id)
    const earned = at === undefined ? 0 : at <= by ? points : Math.round(points / 2)
    return { id, label: ALL_ACTIONS.find(([action]) => action === id)[1], at, by, points, earned, why }
  })
  const possible = patient.key.reduce((sum, [, , points]) => sum + points, 0)
  const lost = run.harms.length * 10 + (run.ended === 'crashed' ? 25 : 0)
  const earned = Math.max(0, items.reduce((sum, item) => sum + item.earned, 0) - lost)
  return { items, possible, earned, percent: Math.round((earned / possible) * 100), harms: run.harms }
}
