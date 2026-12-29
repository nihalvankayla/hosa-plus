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
    ['Why did you pick this side?', 'Say what you believed before your research and what moved you.'],
    ['Did anything you read change your mind?', 'An honest “partly” sounds more trustworthy than “no.” Name the source.'],
    ['How do you know your sources are fair?', 'Say who wrote each one, who paid for it, and how recent it is.'],
    ['What would happen if your side won tomorrow?', 'Give one good result and one cost. Say why it’s still worth it.'],
    ['Isn’t this just a free speech issue?', 'Show you understand the point, then explain where limits already exist, or why they shouldn’t.'],
    ['What evidence would change your mind?', 'Naming it shows you argue from facts and not only feelings.'],
    ['Which of your three reasons is weakest?', 'Admit it, then say why it still belongs in the argument.'],
    ['How would you explain this to a 10-year-old?', 'Two short sentences, with no jargon.'],
    ['How does this issue affect patients with less money?', 'Think about cost, access to a doctor, and which drugs get advertised.'],
    ['What did you leave out because of the page limit?', 'Name one good point and why it didn’t make the cut.'],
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
