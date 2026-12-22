import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your partnership', 5, ['Explain what the MRC is in one sentence.', 'Describe how your team and the unit worked together.', 'Describe each activity briefly.', 'Give the impact on the community, with numbers.', 'Explain the impact on your chapter and members.', 'Show originality: what was new or creative?', 'Say how the partnership will continue.']),
  questions([
    ['What is the Medical Reserve Corps, in one sentence?', 'Local volunteers who support public health and emergency response.'],
    ['What did HOSA do that the unit could not do alone?', 'Think of youth reach, energy, or school access.'],
    ['Which activity made the most difference?', 'Give people reached, hours, and one person\'s reaction.'],
    ['What did your members learn?', 'Name one skill and where it was used.'],
    ['How did you keep in contact with your unit?', 'How often, with whom, and who planned.'],
    ['Will the partnership continue?', 'Give the next activity or date.'],
  ]),
]
export const rubrics = [
  ['Portfolio', [['Forms and title page', 'Complete, signed twice'], ['Activities', 'Clear descriptions with categories'], ['Partnership', 'MRC and HOSA truly worked together'], ['Impact', 'Hours, people, and results'], ['Format', 'Numbered, neat, and within 16 pages']]],
  ['Presentation', [['Cooperation', 'Shared planning and work'], ['Activity description', 'Easy to picture'], ['Impact on community', 'Specific and measured'], ['Impact on HOSA', 'What members gained'], ['Imagination', 'Fresh ideas']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'What MRC is, activities, impact, what is next.', minutes: 5 },
]
