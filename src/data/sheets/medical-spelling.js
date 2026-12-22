import { skill, two } from './parts.js'
export default [skill('spelldown', 'Spelldown round (10 words)', 20, Array.from({ length: 10 }, (_, i) => [`Word ${i + 1}: said it, spelled it, said it again, all correct, within 2 minutes.`, 2]).concat(two('Speaks clearly and loudly.', 'Stays calm and does not rush.')))]
