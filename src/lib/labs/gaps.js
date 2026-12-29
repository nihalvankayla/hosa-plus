import { fromBank, mix } from './desk.js'
import { int, pick, round } from './random.js'

/* Made-up communities, so the numbers never stand for a real group. */
const PLACES = [['Northside', 'Lakeview'], ['River County', 'Hill County'], ['Eastport', 'Westfield'], ['Oak Valley', 'Pine Valley']]
export function makeGap(rand = Math.random, type = pick(rand, ['rate', 'ratio', 'extra'])) {
  const [high, low] = pick(rand, PLACES)
  const births = [int(rand, 2, 9) * 1000, int(rand, 2, 9) * 1000]
  const lowRate = int(rand, 3, 6)
  const highRate = lowRate * pick(rand, [2, 2.5, 3])
  const deaths = [Math.round((births[0] * highRate) / 1000), Math.round((births[1] * lowRate) / 1000)]
  const table = { head: ['', 'Births', 'Deaths before age 1'], rows: [[high, births[0].toLocaleString('en-US'), deaths[0]], [low, births[1].toLocaleString('en-US'), deaths[1]]] }
  const rates = [round((deaths[0] / births[0]) * 1000, 1), round((deaths[1] / births[1]) * 1000, 1)]
  const step = (i, name) => `${name}: ${deaths[i]} ÷ ${births[i].toLocaleString('en-US')} × 1,000 = ${rates[i]}`
  if (type === 'rate') return { kind: 'number', tag: 'Measure the gap', table, q: `What is the infant mortality rate in ${high}, per 1,000 births?`, answer: rates[0], unit: 'per 1,000', within: 0.1, steps: [step(0, high)] }
  if (type === 'ratio') { const answer = round(rates[0] / rates[1], 1); return { kind: 'number', tag: 'Measure the gap', table, q: `How many times higher is the infant mortality rate in ${high} than in ${low}?`, answer, unit: 'times', within: 0.1, steps: [step(0, high), step(1, low), `${rates[0]} ÷ ${rates[1]} = ${answer} times. This is the rate ratio.`] } }
  const answer = Math.round(deaths[0] - (births[0] * rates[1]) / 1000)
  return { kind: 'number', tag: 'Measure the gap', table, q: `If ${high} had the same rate as ${low}, how many babies would have lived?`, answer, unit: 'babies', within: 1, steps: [step(1, low), `${high} would expect ${births[0].toLocaleString('en-US')} × ${rates[1]} ÷ 1,000 = ${Math.round((births[0] * rates[1]) / 1000)} deaths`, `${deaths[0]} − ${Math.round((births[0] * rates[1]) / 1000)} = ${answer}`] }
}

