import { delivery, FINAL, questions, stage, talk } from './project.js'
export default [
  stage('research', 'Research the topic', 9, ['This year\'s topic: Fact-Check Your Feed: Taking Down Health Myths Before They Spread.', 'Read the HHS, Johns Hopkins, and WHO pages listed in the guidelines.', 'Collect three real health myths that people your age believe.', 'Find the facts from two trusted sources each.', 'Every member completes the pre-survey linked in the guidelines.', 'Choose your target audience and where you will present.']),
  stage('show', 'Create the full presentation', 6, ['Pick a format: skit, game show, news report, or demonstration.', 'Write a script of 10 minutes or less.', 'Teach one simple fact-checking method.', 'Plan props, costumes, music, and visuals.', 'Open and close with something memorable.', 'Rehearse with every prop.']),
  stage('community', 'Present to a live audience', 3, ['Book a class, club, library, or community center.', 'Give a short quiz before and after.', 'Present and record it.', 'Count the audience and collect comments.', 'Improve the show using feedback.']),
  stage('trailer', 'Make the 3-minute trailer', 2, ['Start with your most exciting moment.', 'Show clips of the real audience.', 'Share your best result.', 'End so judges want more.', 'Keep it at 3 minutes or less.', 'Set the link to public and test it in a private window.', 'Ask your advisor for your state\'s upload deadline.']),
  FINAL(['Bring your own equipment. Charge everything.', 'Practice setting up in 3 minutes.', 'Complete the post-survey after your last competition.']),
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
  { id: 'myths', label: 'Myths and facts', hint: 'Myth, the truth, and two trusted sources for each.', words: 300 },
  { id: 'trailer', label: 'Trailer script', hint: 'Hook, clips, result, and tease.', minutes: 3 },
  { id: 'script', label: 'Full presentation script', hint: 'Include who speaks and what props are used.', minutes: 10 },
]
