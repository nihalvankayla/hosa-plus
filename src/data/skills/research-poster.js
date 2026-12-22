import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your research', 5, ['Open with why the question matters here.', 'State the question and hypothesis.', 'Explain the method in plain words.', 'Point to the key chart and explain it.', 'Give the answer to your question.', 'Admit limitations.', 'Say what your community should do next.']),
  questions([
    ['Why did you choose this method?', 'Match it to your question and time, and name one other option.'],
    ['Who was in your sample, and who was left out?', 'Give the number and how they were chosen, then the limit.'],
    ['Can you say one thing caused the other?', 'Usually not from a survey. Say they are associated.'],
    ['Which result surprised you?', 'Give the number and a possible reason.'],
    ['How did you protect participants?', 'Consent, no names, and safe storage.'],
    ['If you had six more months, what would you do?', 'A larger or more random sample, or a follow-up question.'],
  ]),
]
export const rubrics = [
  ['Poster', [['Title and abstract', 'Clear and complete'], ['Methods', 'Who, how, and possible bias'], ['Results', 'Accurate, with useful charts'], ['Conclusion', 'Answers the question and says why it matters'], ['References', 'Credible and tidy'], ['Design', 'Readable from 3 feet, balanced'], ['Original research', 'Your team collected the data']]],
  ['Presentation', [['Opening', 'Draws judges in'], ['Findings', 'Explained clearly and correctly'], ['Connection to community', 'Relevant and specific'], ['Poster size', '48 by 36 inches, landscape']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'Why, question, method, finding, limits, next steps.', minutes: 5 },
]
