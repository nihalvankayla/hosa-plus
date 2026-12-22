import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your campaign', 5, ['Say why you chose this topic.', 'Share the research behind it.', 'Name your community partners and what they did.', 'State your goal and the activities you ran.', 'Prove the result with numbers.', 'Describe the impact and what you would improve.']),
  questions([
    ['Why did you choose this topic for this community?', 'Give one local number, then one local story.'],
    ['How do you know your campaign worked?', 'Name what you measured before and after, and the change.'],
    ['What did your community partner actually do?', 'Name the person or group, their role, and one decision you made together.'],
    ['What was your biggest problem, and how did you handle it?', 'Problem, action, result. Keep it honest.'],
    ['Who did you NOT reach, and what would you do about it?', 'Naming a gap shows careful thinking. Offer one realistic fix.'],
    ['What happens to this campaign after competition?', 'Say who will continue it and the next date or step.'],
  ]),
]
export const rubrics = [
  ['Portfolio', [['Title page', 'Every required item is there'], ['Clear health focus', 'One specific local, state, or national issue'], ['Activities', 'Original, high quality, shown on a timeline'], ['Partnerships', 'Real work with community groups'], ['Evidence of impact', 'Realistic numbers with a source'], ['Publicity', 'Several kinds of promotion, with explanations'], ['Original items', 'Materials your team created'], ['Spelling, format, and references', 'Clean, correct, and within 12 pages']]],
  ['Presentation', [['Purpose', 'Why this campaign, clearly explained'], ['Research', 'Solid evidence shaped the campaign'], ['Activities', 'Described clearly and with energy'], ['Goals', 'Specific, with proof they were met'], ['Impact', 'What changed, and what to improve'], ['Community cooperation', 'Partners had a real role']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'Purpose, research, partners, activities, results, next steps.', minutes: 5 },
]
