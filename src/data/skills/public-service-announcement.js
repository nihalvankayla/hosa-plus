import { delivery, questions, talk } from './project.js'
export default [
  talk('Present your PSA', 5, ['Show the PSA promptly.', 'Explain your creative process.', 'Explain why you chose this audience and style.', 'Explain how the pillars appear in the video.', 'Say where it was shown to the public.', 'Share how people responded, with numbers.', 'Show that you understand brain health and dementia.']),
  questions([
    ['Which pillars did you show, and where?', 'Name at least four and the shot for each.'],
    ['Why did you pick this audience?', 'Brain health builds over a lifetime, so any age can work. Give your reason.'],
    ['Where was your PSA shown?', 'Place, date, and how many people saw it.'],
    ['What did you change while editing?', 'One cut or change and what it improved.'],
    ['Is Alzheimer\'s a normal part of aging?', 'No. Age raises the risk, but it is a disease.'],
    ['Do you have permission for everything in the video?', 'Music, images, logos, and people.'],
    ['Why does your PSA start the way it does?', 'Explain what you wanted people to feel in the first three seconds.'],
    ['How does sleep protect the brain?', 'During sleep, the brain stores memories and clears waste. Teens need 8 to 10 hours.'],
    ['How does exercise help the brain?', 'It raises blood flow and supports the growth of brain connections.'],
    ['Which shot was hardest to get?', 'Tell the story in 20 seconds, and what you’d do next time.'],
    ['Who wrote the script, and how did it change?', 'Mention a line you cut and why.'],
    ['How many people saw it, and how do you know?', 'Give numbers for each place, from sign-in sheets or app insights.'],
    ['What did viewers say?', 'Share one comment that praised it and one that made you think.'],
    ['Why did you choose that music?', 'Say where it came from, that you had permission, and the mood it sets.'],
    ['How did you show the pillars without listing them?', 'Point to one shot and what it shows.'],
    ['If you had 60 seconds, what would you add?', 'Pick one thing. It shows you know what matters most.'],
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
  { id: 'script', label: 'Presentation script', hint: 'Process, audience, pillars, where it aired, response.', minutes: 5 },
]
