import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('research', 'Research both sides', 8, ['This year\'s topic: Should Pharmaceutical Companies Advertise?', 'Find four sources for and four against.', 'Include at least two studies and one government source.', 'Write notes in your own words with the source beside each.', 'Choose the side you can defend best.', 'Write the strongest argument against you.']),
  stage('paper', 'Write the paper', 5, ['Hook the reader.', 'Thesis with your stance.', 'Forecast your main points.', 'Two or three points, each with evidence.', 'Answer the counterargument.', 'Conclusion that returns to the hook.', 'Body is exactly 2 pages: Arial 12, double-spaced, 1-inch margins.', 'Running header and page numbers.', 'Title page with your stance in the title.', 'Reference page.', 'Run a plagiarism check and proofread aloud.', upload('the paper')]),
  stage('speech', 'Turn it into a speech', 2, ['Shorten sentences so they sound spoken.', 'Keep the same main ideas as the paper.', 'Turn statistics into pictures: "1 in 5" not "20.3%".', 'Make five notecards of key words.', 'Practice until you rarely look down.']),
  FINAL(['Leave the paper outside. Only notecards are allowed.']),
  talk('Give your persuasive speech', 5, ['Hook the audience.', 'State your position clearly.', 'Preview your points.', 'Support each point with evidence and its source.', 'Answer the other side fairly.', 'Appeal to both logic and emotion.', 'End with a strong call to action.'], { team: false }),
  questions([
    ['What is the best argument against you?', 'State it fairly, then answer it with evidence.'],
    ['Which source is your strongest, and why?', 'Who wrote it, how it was done, and when.'],
    ['Which other countries allow these ads?', 'New Zealand also broadly allows them. Most countries do not.'],
    ['Would a middle ground work?', 'For example, stricter rules on risks or a delay for new drugs. Say if you would accept it.'],
    ['Who is affected most by this issue?', 'Pick one group and give a specific example.'],
    ['What should lawmakers do next?', 'One clear action.'],
  ]),
]
export const rubrics = [
  ['Paper', [['Title page', 'All details, with stance'], ['Attention, thesis, and forecast', 'Creative and clear'], ['Coverage and quality', 'Accurate, well-chosen evidence'], ['Originality', 'Your own thinking'], ['Conclusion', 'Strong finish'], ['Grammar and format', 'Clean, 2-page body'], ['References', 'Credible and tidy']]],
  ['Speech', [['Introduction', 'Grabs attention and states the position'], ['Coverage', 'Complete and organized'], ['Conclusion', 'Memorable'], ['Persuasiveness', 'Judges could change their minds']]],
  delivery(false),
]
export const drafts = [
  { id: 'thesis', label: 'Thesis', hint: 'Pharmaceutical companies should / should not advertise because ___, ___, and ___.', words: 45 },
  { id: 'paper', label: 'Paper body (2 pages)', hint: 'About 500 to 550 words fills two double-spaced pages.', words: 550 },
  { id: 'script', label: 'Speech', hint: 'Same ideas, spoken style.', minutes: 5 },
]
