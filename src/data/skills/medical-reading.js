// The five books tested in 2026-27 (10 questions each). Update this list every fall.
const BOOKS = [
  ['crisis-averted', 'Crisis Averted', 'Caitlin Rivers'],
  ['everything-tb', 'Everything Is Tuberculosis', 'John Green'],
  ['fragmented', 'Fragmented', 'Ilana Yurkiewicz, MD'],
  ['next-patient', 'The Next Patient', 'J. Thomas Grant, MD'],
  ['grit', 'Grit', 'Angela Duckworth'],
]

export default BOOKS.map(([id, title, author]) => ({
  id, name: title, detail: `by ${author}`, keep: true,
  steps: ['Get a copy. Try your school or public library, or its free app, first.', 'Read the first third. Jot down names, dates, places, and numbers.', 'Read the middle third with notes.', 'Read the last third with notes.', 'Write a one-paragraph summary of each chapter from memory.', 'Write 10 multiple-choice questions, focusing on small details.', 'Trade questions with a teammate and quiz each other.', 'Reread your notes the week before competition.'],
}))
