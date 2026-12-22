import { delivery, questions, talk } from './project.js'
export default [
  talk('Give the full presentation', 10, ['Set up within 3 minutes.', 'Open with something surprising.', 'Explain why health misinformation is dangerous.', 'Bust the myths with facts and sources.', 'Teach the audience how to check a claim.', 'Use visuals and props with a purpose.', 'Tell judges how your community responded.', 'Close with a clear call to action.']),
  questions([
    ['How can someone check a health claim in under a minute?', 'Stop, check who is behind it, look for other coverage, and find the original.'],
    ['Why do smart people believe health myths?', 'Repetition, emotion, trust in the person sharing it, and wanting it to be true.'],
    ['How did your audience respond?', 'Number of people, quiz scores before and after, and one comment.'],
    ['What makes a source trustworthy?', 'Expertise, evidence, a recent date, and nothing to sell.'],
    ['Why did you choose this format?', 'Connect it to your audience\'s age and interests.'],
    ['What would you say to a relative who shares a myth?', 'Listen, ask where they saw it, and share a good source kindly.'],
  ]),
]
export const rubrics = [
  ['Presentation', [['Community connection', 'Shared with a real audience, with results'], ['Importance of the topic', 'Why it matters right now'], ['Overall understanding', 'Accurate and thorough'], ['Effectiveness', 'The audience learns and remembers'], ['Captivating', 'Holds attention throughout'], ['Originality', 'Different from other teams'], ['Research', 'Trusted sources, clearly used']]],
  ['Organization', [['Flow', 'Logical and smooth'], ['Opening', 'Grabs attention'], ['Closing', 'Clear and powerful'], ['Visual aids and props', 'Add to the message']]],
  delivery(),
]
export const drafts = [
  { id: 'trailer', label: 'Trailer script', hint: 'Hook, clips, result, and tease.', minutes: 3 },
  { id: 'script', label: 'Full presentation script', hint: 'Include who speaks and what props are used.', minutes: 10 },
]
