import { fromBank, mix } from './desk.js'
import { sample } from './random.js'

// [typical age in months, milestone]. Rounds only mix ages that are clearly apart, since children vary.
export const MILESTONES = [
  [1.5, 'Smiles back at you'], [4, 'Holds head steady without support'], [6, 'Rolls over both ways'], [9, 'Sits without support'], [12, 'Pulls up to stand and says “mama” or “dada” with meaning'],
  [15, 'Takes first steps alone'], [24, 'Puts two words together'], [36, 'Rides a tricycle'], [48, 'Hops on one foot'], [60, 'Counts to ten and tells a simple story'],
  [72, 'Loses the first baby tooth'], [84, 'Understands that a tall glass and a wide glass can hold the same amount'], [144, 'Starts to think about abstract ideas such as justice'], [216, 'Reaches the age of legal adulthood in most states'],
]
export const REFLEXES = [
  [1, 'Zygote'], [2, 'Embryo'], [3, 'Fetus'], [4, 'Neonate'], [5, 'Infant'], [6, 'Toddler'], [7, 'Preschooler'], [8, 'School-age child'], [9, 'Adolescent'],
]
export function makeOrder(rand = Math.random) {
  if (rand() < 0.2) {
    const items = sample(rand, REFLEXES, 5).sort((a, b) => a[0] - b[0]).map(([, text]) => ({ text }))
    return { kind: 'order', tag: 'Growth line', q: 'Tap these stages from earliest to latest', items, shown: mix(rand, items), why: 'Zygote, embryo (weeks 3 to 8), fetus (week 9 to birth), neonate (first 28 days), infant, toddler, preschooler, school-age child, adolescent.' }
  }
  const chosen = []
  for (const row of mix(rand, MILESTONES)) if (chosen.length < 5 && chosen.every(([age]) => Math.max(age, row[0]) / Math.min(age, row[0]) >= 1.45)) chosen.push(row)
  const items = chosen.sort((a, b) => a[0] - b[0]).map(([age, text]) => ({ text, note: age < 24 ? `about ${Math.max(2, Math.round(age))} months` : `about ${age / 12} years` }))
  return { kind: 'order', tag: 'Growth line', q: 'Tap these milestones from earliest to latest', items, shown: mix(rand, items), why: 'These are typical ages. Healthy children can be a little early or late.' }
}
const E = ['Trust vs. mistrust', 'Autonomy vs. shame and doubt', 'Initiative vs. guilt', 'Industry vs. inferiority', 'Identity vs. role confusion', 'Intimacy vs. isolation', 'Generativity vs. stagnation', 'Integrity vs. despair']
const erikson = (scene, index, why) => [scene, E[index], [1, 2, 4].map((step) => E[(index + step) % 8]), why, 'Which of Erikson’s stages is this?']
export const STAGES = [
  erikson('A baby’s cries are answered every time, and she calms when held.', 0, 'Birth to about 18 months. Steady care teaches a baby that the world is safe.'),
  erikson('A 2-year-old yells “Me do it!” while pulling on his own shoes.', 1, 'About 18 months to 3 years. Toddlers want control over small things.'),
  erikson('A 4-year-old invents a game and tells everyone which part to play.', 2, 'About 3 to 6 years. Preschoolers plan and start things on their own.'),
  erikson('A 9-year-old compares her math grade with everyone else’s.', 3, 'About 6 to 12 years. Children judge themselves by what they can do.'),
  erikson('A 16-year-old changes friend groups, clothes, and career plans in one year.', 4, 'About 12 to 18 years. Teens work out who they are.'),
  erikson('A 27-year-old wonders whether to commit to a long-term partner.', 5, 'Young adulthood. The task is forming close, lasting relationships.'),
  erikson('A 50-year-old starts coaching youth soccer to give back.', 6, 'Middle adulthood. The task is helping the next generation.'),
  erikson('An 82-year-old looks through photos and feels at peace with her life.', 7, 'Late adulthood. The task is looking back without regret.'),
  ['A 7-month-old looks under a blanket for a hidden toy.', 'Sensorimotor', ['Preoperational', 'Concrete operational', 'Formal operational'], 'She has object permanence, the big step of the sensorimotor stage (birth to 2).', 'Which of Piaget’s stages is this?'],
  ['A 4-year-old is sure the moon follows his car.', 'Preoperational', ['Sensorimotor', 'Concrete operational', 'Formal operational'], 'Egocentric thinking is typical from ages 2 to 7.', 'Which of Piaget’s stages is this?'],
  ['An 8-year-old knows a ball of clay weighs the same after you flatten it.', 'Concrete operational', ['Preoperational', 'Sensorimotor', 'Formal operational'], 'That is conservation, which appears around ages 7 to 11.', 'Which of Piaget’s stages is this?'],
  ['A 15-year-old debates what would happen if no country had laws.', 'Formal operational', ['Concrete operational', 'Preoperational', 'Sensorimotor'], 'Thinking about ideas that don’t exist starts around age 12.', 'Which of Piaget’s stages is this?'],
  ['A child doesn’t take a cookie because she’ll get a time-out.', 'Preconventional', ['Conventional', 'Postconventional', 'Formal operational'], 'Right and wrong depend on punishment and reward.', 'Which of Kohlberg’s levels is this?'],
  ['A teen follows the speed limit because it’s the law and good people obey it.', 'Conventional', ['Preconventional', 'Postconventional', 'Preoperational'], 'Right and wrong depend on rules and on what others think.', 'Which of Kohlberg’s levels is this?'],
  ['A nurse breaks an unfair rule because a patient’s dignity matters more.', 'Postconventional', ['Conventional', 'Preconventional', 'Concrete operational'], 'Right and wrong depend on personal principles.', 'Which of Kohlberg’s levels is this?'],
]
const G = ['Denial', 'Anger', 'Bargaining', 'Depression', 'Acceptance']
const grief = (scene, index, why) => [scene, G[index], G.filter((_, i) => i !== index).slice(0, 3), why, 'Which of Kübler-Ross’s stages is this?']
export const CARE = [
  grief('“The lab must have mixed up my results.”', 0, 'Denial protects a person from a shock at first.'),
  grief('“Why me? That doctor should have caught this!”', 1, 'Anger often lands on staff or family. Stay calm and don’t take it personally.'),
  grief('“If I can just see my daughter graduate, I’ll do anything.”', 2, 'Bargaining trades a promise for more time.'),
  grief('A patient stops seeing visitors and cries quietly most of the day.', 3, 'Sadness about the loss is expected. Sit with the person and listen.'),
  grief('“I’ve said what I needed to say. I’m ready.”', 4, 'Acceptance is calm, not always happy. Not everyone goes through every stage, or in order.'),
  ['A newborn throws out both arms when the crib is bumped.', 'Moro reflex', ['Rooting reflex', 'Babinski reflex', 'Palmar grasp'], 'The startle, or Moro, reflex fades by about 4 to 6 months.', 'Name the reflex'],
  ['You stroke a newborn’s cheek, and she turns toward your finger.', 'Rooting reflex', ['Moro reflex', 'Tonic neck reflex', 'Stepping reflex'], 'Rooting helps a baby find the nipple.', 'Name the reflex'],
  ['You stroke the sole of a baby’s foot, and the toes fan out.', 'Babinski reflex', ['Palmar grasp', 'Moro reflex', 'Rooting reflex'], 'It’s normal in babies. In an adult it can mean a brain or spinal cord problem.', 'Name the reflex'],
  ['Two toddlers sit side by side with blocks but don’t play together.', 'Parallel play', ['Solitary play', 'Associative play', 'Cooperative play'], 'Parallel play is typical around age 2.', 'What kind of play is this?'],
  ['Five kindergartners run a pretend store with a cashier and shoppers.', 'Cooperative play', ['Parallel play', 'Onlooker play', 'Solitary play'], 'Cooperative play has roles and a shared goal. It grows from about age 4.', 'What kind of play is this?'],
  ['A mother drinks heavily while pregnant. The baby has a thin upper lip and learning problems.', 'Fetal alcohol syndrome', ['Down syndrome', 'Cerebral palsy', 'Turner syndrome'], 'Alcohol is a teratogen, something that can harm a developing baby.', 'What is most likely?'],
  ['At one minute, a baby has a heart rate of 120, a strong cry, active movement, grimaces and pulls away, and blue hands and feet.', '9', ['7', '8', '10'], 'Everything earns 2 points except skin color, which earns 1 when only the hands and feet are blue.', 'What is the Apgar score?'],
  ['Parents set clear rules, explain them, and listen to their children.', 'Authoritative', ['Authoritarian', 'Permissive', 'Uninvolved'], 'Authoritative parents are warm and firm. Authoritarian parents are strict with little warmth.', 'Which parenting style is this?'],
  ['Parents say “Because I said so” and punish any argument.', 'Authoritarian', ['Authoritative', 'Permissive', 'Uninvolved'], 'High rules and low warmth.', 'Which parenting style is this?'],
  ['A daughter cares for her two kids and her father with dementia.', 'Sandwich generation', ['Empty nest', 'Boomerang generation', 'Blended family'], 'Middle-aged adults caring for both children and parents are at risk of burnout.', 'What is this called?'],
  ['A patient with weeks to live wants comfort, not a cure.', 'Hospice care', ['Acute care', 'Rehabilitation', 'Assisted living'], 'Hospice is for people expected to live six months or less. Palliative care can start at any point in a serious illness.', 'Which care fits best?'],
  ['An older adult gets confused and shouts every evening around sunset.', 'Sundowning', ['Delirium tremens', 'Reminiscence', 'Aphasia'], 'Sundowning is common with dementia. Keep lights on and evenings calm.', 'What is this called?'],
]
export const makeGrowthSet = (rand = Math.random) => mix(rand, [
  ...Array.from({ length: 3 }, () => makeOrder(rand)), ...fromBank(rand, 'Name the stage', '', STAGES, 4), ...fromBank(rand, 'Life moments', '', CARE, 3),
])
