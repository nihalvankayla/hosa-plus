import { fromBank, mix } from './desk.js'
import { int, pick, round, sample } from './random.js'

/* Dirty data: a made-up patient list with planted mistakes. Rows are [id, birth date, visit, weight, temp, blood type]. */
const HEAD = ['Patient ID', 'Birth date', 'Visit date', 'Weight (kg)', 'Temp (°C)', 'Blood type']
const two = (n) => String(n).padStart(2, '0')
const MISTAKES = [
  [1, 'A birth date in the future', (rand) => `${two(int(rand, 1, 12))}/${two(int(rand, 1, 28))}/2047`],
  [1, 'A month that doesn’t exist', (rand) => `${int(rand, 13, 19)}/${two(int(rand, 1, 28))}/1988`],
  [2, 'A visit before the patient was born', () => '03/14/1902'],
  [3, 'A weight no person has, probably a missing decimal point', (rand) => String(int(rand, 6100, 8900))],
  [3, 'A missing value', () => ''],
  [4, 'A Fahrenheit reading in a Celsius column', (rand) => (980 + int(rand, 2, 14)).toString().replace(/(\d)$/, '.$1')],
  [5, 'A blood type that doesn’t exist', (rand) => pick(rand, ['C+', 'E−', 'AO+'])],
  [5, 'A missing value', () => ''],
]
export function makeDirtyData(rand = Math.random) {
  const start = int(rand, 3000, 8800)
  const rows = Array.from({ length: 6 }, (_, i) => [String(start + i * int(rand, 2, 9) + i * 7), `${two(int(rand, 1, 12))}/${two(int(rand, 1, 28))}/${int(rand, 1941, 2009)}`, `${two(int(rand, 1, 12))}/${two(int(rand, 1, 28))}/2026`, String(int(rand, 48, 104)), (36.4 + int(rand, 0, 16) / 10).toFixed(1), pick(rand, ['A+', 'O+', 'B−', 'AB+', 'O−', 'A−'])])
  const count = int(rand, 2, 3)
  const places = sample(rand, [0, 1, 2, 3, 4, 5], count)
  const bad = []
  const why = []
  sample(rand, MISTAKES, count).forEach(([col, note, make], i) => {
    if (bad.some(([, own]) => own === col)) return
    rows[places[i]][col] = make(rand)
    bad.push([places[i], col])
    why.push(`${HEAD[col]}, row ${places[i] + 1}: ${note[0].toLowerCase()}${note.slice(1)}`)
  })
  return { kind: 'spot', tag: 'Clean the data', q: `Tap the ${bad.length === 1 ? 'one entry' : `${bad.length} entries`} that must be wrong`, head: HEAD, rows, bad, why: `${why.join('. ')}. Bad entries like these throw off every report built on top of them.` }
}

/* A screening test compared with the true diagnosis. */
const ASKS = [
  ['sensitivity', 'Sensitivity', (t) => [t.tp, t.tp + t.fn], 'true positives ÷ everyone who has the disease'],
  ['specificity', 'Specificity', (t) => [t.tn, t.tn + t.fp], 'true negatives ÷ everyone who doesn’t have it'],
  ['positive predictive value', 'PPV', (t) => [t.tp, t.tp + t.fp], 'true positives ÷ everyone who tested positive'],
  ['negative predictive value', 'NPV', (t) => [t.tn, t.tn + t.fn], 'true negatives ÷ everyone who tested negative'],
]
export function makeScreening(rand = Math.random) {
  const sick = int(rand, 4, 20) * 10
  const well = int(rand, 20, 80) * 10
  const tp = Math.round(sick * pick(rand, [0.7, 0.8, 0.9]))
  const tn = Math.round(well * pick(rand, [0.8, 0.9]))
  const t = { tp, fn: sick - tp, tn, fp: well - tn }
  const [name, short, parts, meaning] = pick(rand, ASKS)
  const [top, bottom] = parts(t)
  const answer = round((top / bottom) * 100)
  return { kind: 'number', tag: 'Test the test', q: `What is the ${name}?`, answer, unit: '%', within: 1, table: { head: ['', 'Has disease', 'No disease'], rows: [['Tested positive', t.tp, t.fp], ['Tested negative', t.fn, t.tn]] }, steps: [`${short} = ${meaning}`, `${top} ÷ ${bottom} × 100 = ${answer}%`] }
}
export function makeCenter(rand = Math.random) {
  const list = Array.from({ length: 6 }, () => int(rand, 2, 9))
  const outlier = int(rand, 30, 60)
  const values = [...list, outlier].sort((a, b) => a - b)
  const median = values[3]
  return { kind: 'number', tag: 'Read the numbers', q: `Seven patients stayed ${mix(rand, values).join(', ')} days. What is the median stay?`, answer: median, unit: 'days', steps: [`In order: ${values.join(', ')}`, `The middle value is ${median}.`, `The mean is ${round(values.reduce((a, b) => a + b, 0) / 7, 1)}, because one ${outlier}-day stay pulls it up. That’s why the median is better here.`] }
}

