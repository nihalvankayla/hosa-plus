import { int, pick } from './random.js'
import { mix } from './desk.js'

// Universal numbers run 1-16 across the top from the patient's upper right, then 17-32 back along the bottom.
const NAMES = ['central incisor', 'lateral incisor', 'canine', 'first premolar', 'second premolar', 'first molar', 'second molar', 'third molar']
const BABY = ['central incisor', 'lateral incisor', 'canine', 'first molar', 'second molar']
const QUADRANTS = ['maxillary right', 'maxillary left', 'mandibular left', 'mandibular right']

export function tooth(number) {
  const quadrant = Math.floor((number - 1) / 8)
  const place = [9 - number, number - 8, 25 - number, number - 24][quadrant] // 1 is next to the midline
  return { number, quadrant, place, kind: NAMES[place - 1], name: `${QUADRANTS[quadrant]} ${NAMES[place - 1]}`, fdi: `${quadrant + 1}${place}`, back: place > 3 }
}
export const TEETH = Array.from({ length: 32 }, (_, i) => tooth(i + 1))
export function babyTooth(index) {
  const quadrant = Math.floor(index / 5)
  const place = [5 - index, index - 4, 15 - index, index - 14][quadrant]
  return { letter: 'ABCDEFGHIJKLMNOPQRST'[index], quadrant, place, name: `primary ${QUADRANTS[quadrant]} ${BABY[place - 1]}` }
}

const near = (rand, right, make) => {
  const options = new Set([right])
  while (options.size < 4) options.add(make())
  return mix(rand, [...options])
}
const KINDS = ['find', 'find', 'number', 'number', 'name', 'name', 'touch', 'fdi', 'baby', 'surface']
const SURFACES = [
  ['The chewing surface of a molar', 'Occlusal', ['Incisal', 'Mesial', 'Cervical'], 'Occlusal is the chewing surface of back teeth. Front teeth have an incisal edge.'],
  ['The biting edge of a front tooth', 'Incisal', ['Occlusal', 'Buccal', 'Distal'], 'Incisors and canines cut, so the edge is incisal.'],
  ['The side of a lower molar that touches the tongue', 'Lingual', ['Buccal', 'Labial', 'Mesial'], 'Lingual means toward the tongue. On upper teeth it can also be called palatal.'],
  ['The side of a molar that touches the cheek', 'Buccal', ['Lingual', 'Labial', 'Incisal'], 'Buccal means toward the cheek. Facial covers both buccal and labial.'],
  ['The side of a front tooth that touches the lips', 'Labial', ['Buccal', 'Lingual', 'Occlusal'], 'Labial means toward the lips, so it is used for incisors and canines.'],
  ['The side of any tooth that faces the midline', 'Mesial', ['Distal', 'Lingual', 'Facial'], 'Mesial faces the midline. Distal faces away from it.'],
  ['The side of any tooth that faces away from the midline', 'Distal', ['Mesial', 'Buccal', 'Incisal'], 'Think distal, distant from the midline.'],
  ['A filling that covers the chewing surface and both sides that touch other teeth', 'MOD', ['DO', 'MO', 'BL'], 'MOD stands for mesial, occlusal, and distal.'],
]

// Item kinds: find (tap the tooth) or choice, sometimes with one tooth lit up.
export function makeTooth(rand = Math.random, index = int(rand, 0, KINDS.length - 1)) {
  const kind = KINDS[index % KINDS.length]
  const target = pick(rand, TEETH)
  const any = () => pick(rand, TEETH)
  const how = `Tooth ${target.number} is the ${target.name}.`
  if (kind === 'find') return { kind, target, q: index % 2 ? `Tap tooth number ${target.number}` : `Tap the ${target.name}`, why: how }
  if (kind === 'number') return { kind: 'choice', target, lit: true, q: 'What is this tooth’s Universal number?', answer: String(target.number), options: near(rand, String(target.number), () => String(any().number)), why: how }
  if (kind === 'name') return { kind: 'choice', target, lit: true, q: 'Name this tooth', answer: target.name, options: near(rand, target.name, () => any().name), why: how }
  if (kind === 'fdi') return { kind: 'choice', target, lit: true, q: `This is number ${target.number} in the Universal system. What is it in the FDI system?`, answer: target.fdi, options: near(rand, target.fdi, () => any().fdi), why: `FDI uses the quadrant first (${target.quadrant + 1}), then the count from the midline (${target.place}).` }
  if (kind === 'baby') {
    const baby = babyTooth(int(rand, 0, 19))
    return { kind: 'choice', q: `What is primary tooth ${baby.letter}?`, answer: baby.name, options: near(rand, baby.name, () => babyTooth(int(rand, 0, 19)).name), why: 'Baby teeth use letters. A to J runs across the top from the patient’s right, and K to T runs back along the bottom.' }
  }
  if (kind === 'touch') {
    // Neighbors in the same quadrant share a side: the one closer to the midline touches with its distal side.
    const own = target.place === 8 ? TEETH[target.number - 1 + (target.quadrant % 2 ? -1 : 1)] : target
    const other = TEETH.find((item) => item.quadrant === own.quadrant && item.place === own.place + 1)
    const [a, b] = rand() < 0.5 ? [own, other] : [other, own]
    const answer = a.place < b.place ? 'Distal' : 'Mesial'
    return { kind: 'choice', target: a, lit: true, q: `Which surface of tooth ${a.number} touches tooth ${b.number}?`, answer, options: ['Mesial', 'Distal', 'Buccal', 'Lingual'], why: `Tooth ${b.number} is ${a.place < b.place ? 'farther from' : 'closer to'} the midline than tooth ${a.number}, so they meet at the ${answer.toLowerCase()} side of ${a.number}.` }
  }
  const [q, answer, wrong, why] = pick(rand, SURFACES)
  return { kind: 'choice', q, answer, options: mix(rand, [answer, ...wrong]), why }
}
