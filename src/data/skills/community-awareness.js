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
    ['What did your research change about your plan?', 'Name one fact, its source, and the decision it led to. “We learned most injuries happen at home, so we moved from the mall to the library.”'],
    ['How did you choose your target audience?', 'Say who is hurt most by the problem and where you could reach them. Avoid “everyone.”'],
    ['How did you count the people you reached?', 'Explain the method for each number: tally sheets, attendance, or app insights. Say which numbers are estimates.'],
    ['Which activity would you cut if you started over?', 'Pick one honestly, say why it did less, and say where that time would go instead.'],
    ['How did you split the work?', 'Give each person a real job in one line. Let teammates answer for themselves.'],
    ['What did someone say to you that you still remember?', 'One short, true quote beats three statistics. Tell it as a scene.'],
    ['How is your campaign different from what already existed?', 'Name what was already out there, then the gap you filled.'],
    ['How much did it cost, and how did you pay for it?', 'Give the total and where it came from: donations, school funds, or free materials.'],
    ['What would another chapter need to copy this?', 'List three things: a partner, a budget, and a timeline.'],
    ['What is one goal you didn’t meet?', 'Say the number you aimed for, the number you got, and what you learned.'],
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
