import { delivery, FINAL, stage, talk, upload } from './project.js'
export default [
  stage('problem', 'Find a real problem', 9, ['Interview three people who live or work with a health problem.', 'Write one problem statement: who, what goes wrong, and why it matters.', 'List 20 ideas without judging them.', 'Pick one that is useful, possible, and different.', 'Search uspto.gov, Google Patents, and stores for anything similar. Save what you find.', 'Write one sentence on how yours is different.']),
  stage('prototype', 'Build and test a prototype', 5, ['Sketch three versions.', 'Build a rough model from cheap materials.', 'Let five people try it and watch what confuses them.', 'Improve it and test again.', 'List materials and the cost to make one.', 'Photograph each version.', 'Check safety: no sharps (even capped), flames, body fluids, or living things.', 'If it needs power, use batteries. No outlets are provided.']),
  stage('outline', 'Make the digital outline (13 slides)', 2, ['Title slide.', 'What it is and how it is used (4 slides at most).', 'Impact on the future of health care (2).', 'How it improves quality of life (2).', 'How it could lower costs (2).', 'Creative and artistic impact of your exhibit (2).', 'References.', upload('the outline')]),
  stage('exhibit', 'Build the exhibit', 2, ['A visitor should understand it with no one there.', 'Keep it within 48 inches wide and 24 inches deep. There is no height limit.', 'Label how it works in three steps.', 'Practice setting it up quickly.']),
  FINAL(['Bring a repair kit and a backup part.', 'Everyone attends the display time.']),
  talk('Pitch your innovation', 5, ['Open with the person who needs this.', 'Explain what it is in one sentence.', 'Demonstrate how it works.', 'Explain why it is needed, with evidence.', 'Explain what it costs and what it could save.', 'Explain what training a user would need.', 'Connect it to health careers.', 'Admit one limitation and your next step.']),
]
export const rubrics = [
  ['Digital outline', [['Description', 'Anyone could explain it back to you'], ['Future of health care', 'Realistic and backed by evidence'], ['Quality of life', 'Specific benefits for real people'], ['Cost', 'Numbers with sources'], ['Creative impact', 'Judges want to see the exhibit'], ['Originality', 'Truly new, with a search to prove it'], ['Organization and rules', 'Clear order, 13 slides at most']]],
  ['Presentation', [['Explains and teaches', 'Clear to a non-expert'], ['Demonstration', 'Shows it working'], ['Purpose', 'A real need'], ['Cost', 'Reasonable and explained'], ['Training', 'What users must learn'], ['Career connection', 'Which professionals would use it']]],
  ['Exhibit', [['Artistic design', 'Attractive and professional'], ['Creativity', 'Original presentation'], ['Safety and setup', 'Safe, sturdy, and within size limits']]],
  delivery(),
]
export const drafts = [
  { id: 'problem', label: 'Problem and solution', hint: '___ (who) struggles with ___ because ___. Our ___ helps by ___.', words: 80 },
  { id: 'search', label: 'Originality search', hint: 'What you searched, where, when, and how yours is different.', words: 200 },
  { id: 'script', label: 'Pitch script', hint: 'Person, idea, demo, evidence, cost, training, careers, next step.', minutes: 5 },
]
