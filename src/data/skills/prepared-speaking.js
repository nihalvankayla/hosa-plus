import { delivery, questions, talk } from './project.js'
export default [
  talk('Give your speech', 5, ['Grab attention in the first two sentences.', 'Make the purpose clear in the first 30 seconds.', 'Say the theme clearly and return to it.', 'Use a story that creates emotion.', 'Support each point with an example.', 'Use smooth transitions.', 'End with a line people will remember.', 'Finish between 4:15 and 4:55.'], { team: false }),
  { id: 'impromptu', name: 'One-minute warm-up', minutes: 1, steps: ['Start within 5 seconds.', 'Make one clear point.', 'Give one example.', 'End with a finished sentence.', 'No filler words.'], prompts: [{ q: 'Who has raised the standard for you?', a: 'Try: name the person, one moment, and what you do differently now.' }, { q: 'What should every hospital do better?', a: 'Try: one problem, one patient\'s view, and one change.' }, { q: 'What does courage look like in health care?', a: 'Try: a small, everyday example rather than a dramatic one.' }, { q: 'When is "good enough" not good enough?', a: 'Try: contrast two outcomes.' }, { q: 'What will health care look like when you are 40?', a: 'Try: start with "Picture this".' }] },
  questions([
    ['What is your speech about, in one sentence?', 'If you can\'t say it in one sentence, the message needs work.'],
    ['What does the theme mean to you personally?', 'Tell one moment, not a definition.'],
    ['What should people do differently after hearing you?', 'One clear action.'],
    ['Which line is your strongest, and why?', 'Say it aloud, then slow down there in your speech.'],
    ['What would someone who disagrees say?', 'Answer it kindly in two sentences.'],
    ['What part are you least sure of?', 'Practice that part three times in a row.'],
  ]),
]
export const rubrics = [
  ['Content', [['Coverage of topic', 'Deep understanding, clear significance'], ['Impact', 'Emotion and vivid language'], ['Conference theme', 'Woven through the whole speech'], ['Focus and point of view', 'One strong message with evidence']]],
  ['Organization', [['Opening', 'Grabs attention and sets the purpose'], ['Body and flow', 'Logical, with smooth transitions'], ['Closing', 'Strong and memorable']]],
  delivery(false),
]
export const drafts = [
  { id: 'script', label: 'Speech', hint: 'Opening scene, theme, two or three points, story, closing line.', minutes: 5 },
]
