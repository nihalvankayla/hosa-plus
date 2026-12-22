import { delivery, questions, talk } from './project.js'
export default [
  talk('Pitch your innovation', 5, ['Open with the person who needs this.', 'Explain what it is in one sentence.', 'Demonstrate how it works.', 'Explain why it is needed, with evidence.', 'Explain what it costs and what it could save.', 'Explain what training a user would need.', 'Connect it to health careers.', 'Admit one limitation and your next step.']),
  questions([
    ['What already exists that is similar?', 'Name the closest product and one clear difference.'],
    ['Who would pay for this?', 'Patient, hospital, or insurer, and why it is worth it to them.'],
    ['What happens if it fails while someone is using it?', 'Name the risk and the safety feature or backup.'],
    ['What did testing change?', 'Before, what a tester did, and after.'],
    ['How much would it cost to make?', 'List main materials and a total. Say it is an estimate.'],
    ['What would you need to do before selling it?', 'More testing, a patent search, and FDA review if it is a medical device.'],
  ]),
]
export const rubrics = [
  ['Digital outline', [['Description', 'Anyone could explain it back to you'], ['Future of health care', 'Realistic and backed by evidence'], ['Quality of life', 'Specific benefits for real people'], ['Cost', 'Numbers with sources'], ['Creative impact', 'Judges want to see the exhibit'], ['Originality', 'Truly new, with a search to prove it'], ['Organization and rules', 'Clear order, 13 slides at most']]],
  ['Presentation', [['Explains and teaches', 'Clear to a non-expert'], ['Demonstration', 'Shows it working'], ['Purpose', 'A real need'], ['Cost', 'Reasonable and explained'], ['Training', 'What users must learn'], ['Career connection', 'Which professionals would use it']]],
  ['Exhibit', [['Artistic design', 'Attractive and professional'], ['Creativity', 'Original presentation'], ['Safety and setup', 'Safe, sturdy, and within size limits']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Pitch script', hint: 'Person, idea, demo, evidence, cost, training, careers, next step.', minutes: 5 },
]
