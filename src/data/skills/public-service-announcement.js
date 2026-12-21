import { delivery, FINAL, questions, stage, talk, upload } from './project.js'
export default [
  stage('learn', 'Learn the topic', 9, ['This year\'s topic: Maintain My Brain: Practicing the Pillars of Brain Health.', 'Every member finishes HFC Brain Health 101 and saves the certificate.', 'Every member finishes HFC Brain Health 201 and saves the certificate.', 'Read two of the resources in the guidelines.', 'Choose your target audience.', 'Choose at least four pillars to show.']),
  stage('plan', 'Write and storyboard', 6, ['Pick a genre: comedy, drama, documentary, or music.', 'Write one main message in a sentence.', 'Write a script of about 65 to 75 spoken words.', 'Draw a storyboard with 6 to 10 shots.', 'Plan locations, actors, props, and permissions.', 'Choose royalty-free or original music.']),
  stage('film', 'Film and edit', 4, ['Film in good light, close to the microphone.', 'Film each shot at least three times.', 'Edit to 30 seconds or less, including titles and credits.', 'Balance voice and music so every word is clear.', 'Add captions.', 'Show it to five people. Can they repeat the message?']),
  stage('air', 'Air it and prepare the upload', 2, ['Get it shown publicly: school news, website, or local station.', 'Complete the air date form.', 'Complete the copyright form.', 'Record views and reactions.', 'Set the video link to public and test it in a private window.', upload('the forms, certificates, and references')]),
  FINAL(['Download the video to your device in case there is no internet.']),
  talk('Present your PSA', 5, ['Show the PSA promptly.', 'Explain your creative process.', 'Explain why you chose this audience and style.', 'Explain how the pillars appear in the video.', 'Say where it was shown to the public.', 'Share how people responded, with numbers.', 'Show that you understand brain health and dementia.']),
  questions([
    ['Which pillars did you show, and where?', 'Name at least four and the shot for each.'],
    ['Why did you pick this audience?', 'Brain health builds over a lifetime, so any age can work. Give your reason.'],
    ['Where was your PSA shown?', 'Place, date, and how many people saw it.'],
    ['What did you change while editing?', 'One cut or change and what it improved.'],
    ['Is Alzheimer\'s a normal part of aging?', 'No. Age raises the risk, but it is a disease.'],
    ['Do you have permission for everything in the video?', 'Music, images, logos, and people.'],
  ]),
]
export const rubrics = [
  ['PSA basics', [['Length', '30 seconds or less'], ['Forms', 'Air date, copyright, and references complete'], ['Certificates', 'Brain Health 101 and 201 for every member'], ['Pillars', 'At least four shown clearly']]],
  ['Technical quality', [['Picture', 'Well lit and in focus'], ['Audio', 'Every word is clear'], ['Editing', 'Clean and well paced'], ['Camera work', 'Steady, with varied shots']]],
  ['PSA content', [['Effectiveness', 'The message is obvious'], ['Impact', 'Makes people feel or act'], ['Creativity', 'Original and memorable'], ['Realistic visuals', 'Believable and appropriate'], ['Writing', 'Short, strong script']]],
  ['Presentation', [['Creative process', 'Interesting and clear'], ['Public use', 'Where and when it aired'], ['Public response', 'Numbers and comments'], ['Understanding of topic', 'Accurate brain health facts']]],
  delivery(),
]
export const drafts = [
  { id: 'psa', label: 'PSA script (30 seconds)', hint: 'Hook, four pillars, call to action.', minutes: 0.5 },
  { id: 'storyboard', label: 'Shot list', hint: 'Shot number, what we see, what we hear, seconds.', words: 250 },
  { id: 'script', label: 'Presentation script', hint: 'Process, audience, pillars, where it aired, response.', minutes: 5 },
]
