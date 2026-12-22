import { int, pick, sample } from './random.js'

/* Order of draw: put the tubes in the order you would fill them. */
export const TUBES = [
  { id: 'culture', name: 'Blood cultures', color: '#e8c547', use: 'Finding germs in blood' }, { id: 'blue', name: 'Light blue', color: '#7cc4f0', use: 'PT and aPTT' }, { id: 'red', name: 'Red', color: '#d3352e', use: 'Serum tests' }, { id: 'gold', name: 'Gold (SST)', color: '#d8a52a', use: 'Chemistry panels' }, { id: 'green', name: 'Green', color: '#3f9b57', use: 'Plasma chemistry' }, { id: 'lavender', name: 'Lavender', color: '#a07fd0', use: 'Complete blood count' }, { id: 'gray', name: 'Gray', color: '#8b949c', use: 'Glucose and alcohol' },
]
export const makeDraw = (rand = Math.random) => sample(rand, TUBES, int(rand, 4, 6))
export const drawOrder = (tubes) => TUBES.filter((tube) => tubes.some((item) => item.id === tube.id))

/* START triage: walk, breathe, circulation, mind. */
export function makeCasualty(rand = Math.random) {
  const kind = pick(rand, ['walk', 'dead', 'reopened', 'fast', 'refill', 'mind', 'wait', 'wait'])
  const base = { walks: false, breathing: int(rand, 14, 26), refill: 1.5, follows: true, note: '' }
  const hurt = pick(rand, ['a broken leg', 'a deep cut on the arm', 'burns on both hands', 'a painful hip', 'belly pain'])
  if (kind === 'walk') return { ...base, walks: true, note: `Walks toward you holding ${pick(rand, ['a towel to a cut', 'a sore wrist', 'a crying child'])}.`, tag: 'green', why: 'Anyone who can walk is green.' }
  if (kind === 'dead') return { ...base, breathing: 0, note: 'Not breathing, even after you open the airway.', follows: false, tag: 'black', why: 'No breathing after opening the airway is black.' }
  if (kind === 'reopened') return { ...base, breathing: 12, note: 'Was not breathing. Starts breathing when you open the airway.', follows: false, tag: 'red', why: 'Breathing that returns after opening the airway is red.' }
  if (kind === 'fast') { const rate = int(rand, 32, 44); return { ...base, breathing: rate, note: `Cannot walk. Has ${hurt}.`, tag: 'red', why: `${rate} breaths a minute is over 30, so red.` } }
  if (kind === 'refill') return { ...base, refill: 4, note: `Cannot walk. Has ${hurt} and pale skin.`, tag: 'red', why: 'Capillary refill over 2 seconds is red.' }
  if (kind === 'mind') return { ...base, follows: false, note: `Cannot walk. Has ${hurt}.`, tag: 'red', why: 'Cannot follow simple commands, so red.' }
  return { ...base, note: `Cannot walk. Has ${hurt}.`, tag: 'yellow', why: 'Breathing, circulation, and mind are all fine, but they cannot walk. That is yellow.' }
}
export const TAGS = [['green', 'Green: walking'], ['yellow', 'Yellow: can wait'], ['red', 'Red: now'], ['black', 'Black']]

/* Joint angles: read a joint like a goniometer. */
export const JOINTS = [
  { name: 'Elbow flexion', max: 150 }, { name: 'Knee flexion', max: 140 }, { name: 'Shoulder flexion', max: 180 }, { name: 'Shoulder abduction', max: 180 }, { name: 'Hip flexion', max: 125 }, { name: 'Hip abduction', max: 45 }, { name: 'Ankle plantar flexion', max: 50 }, { name: 'Ankle dorsiflexion', max: 20 }, { name: 'Wrist flexion', max: 80 }, { name: 'Wrist extension', max: 70 },
]
export function makeAngle(rand = Math.random) {
  const joint = pick(rand, JOINTS)
  return { ...joint, degrees: int(rand, 2, Math.floor(joint.max / 5)) * 5 }
}

/* Blood spatter: sine of the impact angle = width / length. */
export function makeSpatter(rand = Math.random) {
  const angle = pick(rand, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70])
  const length = int(rand, 12, 30)
  const width = Math.max(1, Math.round(length * Math.sin((angle * Math.PI) / 180) * 10) / 10)
  return { length, width, answer: Math.round((Math.asin(width / length) * 180) / Math.PI) }
}
