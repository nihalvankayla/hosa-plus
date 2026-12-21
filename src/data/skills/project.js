// Building blocks for presentation events. `weeks` is how many weeks before competition
// a stage should be finished.
import { DELIVERY, DELIVERY_RUBRIC, TEAM_RUBRIC, TEAMWORK } from '../presenting.js'

export const stage = (id, name, weeks, steps) => ({ id: `plan-${id}`, name, weeks, keep: true, steps })
export const talk = (name, minutes, steps, { team = true, ...more } = {}) => ({ id: 'talk', name, minutes, steps: [...steps, ...DELIVERY, ...(team ? [TEAMWORK] : [])], ...more })
export const delivery = (team = true) => ['Delivery', [...DELIVERY_RUBRIC, ...(team ? [TEAM_RUBRIC] : [])]]
export const FINAL = (extra = []) => stage('final', 'Final checks', 1, ['Practice in front of an audience that has not seen it.', 'Time three full run-throughs in a row.', 'Prepare answers and backups in case technology fails.', 'Lay out business attire or your HOSA uniform. It earns bonus points.', 'Pack photo ID and notecards.', ...extra])
export const upload = (what) => `Save ${what} as ONE PDF and test that it opens on another device. Ask your advisor for your state's upload deadline.`
// Quick question practice. Each item is [question, how to answer it well].
export const questions = (list) => ({ id: 'questions', name: 'Answer tough questions', minutes: 2, prompts: list.map(([q, a]) => ({ q, a, tip: true })),
  steps: ['Answer in the first sentence.', 'Give one specific example or number.', 'Finish within one minute.', 'Say "I don\'t know, but here is how I would find out" instead of guessing.', 'Look at the person asking.'] })
