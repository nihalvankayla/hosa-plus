import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('career', 'Choose and research a career', 8, ['Pick one true HEALTH career. Firefighter and flight attendant do not count.', 'Job duties and work settings.', 'Education, license, and certification.', 'Entry-level salary from a reliable source.', 'Benefits and challenges.', 'Job outlook.', 'Interview or email someone in the career.', 'Keep a list of sources as you go.']),
  stage('board', 'Design and build the board', 4, ['Sketch the layout on paper first.', 'Use a 36 by 48 inch tri-fold board.', 'Make a headline you can read from across the room.', 'Use short phrases, not paragraphs.', 'Create your own art or use images legally.', 'Add safe table items: no sharps, liquids, batteries, or living things.', 'Measure everything: 48 wide, 24 deep, 36 high at most.', 'Write your team details on the back.', 'Practice setting it up in under 15 minutes.']),
  stage('outline', 'Make the digital outline (16 slides)', 2, ['Title slide.', 'Career overview (2 slides at most).', 'Job responsibilities (2).', 'Education (2).', 'Entry-level salary (2).', 'Benefits and challenges (2).', 'Other information (2).', 'Creative and artistic impact (2).', 'One clear photo of the finished board (1).', 'References.', upload('the outline')]),
  FINAL(['Pack tape, scissors, and spare pieces for repairs.', 'Both of you attend the display time. Missing it costs 15 points at ILC.']),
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
  { id: 'facts', label: 'Career facts and sources', hint: 'Duties, education, entry-level pay, outlook, and where each fact came from.', words: 300 },
  { id: 'script', label: 'Presentation script', hint: 'Why this career, what it is like, how to get there, what surprised you, your design.', minutes: 5 },
]
