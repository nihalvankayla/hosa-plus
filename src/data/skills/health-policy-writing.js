import { LETTER_TOPICS } from '../letterTopics.js'
export default [
  { id: 'letter', name: 'Write a letter in 60 minutes', minutes: 60, prompts: LETTER_TOPICS, steps: ['Minutes 0-5: read the topic twice and choose a side.', 'Minutes 5-10: list three points and one story.', 'Contact details, date, and address are complete.', 'Subject line names the issue and your stance.', 'Salutation uses the correct title.', 'First paragraph states your position.', 'Point 1 has a reason and evidence.', 'Point 2 has a reason and evidence.', 'Point 3 has a reason and evidence.', 'A personal or community story shows why it matters.', 'Conclusion restates your position.', 'You ask for a response.', 'Name, division, chapter number, school, and state are at the bottom.', 'Minutes 50-60: fix grammar and spelling, then save as a PDF.'] },
]
export const rubrics = [
  ['Letter format', [['Address and salutation', 'Correct name, title, and address'], ['Subject line', 'Clear issue and stance'], ['Who you are', 'Full contact details as a constituent'], ['HOSA information', 'Name, division, chapter, school, and state']]],
  ['Content', [['Statement of position', 'Clear from the start'], ['Supporting point 1', 'Reason plus evidence'], ['Supporting point 2', 'Reason plus evidence'], ['Supporting point 3', 'Reason plus evidence'], ['Personal story', 'Makes the reader care'], ['Conclusion', 'Restates the stance strongly'], ['Request for a reply', 'Direct and polite'], ['Grammar and spelling', 'Clean and professional']]],
]
export const drafts = []
