import { delivery, questions, talk } from './project.js'
export default [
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
  { id: 'script', label: 'Speech', hint: 'Same ideas, spoken style.', minutes: 5 },
]