const DOMAINS = ['Economic stability', 'Education access and quality', 'Health care access and quality', 'Neighborhood and built environment', 'Social and community context']
const domain = (scene, index, why) => [scene, DOMAINS[index], DOMAINS.filter((_, i) => i !== index).slice(0, 3), why]
export const ROOTS = [
  domain('A father splits his blood pressure pills in half to make them last until payday.', 0, 'Income and steady work decide who can afford medicine, food, and housing.'),
  domain('A family moves three times in one year because the rent keeps rising.', 0, 'Housing costs are part of economic stability.'),
  domain('A patient never finished school and can’t read the label on his medicine.', 1, 'Literacy and schooling shape health for life.'),
  domain('Preschool isn’t offered in a town, and children start kindergarten far behind.', 1, 'Early childhood education is linked to better health decades later.'),
  domain('The nearest maternity ward is 90 miles away.', 2, 'Distance is a barrier to care, just like cost and insurance.'),
  domain('A patient has no regular doctor and uses the emergency room for asthma refills.', 2, 'Primary care prevents emergencies.'),
  domain('The only food for sale within two miles is at a gas station.', 3, 'This is a food desert. Safe streets, clean air, and water belong here too.'),
  domain('An apartment has mold, and three children there have asthma.', 3, 'Housing quality is part of the built environment.'),
  domain('An older man who moved here alone hasn’t talked to anyone in weeks.', 4, 'Support, belonging, and discrimination are part of the social context.'),
  domain('A teen skips checkups because clinic staff have mocked her accent.', 4, 'Discrimination harms health directly and keeps people away from care.'),
]
export const TERMS = [
  ['Every student gets the same size desk.', 'Equality', ['Equity', 'Justice', 'Inclusion'], 'Equality gives everyone the same thing. Equity gives people what they need for a fair chance.'],
  ['A clinic adds evening hours and rides for patients who can’t miss work.', 'Equity', ['Equality', 'Assimilation', 'Ethnocentrism'], 'Equity removes the barrier that’s in someone’s way.'],
  ['A nurse believes her own culture’s way of grieving is the only right one.', 'Ethnocentrism', ['Cultural humility', 'Acculturation', 'Diversity'], 'Ethnocentrism judges others by your own culture’s standards.'],
  ['A doctor treats two groups differently for pain without knowing he does it.', 'Implicit bias', ['Explicit bias', 'Cultural humility', 'Xenophobia'], 'Implicit bias works outside awareness. Checklists and data help catch it.'],
  ['“All teenagers are careless about their health.”', 'Stereotype', ['Discrimination', 'Acculturation', 'Equity'], 'A stereotype is a belief about a whole group. Discrimination is acting on it.'],
  ['A landlord refuses to rent to a family because of their religion.', 'Discrimination', ['Stereotype', 'Implicit bias', 'Ethnocentrism'], 'Discrimination is unfair treatment, not just a belief.'],
  ['A nurse says, “Tell me what matters to you,” and keeps learning from every patient.', 'Cultural humility', ['Cultural blindness', 'Ethnocentrism', 'Assimilation'], 'Humility is lifelong learning. It doesn’t claim to know a culture from a list.'],
  ['A family keeps its language at home and also picks up local customs.', 'Acculturation', ['Ethnocentrism', 'Segregation', 'Discrimination'], 'Acculturation is adapting to a second culture. Assimilation means giving up the first one.'],
  ['The number of people living with HIV in a country right now', 'Prevalence', ['Incidence', 'Mortality', 'Life expectancy'], 'Prevalence counts all cases. Incidence counts only new ones.'],
  ['The number of new measles cases this month', 'Incidence', ['Prevalence', 'Mortality', 'Morbidity ratio'], 'Incidence is about new cases, so it shows how fast something is spreading.'],
  ['Years lost to early death plus years lived with disability', 'DALYs', ['Life expectancy', 'Incidence', 'GDP'], 'One disability-adjusted life year is one lost year of healthy life. It is how WHO compares the burden of diseases.'],
  ['The cause of most deaths worldwide', 'Noncommunicable diseases', ['Injuries', 'Malaria', 'Tuberculosis'], 'Heart disease, cancer, lung disease, and diabetes cause about three in four deaths.'],
  ['A group of nations sets 17 goals for 2030, including good health for all.', 'Sustainable Development Goals', ['Healthy People 2030', 'The Alma-Ata Declaration', 'CLAS Standards'], 'The United Nations set them in 2015. Healthy People 2030 is the U.S. plan.'],
]
export const CARE = [
  ['A patient speaks little English. Her 10-year-old offers to translate the diagnosis.', 'Call a qualified medical interpreter', ['Let the child translate', 'Speak louder and slower', 'Hand her an English pamphlet'], 'Children may miss terms or be frightened. Federal rules require language help at no cost.'],
  ['You’re using an interpreter with a patient.', 'Look at and speak to the patient', ['Look only at the interpreter', 'Say “Tell her that...”', 'Use long sentences'], 'Speak to the person you’re treating, in short parts.'],
  ['You want to be sure a patient understands how to use an inhaler.', 'Ask him to show you how he’ll do it at home', ['Ask “Do you understand?”', 'Give him a longer handout', 'Repeat it faster'], 'This is teach-back. People often say yes even when they’re unsure.'],
  ['A patient tells you he also uses herbal tea from his grandmother.', 'Ask what’s in it and check for interactions', ['Tell him to stop at once', 'Ignore it', 'Laugh it off'], 'Respect keeps people honest about what they take, which keeps them safe.'],
  ['A Muslim patient with diabetes plans to fast during Ramadan.', 'Plan safe medicine and meal times together', ['Forbid fasting', 'Say nothing', 'Discharge the patient'], 'Working with the patient’s values makes the plan safer and more likely to be followed.'],
  ['A patient won’t look you in the eye.', 'Don’t assume. In some cultures it shows respect', ['Assume she’s lying', 'Demand eye contact', 'Chart that she’s rude'], 'Meaning differs between people and cultures. Ask when you’re not sure.'],
  ['A clinic’s missed visits are mostly patients without cars.', 'Offer rides, telehealth, and a bus-line location', ['Charge a missed-visit fee', 'Drop those patients', 'Print more reminder cards'], 'Fix the barrier, not the patient.'],
  ['A health fair in English brings few people from a Spanish-speaking neighborhood.', 'Plan the next one with community leaders', ['Cancel the program', 'Run the same fair again', 'Assume people don’t care'], 'Programs built with a community reach more people. Community health workers help build trust.'],
  ['A transgender patient’s chart shows a different name from the one he uses.', 'Ask what name he uses and use it', ['Use only the chart name', 'Ask in front of the waiting room', 'Avoid using any name'], 'Using the right name builds trust. Note it in the chart so others do too.'],
  ['A handout for patients is written at a college level.', 'Rewrite it at about a sixth-grade level', ['Add more medical terms', 'Shrink the print', 'Leave it for doctors to explain'], 'Plain language helps everyone. Low health literacy is linked to more hospital stays.'],
]
export const makeGapSet = (rand = Math.random) => mix(rand, [
  makeGap(rand, 'rate'), makeGap(rand, 'ratio'), makeGap(rand, 'extra'),
  ...fromBank(rand, 'Find the root', 'Which social determinant of health is this?', ROOTS, 2), ...fromBank(rand, 'Name it', 'What is the best term?', TERMS, 3), ...fromBank(rand, 'Best response', 'What should you do?', CARE, 2),
])
