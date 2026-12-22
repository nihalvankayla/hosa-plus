import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your display', 5, ['Say why you chose this career.', 'Explain what the job is like day to day.', 'Explain the education and pay.', 'Share something surprising you learned.', 'Point to the board and explain your design choices.', 'Finish with why someone should consider this career.']),
  questions([
    ['Why did you choose this career?', 'Start with a person or moment, not "it seemed interesting".'],
    ['What is the hardest part of this job?', 'Give a specific example from your interview or research.'],
    ['Where did your salary number come from?', 'Name the source, the year, and whether it is entry level or median.'],
    ['Why did you design the board this way?', 'Point to one choice, such as color or layout, and the reason.'],
    ['What would someone do in high school to prepare?', 'Classes, shadowing, certifications, and HOSA.'],
    ['What part did each of you do?', 'Show that the work was shared.'],
  ]),
]
export const rubrics = [
  ['Digital outline', [['Career overview', 'Clear and accurate'], ['Responsibilities', 'Specific daily work'], ['Education', 'Complete path with license or certification'], ['Salary', 'Entry level, with a source'], ['Benefits and challenges', 'Balanced and honest'], ['Creative impact', 'Makes judges want to see the board'], ['Rules', '16 slides at most, photo and references included']]],
  ['Display', [['Design', 'Neat, readable, and eye-catching'], ['Originality', 'Stands out from other boards'], ['Accuracy', 'Correct and current facts'], ['Size and safety', 'Within limits, nothing unsafe']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'Why this career, what it is like, how to get there, what surprised you, your design.', minutes: 5 },
]
