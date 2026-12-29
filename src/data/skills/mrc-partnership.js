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
    ['How did you first contact your MRC unit?', 'Name the person, how you reached them, and what you asked for.'],
    ['Which impact category does your main activity fit, and why?', 'Use the official name, then tie one detail from the activity to it.'],
    ['How many hours did your team give?', 'Give the total and how you tracked it. Split it by activity if you can.'],
    ['What did the MRC leader say about working with you?', 'Share a real comment, and say who said it.'],
    ['What went wrong, and how did both groups fix it?', 'Pick a real problem, such as a canceled date. Focus on how you solved it together.'],
    ['Who in the community was helped the most?', 'Describe one group and what they can do now that they couldn’t before.'],
    ['How would your work help in a real emergency?', 'Connect one skill or supply to one kind of disaster in your area.'],
    ['What training did you get from the MRC?', 'Name it, say who taught it, and give one thing you can now do.'],
    ['How did you include your whole chapter?', 'Give the number of members and two ways they took part.'],
    ['Which idea was most your own?', 'Tell the story of who thought of it and why no one had done it before.'],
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
