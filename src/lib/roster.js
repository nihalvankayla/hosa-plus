// Officer tools for finding students who need a nudge, and exporting the list.
const DAY = 86400000

export const FILTERS = [
  ['all', 'Everyone', () => true],
  ['no-event', 'No event yet', (student) => !student.event_id],
  ['not-started', 'Chose an event, not started', (student) => student.event_id && !student.cards_started],
  ['quiet', 'Quiet for 7+ days', (student, now) => !student.last_active || now - new Date(student.last_active) > 7 * DAY],
  ['officers', 'Officers', (student) => student.is_officer],
]

export const filterStudents = (students, id, now = Date.now()) => students.filter((student) => FILTERS.find(([name]) => name === id)[2](student, now))

const COLUMNS = [
  ['Name', (student) => student.full_name],
  ['Email', (student) => student.email],
  ['Event', (student, eventName) => (student.event_id ? eventName(student.event_id) : '')],
  ['Joined', (student) => String(student.joined || '').slice(0, 10)],
  ['Last active', (student) => String(student.last_active || '').slice(0, 10)],
  ['Cards studied', (student) => student.cards_started],
  ['Percent right', (student) => (student.answers ? Math.round((student.answers_right / student.answers) * 100) : '')],
]

export function toCsv(students, eventName) {
  return [COLUMNS.map(([label]) => label), ...students.map((student) => COLUMNS.map(([, read]) => read(student, eventName)))]
    .map((row) => row.map(cell).join(',')).join('\r\n')
}

function cell(value) {
  let text = String(value ?? '')
  // Students choose their own names. A leading = + - or @ would run as a formula in a spreadsheet.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
