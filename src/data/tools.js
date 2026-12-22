// Which event gets which tool. The menu, home screen, My Coach, missions, and Help all read this, so a
// student only ever sees tools made for what their event tests.
import { PROJECTS } from './projects.js'
import { trainersFor } from './trainers.js'

// Emergency skills with a judge: these are the only two events that treat a crashing patient.
export const PATIENT_EVENTS = ['cpr-first-aid', 'emergency-medical-technician']
// Events that Scenario Lab cases are tagged for (checked by tests, so the menu doesn't have to load every case).
export const CASE_EVENTS = ['cpr-first-aid', 'emergency-medical-technician', 'clinical-nursing', 'nursing-assisting', 'sports-medicine', 'pathophysiology']
// Events where judges score a skill, talk, debate, or letter.
export const JUDGED_EVENTS = [...Object.keys(PROJECTS), 'biomedical-debate', 'biotechnology', 'clinical-laboratory-science', 'clinical-nursing', 'cpr-first-aid', 'creative-problem-solving', 'emergency-medical-technician', 'forensic-science', 'medical-spelling', 'nursing-assisting', 'occupational-therapy', 'pharmacy-science', 'phlebotomy', 'sports-medicine', 'surgical-technologist', 'veterinary-science']
export const SPEAKING_EVENTS = [...Object.keys(PROJECTS).filter((id) => PROJECTS[id].talk), 'biomedical-debate', 'creative-problem-solving']

const isProject = (event) => event.kind === 'project'
const isTest = (event) => !isProject(event)
export const hasTeam = (event) => Boolean(event.team)

// [path, name, icon, menu section, who gets it, what it does]
const TOOLS = [
  ['/dashboard', 'Command Center', '▦', 'Home', () => true, 'Your progress, chapter dates, and countdown'],
  ['/coach', 'My Coach', '➤', 'Home', () => true, 'What to do next and where you stand'],
  ['/planner', 'My Planner', '⌗', 'Home', () => true, 'Tasks and dates'],
  ['/project', (event) => PROJECTS[event.id].name, '⬢', 'Build', isProject, (event) => PROJECTS[event.id].line],
  ['/study', (event) => (isProject(event) ? 'Topic Cards' : 'Study Suite'), '▧', 'Learn', () => true, 'Cards that come back right before you forget them'],
  ['/books', 'Reading Tracker', '▤', 'Learn', (event) => event.id === 'medical-reading', 'Pages a day to finish all five books, and questions from your own notes'],
  ['/lab', 'Event Lab', '⚗', 'Learn', (event) => trainersFor(event.id).length > 0, 'Hands-on trainers for your event'],
  ['/patients', 'Virtual Patients', '♥', 'Learn', (event) => PATIENT_EVENTS.includes(event.id), 'Treat an emergency while the vital signs change'],
  ['/scenarios', 'Scenario Lab', '⬥', 'Learn', (event) => CASE_EVENTS.includes(event.id), 'Patient cases that match your event'],
  ['/testing', 'Testing', '◇', 'Learn', isTest, 'Timed practice tests'],
  ['/study-plan', 'Study Plan', '▥', 'Learn', isTest, 'What to study each week until States'],
  ['/analytics', 'AI Hub', '✦', 'Learn', () => true, 'Ask questions about your event'],
  ['/judge', 'Judge Mode', '⚖', 'Compete', (event) => JUDGED_EVENTS.includes(event.id), 'Get scored on the real score sheet'],
  ['/speech', 'Speech Coach', '◉', 'Compete', (event) => SPEAKING_EVENTS.includes(event.id), 'Hear your pace, pauses, and filler words'],
  ['/mock', 'Mock States', '★', 'Compete', (event, officer) => Boolean(officer) || JUDGED_EVENTS.includes(event.id), 'Sign up for a practice competition'],
  ['/collaborators', (event) => (hasTeam(event) ? 'My Team' : 'Chapter News'), '▣', 'Chapter', () => true, (event) => (hasTeam(event) ? 'Your teammates, shared work, and chapter news' : 'News and dates from your officers')],
  ['/arena', 'Live Arena', '⚡', 'Chapter', () => true, 'A live quiz race for meetings'],
  ['/officers', 'Officers', '▩', 'Chapter', (event, officer) => Boolean(officer), 'Readiness, missions, and meetings'],
  ['/help', 'Help', '?', 'Chapter', () => true, 'How everything works'],
]
const read = (value, event) => (typeof value === 'function' ? value(event) : value)

export const toolsFor = (event, officer = null) => TOOLS
  .filter(([, , , , fits]) => fits(event, officer))
  .map(([path, name, icon, section, , text]) => ({ path, name: read(name, event), icon, section, text: read(text, event) }))
export const hasTool = (event, path) => toolsFor(event).some((tool) => tool.path === path)

// The one tool made most specifically for an event, shown on My Coach.
export function mainTool(event) {
  const tools = toolsFor(event)
  const pick = ['/project', '/books', '/patients', '/lab', '/scenarios', '/testing'].map((path) => tools.find((tool) => tool.path === path)).find(Boolean)
  const [trainer] = trainersFor(event.id)
  return pick.path === '/lab' ? { ...pick, path: `/lab?t=${trainer[0]}`, name: trainer[1], text: trainer[2] } : pick
}
