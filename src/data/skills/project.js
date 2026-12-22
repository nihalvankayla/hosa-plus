// Building blocks for presentation events.
import { DELIVERY, DELIVERY_RUBRIC, TEAM_RUBRIC, TEAMWORK } from '../presenting.js'

export const talk = (name, minutes, steps, { team = true, ...more } = {}) => ({ id: 'talk', name, minutes, steps: [...steps, ...DELIVERY, ...(team ? [TEAMWORK] : [])], ...more })
export const delivery = (team = true) => ['Delivery', [...DELIVERY_RUBRIC, ...(team ? [TEAM_RUBRIC] : [])]]
// Quick question practice. Each item is [question, how to answer it well].
export const questions = (list) => ({ id: 'questions', name: 'Answer tough questions', minutes: 2, prompts: list.map(([q, a]) => ({ q, a, tip: true })),
  steps: ['Answer in the first sentence.', 'Give one specific example or number.', 'Finish within one minute.', 'Say "I don\'t know, but here is how I would find out" instead of guessing.', 'Look at the person asking.'] })
