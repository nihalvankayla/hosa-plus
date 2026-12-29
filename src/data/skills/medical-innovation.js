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
    ['How do you know this problem is real?', 'Give a number with a source, plus one person or story behind it.'],
    ['How do you know no one has made this?', 'Say where you searched, such as patents and stores, and what came closest.'],
    ['How would you keep a patient’s information safe?', 'If it collects data, say where it goes, who sees it, and how it’s protected. If it doesn’t, say so.'],
    ['How long would training take?', 'Name who needs it, how long it takes, and what mistake it prevents.'],
    ['Who might be left out by this design?', 'Think about cost, language, vision, hearing, and internet access. Say what you’d change.'],
    ['What part is hardest to build?', 'Name it honestly, and who you’d ask for help.'],
    ['Would insurance cover it?', 'Say who’d likely pay, and why it saves them money.'],
    ['What did the first version look like?', 'Tell what was wrong with it. Judges like to see improvement.'],
    ['How would you test it on people safely?', 'Mention a small trial, consent, and what you’d measure.'],
    ['What would make a hospital say no?', 'Give the real reason, such as cost or cleaning, and your answer to it.'],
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
