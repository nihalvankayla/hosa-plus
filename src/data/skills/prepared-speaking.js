import { delivery, FINAL, questions, stage, talk } from './project.js'
export default [
  stage('idea', 'Find your message', 8, ['Write what "Redefine the Standard" means to you in one sentence.', 'List five moments when you or someone else did that in health care.', 'Pick the one that makes you feel something.', 'Choose one thing you want the audience to do or believe.', 'Watch two great speeches and note how they open and close.']),
  stage('draft', 'Write the speech', 5, ['Write the ending first.', 'Open with a scene, question, or surprising fact.', 'Use two or three main points.', 'Add one true, specific story.', 'Use the theme phrase naturally at least three times.', 'Read it aloud and cut anything that sounds like an essay.', 'Get it to about 600 to 680 words.', 'Get feedback from your advisor or English teacher.']),
  stage('memorize', 'Learn it and polish delivery', 2, ['Turn the script into five notecards of key words.', 'Record yourself and watch without sound: check posture and hands.', 'Listen without watching: check pace and filler words.', 'Mark where to pause.', 'Practice without a microphone in a large room.', 'Know your opening and closing by heart.']),
  FINAL(),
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
  { id: 'message', label: 'My one-sentence message', hint: 'After my speech, I want people to ___ because ___.', words: 30 },
  { id: 'script', label: 'Speech', hint: 'Opening scene, theme, two or three points, story, closing line.', minutes: 5 },
]
