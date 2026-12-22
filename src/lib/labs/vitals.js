import { int, pick } from './random.js'

// Blood pressure practice: made-up patients whose sounds start at systolic and stop at diastolic.
export function makePressure(rand = Math.random) {
  const systolic = int(rand, 48, 88) * 2
  const gap = int(rand, 14, 32) * 2
  return { systolic, diastolic: Math.max(44, systolic - gap), pulse: int(rand, 58, 104) }
}
export const canHear = ({ systolic, diastolic }, cuff) => cuff <= systolic && cuff >= diastolic
// Judges accept a reading within a few points of their own.
export const checkPressure = (patient, systolic, diastolic, allowed = 4) => ({ systolic: Math.abs(patient.systolic - systolic) <= allowed, diastolic: Math.abs(patient.diastolic - diastolic) <= allowed })

export function makePulse(rand = Math.random) {
  const kind = pick(rand, ['pulse', 'breathing'])
  const rate = kind === 'pulse' ? int(rand, 52, 116) : int(rand, 10, 28)
  return { kind, rate, seconds: 30, count: Math.round(rate / 2) }
}

export const readingName = (systolic, diastolic) => {
  if (systolic >= 180 || diastolic >= 120) return 'Dangerously high. Report it now.'
  if (systolic >= 140 || diastolic >= 90) return 'High, stage 2'
  if (systolic >= 130 || diastolic >= 80) return 'High, stage 1'
  if (systolic >= 120) return 'Elevated'
  if (systolic < 90 || diastolic < 60) return 'Low'
  return 'Normal'
}
