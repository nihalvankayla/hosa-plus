import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('partner', 'Connect with your MRC unit', 9, ['Use the "Find a Local MRC Unit" map on the ASPR website.', 'Email the unit leader: who you are, what HOSA is, and what you offer.', 'No reply in a week? Call, then contact your state coordinator.', 'Decide together: join the unit or partner with it.', 'Submit the Partnership Notification Form.', 'Have the leader sign the Partnership Verification Form and Logistics Document.', 'Ask how they want social media posts approved.']),
  stage('activities', 'Carry out activities', 4, ['Plan at least three activities with your MRC leader.', 'Match each one to an official impact category.', 'Do each activity WITH the unit, not just for it.', 'Log date, hours, members, and people reached the same day.', 'Take photos with permission.', 'Get posts approved before publishing.', 'Ask your leader what difference it made.']),
  stage('portfolio', 'Build the portfolio (16 pages)', 2, ['Title page.', 'Signed verification form.', 'Partnership logistics.', 'For each activity: name, impact category, and how HOSA and MRC worked together.', 'Hours and people reached for each.', 'Number every page. Stay within 16.', 'Your leader reviews it and signs again.', upload('the portfolio')]),
  FINAL(['Invite your MRC leader to a practice run.']),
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
  { id: 'email', label: 'First email to your MRC unit', hint: 'Introduce yourselves, explain HOSA, offer two ways to help, and ask for a 15-minute call.', words: 150 },
  { id: 'log', label: 'Activity log', hint: 'Activity, date, category, hours, people reached, what HOSA did, and what MRC did.', words: 500 },
  { id: 'script', label: 'Presentation script', hint: 'What MRC is, activities, impact, what is next.', minutes: 5 },
]