const CODES = ['ICD-10-CM', 'CPT', 'LOINC', 'SNOMED CT', 'RxNorm', 'DICOM', 'HL7 FHIR', 'ICD-10-PCS', 'NDC']
const code = (scene, name, why) => [scene, name, [2, 3, 6].map((step) => CODES[(CODES.indexOf(name) + step) % CODES.length]), why]
export const STANDARDS = [
  code('A clinic codes a diagnosis of type 2 diabetes for a claim.', 'ICD-10-CM', 'ICD-10-CM codes diagnoses in the United States.'),
  code('An office bills for a 20-minute visit and a flu shot.', 'CPT', 'CPT codes cover services and procedures, mostly outpatient. The AMA maintains them.'),
  code('A hospital codes an inpatient hip replacement.', 'ICD-10-PCS', 'PCS is only for inpatient hospital procedures.'),
  code('Two labs need the same name for a blood glucose test.', 'LOINC', 'LOINC gives lab tests and measurements one shared code.'),
  code('An EHR stores “heart attack” and “myocardial infarction” as the same idea.', 'SNOMED CT', 'SNOMED CT is a large dictionary of clinical terms.'),
  code('Two pharmacies use different names for the same drug, and the system has to match them.', 'RxNorm', 'RxNorm gives each drug one standard name.'),
  code('An MRI made on one machine opens on another hospital’s viewer.', 'DICOM', 'DICOM is the standard for medical images.'),
  code('An app on a phone asks an EHR for a patient’s allergy list.', 'HL7 FHIR', 'FHIR lets apps trade health data in small, web-friendly pieces.'),
  code('A box of tablets has an 11-digit number for the maker, drug, and package size.', 'NDC', 'The National Drug Code identifies a packaged drug.'),
]
export const SYSTEMS = [
  ['A doctor types a drug order straight into the computer.', 'CPOE', ['PACS', 'HIE', 'PHR'], 'Computerized provider order entry removes handwriting mistakes.', 'What is this called?'],
  ['A pop-up warns that a new drug interacts with one the patient already takes.', 'Clinical decision support', ['Data mining', 'PACS', 'A firewall'], 'It gives the right information at the moment of a decision. Too many alerts cause alert fatigue.', 'What is this called?'],
  ['An emergency room pulls a visitor’s records from a hospital in another city.', 'Health information exchange', ['Personal health record', 'Data warehouse', 'Audit trail'], 'An HIE lets separate organizations share records.', 'What makes this possible?'],
  ['A radiologist opens yesterday’s CT scan from home.', 'PACS', ['CPOE', 'LIS', 'eMAR'], 'A picture archiving and communication system stores and shares images.', 'Which system is this?'],
  ['Two charts exist for one patient, under “Jon Lee” and “John Lee.”', 'Master patient index', ['Data dictionary', 'Firewall', 'PACS'], 'The index links every record for a person and helps catch duplicates.', 'What helps fix this?'],
  ['A report shows who opened a celebrity’s chart and when.', 'Audit trail', ['Encryption', 'Metadata dictionary', 'Backup'], 'Audit trails catch people who look without a reason.', 'What is this called?'],
  ['A billing clerk can see charges but not therapy notes.', 'Role-based access', ['Two-factor login', 'Encryption', 'A data warehouse'], 'People see only what their job needs.', 'What is this called?'],
  ['An employee clicks a link in a fake email, and every file is locked until the hospital pays.', 'Ransomware', ['Spyware', 'A data warehouse', 'Middleware'], 'It usually starts with phishing. Tested backups are the best recovery.', 'What hit the hospital?'],
  ['A stolen laptop’s data can’t be read by the thief.', 'Encryption', ['Metadata', 'An audit trail', 'Interoperability'], 'Encryption scrambles data without the key.', 'What protected it?'],
  ['A team writes down what each data field means and which values are allowed.', 'Data dictionary', ['Data warehouse', 'Data lake', 'Audit trail'], 'Shared definitions keep data consistent.', 'What are they making?'],
  ['A model estimates which patients will be back in the hospital within 30 days.', 'Predictive analytics', ['Descriptive analytics', 'Diagnostic analytics', 'Data entry'], 'Descriptive says what happened, diagnostic says why, predictive says what’s next, and prescriptive says what to do.', 'What kind of analytics is this?'],
  ['A dashboard shows last month’s emergency wait times.', 'Descriptive analytics', ['Predictive analytics', 'Prescriptive analytics', 'Machine learning'], 'It reports what already happened.', 'What kind of analytics is this?'],
  ['You need to show how flu cases changed each week from October to March.', 'Line chart', ['Pie chart', 'Scatter plot', 'Histogram'], 'Lines show change over time.', 'Which chart fits best?'],
  ['You want to see whether sleep hours go with test scores.', 'Scatter plot', ['Pie chart', 'Line chart', 'Stacked bar chart'], 'A scatter plot shows how two measurements move together. It can’t prove one causes the other.', 'Which chart fits best?'],
  ['Researchers follow 5,000 healthy people for 20 years to see who gets heart disease.', 'Cohort study', ['Case-control study', 'Randomized controlled trial', 'Case report'], 'A cohort study starts with people and waits for outcomes.', 'What kind of study is this?'],
  ['Researchers compare 200 people with lung cancer to 200 without it and look back at smoking.', 'Case-control study', ['Cohort study', 'Randomized controlled trial', 'Cross-sectional study'], 'It starts with the outcome and looks back.', 'What kind of study is this?'],
  ['A computer assigns half the patients to a new drug and half to a placebo.', 'Randomized controlled trial', ['Cohort study', 'Case-control study', 'Survey'], 'Random assignment is the best way to show cause.', 'What kind of study is this?'],
]
export const makeRecordSet = (rand = Math.random) => mix(rand, [
  makeDirtyData(rand), makeDirtyData(rand), makeScreening(rand), makeScreening(rand), makeCenter(rand),
  ...fromBank(rand, 'Pick the standard', 'Which code set or standard is this?', STANDARDS, 2), ...fromBank(rand, 'Systems and studies', '', SYSTEMS, 3),
])
