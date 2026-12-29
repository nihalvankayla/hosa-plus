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
    ['What’s the difference between misinformation and disinformation?', 'Misinformation is false but shared by mistake. Disinformation is spread on purpose.'],
    ['How did you check your own facts?', 'Name two trusted sources and how you compared them.'],
    ['What did your audience learn, and how do you know?', 'Give before-and-after answers to the same question.'],
    ['Which part got the biggest reaction?', 'Describe the moment and why you think it worked.'],
    ['How would you change the show for older adults?', 'Adjust examples, pace, and where you’d perform. Older adults see different myths.'],
    ['How do you correct a myth without spreading it?', 'Start with the fact, mention the myth once, then repeat the fact.'],
    ['Why do false stories spread faster than true ones?', 'They’re often surprising and emotional, and people share before checking.'],
    ['What role did each person play?', 'Let each person answer in one line, on stage and behind the scenes.'],
    ['What would you say to someone who distrusts doctors?', 'Listen first, and respect real reasons for distrust. Then share a source they might trust.'],
    ['What’s the one thing you hope we remember?', 'Say it in the same words as your closing line.'],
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
