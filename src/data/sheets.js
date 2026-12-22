// Judges' score sheets for Judge Mode, from src/data/sheets/<event>.js. Skills without their
// own sheet are built from the practice checklist, with HOSA's official total shared evenly.
import { loadSkills } from './skills.js'

const modules = import.meta.glob(['./sheets/*.js', '!./sheets/parts.js'])

const OFFICIAL_TOTALS = {
  'clinical-nursing': { im: 60, subq: 59, id: 58, ng: 50, cath: 62, irrigation: 53, postop: 40, eyes: 59 },
  phlebotomy: { handwashing: 28, tourniquet: 20, venipuncture: 69, butterfly: 68, fainting: 36, gloves: 16, arterial: 24, urine: 31 },
  'occupational-therapy': { shirt: 30, 'sock-aid': 22, 'floor-up': 24, 'floor-down': 26, 'heart-rate': 24, stretch: 29, mechanics: 30, posture: 28 },
  'surgical-technologist': { scrub: 46, 'open-glove': 27, 'gown-glove': 36, passing: 26, sutures: 14 },
  'veterinary-science': { prep: 40, dog: 25, pack: 25, cat: 24 },
  'pharmacy-science': { dea: 29, vial: 43, suspension: 34, screening: 38, filling: 47, garbing: 81 },
}

export const LEVELS = [['Excellent', 1], ['Good', 0.8], ['Average', 0.6], ['Fair', 0.4], ['Missing', 0]]
export const PASSING = 0.7
export const possible = (sheet) => sheet.items.reduce((sum, [, points]) => sum + points, 0)

export function fromChecklist(skill, total) {
  const count = skill.steps.length
  const each = total ? Math.floor(total / count) : 2
  const extra = total ? total - each * count : 0
  return { id: skill.id, name: skill.name, minutes: skill.minutes, kind: 'skill', estimated: true, items: skill.steps.map((step, index) => [step, each + (index < extra ? 1 : 0)]) }
}

export async function loadSheets(eventId) {
  const load = modules[`./sheets/${eventId}.js`]
  const [own, { activities }] = await Promise.all([load ? load().then((module) => module.default) : [], loadSkills(eventId)])
  const have = new Set(own.map((sheet) => sheet.id))
  const official = own.length > 0
  const rest = activities
    .filter((skill) => !skill.keep && skill.minutes && !have.has(skill.id) && !(official && own[0].kind === 'rubric'))
    .map((skill) => fromChecklist(skill, OFFICIAL_TOTALS[eventId]?.[skill.id]))
  return [...own, ...rest]
}
