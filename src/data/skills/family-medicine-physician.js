import { delivery, FINAL, questions, stage, talk } from './project.js'
export default [
  stage('interviews', 'Set up your interviews', 8, ['Ask your advisor, family doctor, or local clinic for a family physician.', 'No luck? Use the AAFP request form in the guidelines. Allow at least 4 weeks.', 'Book one interview with a family medicine physician.', 'Book a second with another family physician or an interested medical student.', 'Fill in the Interview Verification Form.', 'Write 10 open questions, most of them about WHY.', 'Ask permission to record or take photos.']),
  stage('research', 'Research and interview', 5, ['Demand: why are more family physicians needed now?', 'Training: medical school, residency, fellowships, and dual degrees.', 'Work settings and special interests.', 'Lifestyle, pay, cost of school, scholarships, and loan forgiveness.', 'Primary care, prevention, and health equity.', 'Complete both interviews and write down the best quotes.', 'Decide: is family medicine right for me, and why?', 'Send thank-you notes.']),
  stage('present', 'Build and give the presentation', 2, ['Open with your physician\'s story.', 'Cover all six learning objectives.', 'Use visuals that support you, not slides full of text.', 'Present live to a group of peers.', 'Ask for feedback and write down how many attended.', 'Upload the Interview Verification Form as one PDF. Missing it costs 15 points.']),
  FINAL(['Fully charge your presentation device. Notecards must be on paper or a different device.']),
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
  { id: 'questions', label: 'Interview questions', hint: 'What made you choose family medicine? Tell me about a patient you will never forget. What surprised you?', words: 200 },
  { id: 'story', label: 'The physician\'s story', hint: 'Beginning, turning point, and what drives them today.', words: 250 },
  { id: 'script', label: 'Presentation script', hint: 'Story, demand, training, lifestyle, impact, is it for me?', minutes: 10 },
]
