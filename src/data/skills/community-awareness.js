import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('topic', 'Choose a topic and goal', 9, ['List health or safety problems you see in your own community.', 'Look up local numbers from your county or state health department.', 'Pick one topic: physical, mental, environmental, or social health.', 'Write one SMART goal with a number and a date.', 'Name your target audience.', 'Contact at least one community partner.']),
  stage('campaign', 'Run the campaign', 4, ['Make a short pre-survey and collect results.', 'Plan at least three activities with dates.', 'Create original materials, such as a flyer, video, or booth.', 'Get approval from your school before posting or handing out anything.', 'Photograph every activity. Get permission from anyone pictured.', 'Count people reached at each activity.', 'Collect a post-survey with the same questions.', 'Save flyers, posts, articles, and thank-you emails.']),
  stage('portfolio', 'Build the portfolio (12 pages)', 2, ['Title page with every required item: event, names, division, chapter number, school, state, campaign title, and audience.', 'Activities with a timeline.', 'Publicity and marketing.', 'Dated proof that your team ran the campaign.', 'Number of people impacted, with how you know.', 'Arial 12, double-spaced, 1-inch margins, page numbers, and running header.', 'References page.', 'Have someone outside the team proofread it.', upload('the portfolio')]),
  FINAL(['Remember: the portfolio cannot be shown during the presentation.']),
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
  { id: 'goal', label: 'Our SMART goal', hint: 'We will help ___ (number) ___ (audience) to ___ by ___ (date), measured by ___.', words: 40 },
  { id: 'impact', label: 'Our proof of impact', hint: 'List each activity, how many people it reached, and what changed.', words: 200 },
  { id: 'script', label: 'Presentation script', hint: 'Purpose, research, partners, activities, results, next steps.', minutes: 5 },
]
