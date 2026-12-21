import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('consultant', 'Find a consultant and topic', 9, ['Ask a school counselor, nurse, or psychologist to be your consultant.', 'Complete the Mental Health Consultant form.', 'Find out what students at your school struggle with.', 'Choose one topic and the risk or protective factors you will focus on.', 'Choose your audience and main message.', 'Agree on a plan for what to do if someone asks for help or is in danger.']),
  stage('content', 'Create and share the campaign', 4, ['Set up a campaign or chapter account. Never use personal accounts.', 'Get your school\'s permission.', 'Plan posts on a calendar: videos, graphics, interviews, or stories.', 'Have your consultant review every post before it goes up.', 'Put 988 and local help on posts about hard topics.', 'Turn off comments as the HOSA rules require.', 'Post on schedule.', 'Record views, shares, and saves.', 'Survey students about what they learned.']),
  stage('summary', 'Build the summary for judges', 2, ['Title slide.', 'Signed consultant form, inserted as an image.', 'References, inserted as an image.', 'Best examples first. Judges have only 7 minutes.', 'Paste every link as text.', 'Test each link in a private browser window. A link that is not public scores zero.', upload('the summary')]),
  FINAL(['Load posts on your device in case there is no internet.']),
  talk('Present your campaign', 5, ['Share what students will learn from your campaign.', 'Explain how your consultant helped.', 'Explain your timeline and why you chose these platforms.', 'Show your best posts.', 'Summarize results with numbers.', 'Explain the risk and protective factors.', 'Describe your next steps.']),
  questions([
    ['How did you make sure your posts were safe?', 'Mention your consultant\'s review, hopeful wording, and help numbers.'],
    ['What did your consultant change?', 'Give one post before and after.'],
    ['How do you know students learned something?', 'Share survey results, not just views.'],
    ['Which post did best, and why?', 'Give the number, then your reason.'],
    ['What is one risk factor and one protective factor for your topic?', 'Define each and connect it to a post.'],
    ['What would you do if a student messaged you for help?', 'Tell a trusted adult right away, share 988, and do not handle it alone.'],
  ]),
]
export const rubrics = [
  ['Digital campaign', [['Clear message', 'Accurate, helpful, and right for teens'], ['Risk and protective factors', 'Built into the content'], ['Safe messaging', 'Hopeful, respectful, with ways to get help'], ['Creativity', 'Original content that people want to share'], ['Quality', 'Polished and easy to follow'], ['Links and forms', 'Public links, consultant form, references']]],
  ['Presentation', [['Learning points', 'What your audience gained'], ['Work with consultant', 'Real guidance, explained'], ['Timeline and methods', 'Thoughtful plan'], ['Use of the campaign', 'Shows real examples'], ['Summary of results', 'Clear numbers'], ['Risk and protective factors', 'Explained correctly'], ['Next steps', 'Specific and realistic']]],
  delivery(),
]
export const drafts = [
  { id: 'message', label: 'Core message', hint: 'We want ___ (audience) to know ___ and do ___.', words: 40 },
  { id: 'calendar', label: 'Post calendar', hint: 'Date, platform, format, message, and who makes it.', words: 300 },
  { id: 'script', label: 'Presentation script', hint: 'Topic, consultant, factors, posts, results, next steps.', minutes: 5 },
]
