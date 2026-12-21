import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('question', 'Ask a research question', 9, ['Pick a health issue in your own community.', 'Read five sources about it.', 'Write one question you can answer with data.', 'Write a hypothesis.', 'Choose a method: survey, interviews, observation, or records you may use.', 'Decide who you will study and how many people.', 'Ask your advisor to review your plan for safety and privacy.']),
  stage('data', 'Collect data', 6, ['Write neutral questions. Test them on three people.', 'Write a consent statement. Get parent permission if your school requires it.', 'Do not collect names or private health details you do not need.', 'Collect data. Aim for at least 30 responses.', 'Store it safely.', 'Write down any problems. They become your limitations.']),
  stage('analyze', 'Analyze and write', 4, ['Put the data in a spreadsheet.', 'Calculate counts, percentages, and averages.', 'Make 2 to 5 clear charts or images.', 'Abstract: 250 words at most (suggested).', 'Methods: 200 words at most (suggested).', 'Results: 200 words at most (suggested).', 'Conclusion: 200 words at most (suggested).', 'References and acknowledgements.']),
  stage('poster', 'Design and print the poster', 2, ['Set the file to 48 by 36 inches, landscape, BEFORE designing.', 'Title at least 65 point, headings 48, and text 24 or larger.', 'Leave white space. Cut words.', 'Include names, division, chapter number, school, and state.', 'Print one page small to proofread.', upload('the poster'), 'Order the full-size print early.']),
  FINAL(['Carry the poster in a tube.', 'Everyone attends the display time.']),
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
  { id: 'question', label: 'Question and hypothesis', hint: 'How does ___ relate to ___ among ___? We predict ___ because ___.', words: 60 },
  { id: 'abstract', label: 'Abstract', hint: 'Purpose, methods, results, and conclusion.', words: 250 },
  { id: 'methods', label: 'Methods', hint: 'Who, how many, how data was collected and analyzed, and possible bias.', words: 200 },
  { id: 'results', label: 'Results', hint: 'Main numbers and what each chart shows.', words: 200 },
  { id: 'conclusion', label: 'Conclusion', hint: 'The answer, why it matters here, and next steps.', words: 200 },
  { id: 'script', label: 'Presentation script', hint: 'Why, question, method, finding, limits, next steps.', minutes: 5 },
]
