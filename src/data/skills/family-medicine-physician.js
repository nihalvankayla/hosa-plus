import { delivery, questions, talk } from './project.js'
export default [
  talk('Present family medicine', 10, ['Tell the physician\'s WHY as a story.', 'Explain the demand for family physicians.', 'Explain the training path and options.', 'Explain work, lifestyle, and money honestly.', 'Explain primary care, prevention, and equity.', 'Say whether it is right for you and why.', 'Describe your peer presentation.'], { team: false }),
  questions([
    ['What did your physician say that surprised you?', 'Use a short quote, then what it changed in your thinking.'],
    ['Why not choose a higher-paying specialty?', 'Mention relationships, variety, and need, and be honest about pay and debt.'],
    ['What is the difference between family medicine and internal medicine?', 'Family physicians treat all ages. Internists focus on adults.'],
    ['Why does your community need more family physicians?', 'Use a local fact, such as distance to a clinic or wait times.'],
    ['How long would it take you to become one?', 'Four years of college, four of medical school, and three of residency.'],
    ['After this project, is it right for you?', 'Yes, no, or unsure are all fine. Give two real reasons.'],
  ]),
]
export const rubrics = [
  ['Content', [['Demand and outlook', 'Why this career is needed now'], ['Education and options', 'Accurate path from school to practice'], ['Lifestyle and finances', 'Benefits and challenges, with numbers'], ['Primary care and equity', 'Impact on patients and communities'], ['The WHY', 'A moving story from the interview'], ['Is it right for me?', 'Honest personal reflection'], ['Creativity', 'Memorable, engaging visuals and format']]],
  delivery(false),
]
export const drafts = [
  { id: 'script', label: 'Presentation script', hint: 'Story, demand, training, lifestyle, impact, is it for me?', minutes: 10 },
]
