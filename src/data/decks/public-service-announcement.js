// 2026-27 topic: Maintain My Brain: Practicing the Pillars of Brain Health
import { PRESENTING_CARDS } from '../presenting.js'
export default {
  'Brain Health': [
    ['Dementia', 'A decline in memory and thinking serious enough to affect daily life'],
    ['Alzheimer\'s disease', 'The most common cause of dementia'],
    ['Cognitive reserve', 'The brain\'s ability to cope with damage, built by learning and activity'],
    ['Neuroplasticity', 'The brain\'s ability to change and form new connections'],
    ['Modifiable risk factor', 'Something that raises risk but can be changed, such as smoking'],
    ['Which is a pillar of brain health taught by HFC?', 'Sleep', ['Caffeine', 'Screen time', 'Multitasking'], 'The others are nutrition, exercise, mental engagement, and emotional well-being. Confirm the list in your HFC course.'],
    ['Why does sleep matter for the brain?', 'It stores memories and helps clear waste', ['It shuts the brain off', 'It burns calories', 'It gives the brain a full shutdown'], 'Poor sleep is linked to later memory problems.'],
    ['Which hidden sense problem in midlife is linked to dementia risk?', 'Untreated hearing loss', ['Color blindness', 'Loss of smell from a cold', 'Dry eyes'], 'Hearing aids may help.'],
    ['Is dementia a normal part of aging?', 'No', ['Yes, for everyone', 'Yes, after 65', 'Only for women'], 'Risk rises with age, but most older adults do not have it.'],
  ],
  'Making a Video': [
    ['Storyboard', 'Sketches of each shot in order, made before filming'],
    ['B-roll', 'Extra footage shown while someone talks'],
    ['Rule of thirds', 'Placing your subject off-center on an imaginary grid'],
    ['Call to action', 'The one simple thing you want viewers to do'],
    ['About how many spoken words fit in 30 seconds?', '65 to 75', ['20 to 25', '150', '200'], 'Leave room for silence and visuals.'],
    ['Where can you safely get music?', 'Royalty-free libraries, or make your own', ['Any popular song', 'A friend\'s playlist', 'Any song that is under 30 seconds'], 'You must submit a copyright form.'],
    ['What improves phone video the most?', 'Good light and clear sound', ['Zooming in', 'Vertical shaking', 'More filters and transitions'], 'Film near a window and record close to the speaker.'],
  ],
  'Event Rules': [
    ['What is the longest the PSA can be?', '30 seconds', ['15 seconds', '60 seconds', '3 minutes'], 'Titles and credits count.'],
    ['How many Pillars of Brain Health must you feature?', 'At least four', ['One', 'Two', 'All of them'], 'Show them, not just say them.'],
    ['Which certificates must every member upload?', 'HFC Brain Health 101 and 201', ['CPR and First Aid', 'None', 'HFC Brain Health 301 and CPR'], 'Do the free courses early.'],
    ['How long is the round two presentation?', '5 minutes', ['30 seconds', '3 minutes', '10 minutes'], 'You explain your creative process.'],
  ],
  Presenting: PRESENTING_CARDS.filter(([question]) => question !== 'Call to action'),
}
