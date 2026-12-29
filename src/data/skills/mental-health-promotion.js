import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your campaign', 5, ['Share what students will learn from your campaign.', 'Explain how your consultant helped.', 'Explain your timeline and why you chose these platforms.', 'Show your best posts.', 'Summarize results with numbers.', 'Explain the risk and protective factors.', 'Describe your next steps.']),
  questions([
    ['How did you make sure your posts were safe?', 'Mention your consultant\'s review, hopeful wording, and help numbers.'],
    ['What did your consultant change?', 'Give one post before and after.'],
    ['How do you know students learned something?', 'Share survey results, not just views.'],
    ['Which post did best, and why?', 'Give the number, then your reason.'],
    ['What is one risk factor and one protective factor for your topic?', 'Define each and connect it to a post.'],
    ['What would you do if a student messaged you for help?', 'Tell a trusted adult right away, share 988, and do not handle it alone.'],
    ['Why did you choose this message?', 'Tie it to a need you saw at your school or in a trusted survey.'],
    ['How did you decide what to post, and when?', 'Explain your calendar and one thing the data taught you.'],
    ['How did you handle negative comments?', 'Say who watched the accounts and what your rule was.'],
    ['How did you reach students who aren’t on social media?', 'Give one real way, or admit the gap and say what you’d try.'],
    ['What’s the difference between sadness and depression?', 'Depression lasts two weeks or more and gets in the way of daily life. Don’t diagnose anyone.'],
    ['Which words did you avoid, and why?', 'Give an example, such as “committed suicide,” and the safer choice.'],
    ['How did you make sure everyone could use your posts?', 'Think captions, alt text, color contrast, and plain words.'],
    ['How did working on this affect your team?', 'Be real about it, and say how you looked after each other.'],
    ['How do you know your numbers mean people were helped?', 'Views aren’t the same as change. Point to saves, shares, comments, or a poll.'],
    ['What will be left when the campaign ends?', 'Name something that lasts, such as a resource page or a student group.'],
  ]),
]
export const rubrics = [
  ['Digital campaign', [['Clear message', 'Accurate, helpful, and right for teens'], ['Risk and protective factors', 'Built into the content'], ['Safe messaging', 'Hopeful, respectful, with ways to get help'], ['Creativity', 'Original content that people want to share'], ['Quality', 'Polished and easy to follow'], ['Links and forms', 'Public links, consultant form, references']]],
  ['Presentation', [['Learning points', 'What your audience gained'], ['Work with consultant', 'Real guidance, explained'], ['Timeline and methods', 'Thoughtful plan'], ['Use of the campaign', 'Shows real examples'], ['Summary of results', 'Clear numbers'], ['Risk and protective factors', 'Explained correctly'], ['Next steps', 'Specific and realistic']]],
  delivery(),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'Topic, consultant, factors, posts, results, next steps.', minutes: 5 },
]
