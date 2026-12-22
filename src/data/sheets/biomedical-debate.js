import { DELIVERY, rubric } from './parts.js'
const OVERALL = [...DELIVERY, ['Professional behavior', 5, 'Polite and respectful to the other team']]
const REBUTTAL = [['Rebuttal: evidence', 5, 'Uses evidence to answer their main points'], ['Rebuttal: clarity', 5, 'Makes your position clearer than before'], ['Rebuttal: relevance', 5, 'Answers what they actually said']]
export default [
  rubric('affirmative', 'Affirmative side', 15, [['First speech: arguments and evidence', 10, 'Strong, persuasive, and supported'], ['First speech: flow and logic', 10, 'Smooth and easy to follow'], ['First speech: relevance', 10, 'Every argument is accurate and on topic'], ['Second speech: arguments and evidence', 15, 'Answers the negative and defends your case'], ...REBUTTAL, ...OVERALL]),
  rubric('negative', 'Negative side', 15, [['First speech: arguments and evidence', 15, 'Strong, persuasive, and supported'], ['Second speech: arguments and evidence', 10, 'Adds new support and defends your case'], ['Second speech: flow and logic', 5, 'Smooth and easy to follow'], ['Second speech: relevance', 5, 'Every argument is accurate and on topic'], ...REBUTTAL, ...OVERALL]),
]
