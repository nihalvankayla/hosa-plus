import { OBJECTIVES } from '../data/interviewQuestions.js'
import { checkPortfolio } from './portfolioCheck.js'
import { countWords } from './paginate.js'

const WORDS_PER_SECOND = 2.4
export const PILLARS = ['Sleep', 'Nutrition', 'Exercise', 'Mental engagement', 'Emotional well-being']
export const JUDGE_SECONDS = 7 * 60 // judges review a Mental Health Promotion campaign for 7 minutes
export const STORY_LIMITS = { spot: 30, trailer: 180, show: 600 }

// Saved work is JSON in the team's project sections. Anything unreadable counts as empty.
export const readSaved = (space, key, empty) => { try { return { ...empty, ...JSON.parse(space?.sections[key]?.body || '{}') } } catch { return empty } }
export const EMPTY = {
  talk: { cards: [] },
  spot: { shots: [] },
  trailer: { shots: [] },
  show: { shots: [] },
  posts: { posts: [] },
  savings: { people: '', reach: '', now: '', later: '', source: '' },
  pay: { career: '', rows: [{ place: 'Our area', amount: '', source: '' }, { place: 'Our state', amount: '', source: '' }, { place: 'United States', amount: '', source: '' }] },
  interviews: { people: [], peers: { date: '', place: '', count: '' } },
  sides: { stance: '', points: [] },
  letter: { letters: [] },
}

const number = (value) => { const found = Number(String(value).replace(/[$,%\s]/g, '')); return Number.isFinite(found) ? found : 0 }
export const sumSeconds = (items) => items.reduce((sum, item) => sum + (Number(item.seconds) || 0), 0)

/* ── Storyboards ── */
// Whether the words for a shot can be said in its time.
export const speechSeconds = (text) => Math.ceil(countWords(text || '') / WORDS_PER_SECOND)
export const pillarsShown = (shots) => PILLARS.filter((pillar) => shots.some((shot) => shot.pillars?.includes(pillar)))

/* ── Cost savings: Medical Innovation ── */
export function savingsOf({ people, reach, now, later }) {
  const helped = Math.round(number(people) * Math.min(100, number(reach)) / 100)
  const each = number(now) - number(later)
  return { helped, now: number(now), later: number(later), each, year: Math.round(helped * each), ready: helped > 0 && number(now) > 0 && String(later).trim() !== '' }
}

/* ── Interviews: Family Medicine Physician ── */
export function interviewState({ people, peers }) {
  const covered = OBJECTIVES.filter(([id]) => people.some((person) => Object.entries(person.notes || {}).some(([key, note]) => key.startsWith(`${id}-`) && countWords(note) >= 5))).map(([id]) => id)
  const doctors = people.filter((person) => person.role !== 'Medical student').length
  const problems = []
  if (people.length < 2) problems.push(people.length ? 'You need one more interview.' : 'You need two interviews.')
  if (people.length && !doctors) problems.push('At least one interview must be with a family medicine physician.')
  if (people.some((person) => !person.date)) problems.push('Add the date of each interview. You tell the judges when they took place.')
  if (!peers.date || !peers.place) problems.push('Add when and where you presented to your peers.')
  return { covered, problems }
}
const spoken = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
// Judges require these facts at the start of the presentation.
export function openingFacts({ people, peers }) {
  const said = people.filter((person) => person.name && person.date).map((person) => `I interviewed ${person.name}, ${person.role.toLowerCase()}, on ${spoken(person.date)}.`)
  return [...said, ...(peers.date && peers.place ? [`I gave this presentation to my peers at ${peers.place} on ${spoken(peers.date)}.`] : [])]
}

/* ── Both sides: Researched Persuasive Writing ── */
export function sidesState({ stance, points }) {
  const mine = points.filter((point) => point.side === stance)
  const other = points.filter((point) => point.side !== stance)
  const strong = (point) => Boolean(point.claim?.trim() && point.evidence?.trim() && point.source?.trim())
  return { mine, other, strong: mine.filter(strong).length, answered: other.filter((point) => point.claim?.trim() && point.answer?.trim()).length }
}

/* ── Letter Lab: Health Policy ── */
// Looks for each part HOSA requires. It can only tell that a part is there, not whether it's good.
export function checkLetter(text, topic = '') {
  const to = topic.match(/Write to: (.+?), (.+?)\.?$/m)
  const [, name = '', address = ''] = to || []
  const last = name.split(' ').at(-1)
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
  const start = lines.findIndex((line) => /^dear\b/i.test(line))
  const body = lines.slice(start + 1).filter((line) => countWords(line) >= 20)
  const top = lines.slice(0, start < 0 ? 12 : start + 1).join('\n')
  const has = (pattern, where = text) => pattern.test(where)
  return [
    ['Who it goes to, with their address', Boolean(last) && top.includes(last) && address.split(' ').slice(0, 2).every((word) => top.includes(word.replace(',', '')))],
    ['Subject line', has(/^\s*(re|subject)\s*:/im)],
    ['A proper greeting with their title', has(new RegExp(`^\\s*dear\\s+(senator|representative|council member|commissioner|mayor|board president|president|mr\\.|ms\\.|mx\\.|dr\\.|the honorable)\\b.*${last}`, 'im'))],
    ['Your mailing address and email', has(/\S+@\S+\.\S+/) && has(/\b[A-Z]{2}\s+\d{5}\b|\b\d{5}\b/)],
    ['Support or oppose, stated clearly', has(/\b(support|oppose|opposed to|in favor of|against|vote (yes|no))\b/i, body[0] || '')],
    ['Three supporting points', body.length >= 5 || (has(/\bfirst\b/i) && has(/\bsecond\b/i) && has(/\b(third|finally|lastly)\b/i))],
    ['Why it matters to you or your community', has(/\b(my|our) (own |little |older |younger )?(family|school|town|community|neighborhood|mom|dad|mother|father|brother|sister|friend|grandmother|grandfather|grandma|grandpa|cousin|classmate|teacher|city|county)/i)],
    ['A request for a reply', has(/\b(look forward to|please (respond|reply|write)|your (response|reply)|hear(ing)? (back )?from you)\b/i)],
    ['Your name, division, chapter number, school, and association', has(/\bdivision\b/i) && has(/\bchapter\b.*\d/i) && has(/\b(school|academy)\b/i)],
  ]
}

/* ── How finished is each tab, and what comes next? ── */
const clamp = (value) => Math.min(1, Math.max(0, value))
const left = (count, word) => `${count} more ${word}${count === 1 ? '' : 's'}`

function tabState(tab, { event, project, space, stats, measure }) {
  const saved = (key) => readSaved(space, key, EMPTY[key])
  const step = (share, title, why) => ({ share: clamp(share), title, why })
  if (tab === 'log') {
    const count = space.log.length
    return step(count / 4, count ? 'Log your latest activity' : 'Log your first activity', count ? `${count} logged so far. Add new ones the day they happen.` : project.log.why)
  }
  if (tab === 'build') {
    const check = checkPortfolio(project, space.sections, space.log, measure)
    const over = check.items.find((item) => !item.ok && /allowed| of \d+ (pages|words)|used, not/.test(item.text))
    const missing = project.sections.find(([key]) => check.items.some((item) => item.key === key && !item.ok))
    return step(over ? Math.min(0.95, check.done / project.sections.length) : check.done / project.sections.length, over ? `Trim your ${project.name.split(' ')[0].toLowerCase()}` : missing ? `Write: ${missing[1]}` : 'Read it through once more', over ? `${over.text}.` : missing ? missing[2] : 'Every section is written.')
  }
  if (STORY_LIMITS[tab]) {
    const { shots } = saved(tab)
    // Shots from a starting plan count once something is written in them.
    const seconds = sumSeconds(shots.filter((shot) => !shot.beat || shot.see?.trim() || shot.say?.trim()))
    const limit = STORY_LIMITS[tab]
    const name = tab === 'spot' ? '30-second storyboard' : tab === 'trailer' ? 'trailer' : 'full show'
    if (seconds > limit) return step(0.8, `Cut ${seconds - limit} seconds from your ${name}`, 'Going over the limit costs points.')
    if (tab === 'spot' && shots.length && pillarsShown(shots).length < 4) return step(Math.min(0.8, seconds / limit), 'Show more pillars of brain health', `You show ${pillarsShown(shots).length}. HOSA requires at least four.`)
    return step(seconds / (limit * 0.85), shots.length ? `Finish your ${name}` : `Plan your ${name}`, shots.length ? `${seconds} of ${limit} seconds planned.` : 'Plan each shot, then press play to see it before you film.')
  }
  if (tab === 'posts') {
    const { posts } = saved('posts')
    const broken = posts.filter((post) => !/^https:\/\//.test(post.link || '')).length
    if (broken) return step(0.6, 'Add the missing links', `${broken} ${broken === 1 ? 'post has' : 'posts have'} no public link. Judges can't score what they can't open.`)
    return step(posts.length / 5, posts.length ? 'Add your next post' : 'Add your first post', posts.length ? `${posts.length} so far, ${Math.ceil(sumSeconds(posts) / 60)} of 7 minutes for judges.` : 'Track views and links as you go, so the summary is easy.')
  }
  if (tab === 'savings') { const { ready, year } = savingsOf(saved('savings')); return step(ready ? 1 : 0, ready ? 'Double-check your savings' : 'Work out what your idea saves', ready ? `$${year.toLocaleString()} a year. Make sure every number has a source.` : 'Judges score how you lower healthcare costs. Show real math.') }
  if (tab === 'pay') { const filled = saved('pay').rows.filter((row) => number(row.amount) && row.source?.trim()).length; return step(filled / 3, 'Build your salary chart', filled ? `${left(3 - filled, 'place')} to compare, each with a source.` : 'Entry-level pay is two of your 16 slides. A chart beats a sentence.') }
  if (tab === 'interviews') { const { covered, problems } = interviewState(saved('interviews')); return step((covered.length / 6) * (problems.length ? 0.8 : 1), saved('interviews').people.length ? 'Fill the gaps in your interviews' : 'Plan your first interview', problems[0] || `${covered.length} of 6 objectives covered.`) }
  if (tab === 'sides') { const state = sidesState(saved('sides')); return step((Math.min(3, state.strong) + Math.min(3, state.answered)) / 6, saved('sides').stance ? 'Strengthen your argument' : 'Pick your side', saved('sides').stance ? `${state.strong} of 3 points with proof, ${state.answered} of 3 objections answered.` : 'Collect the best points on both sides before you write.') }
  if (tab === 'letter') { const { letters } = saved('letter'); return step(letters.length / 5, letters.length ? 'Write another timed letter' : 'Write your first timed letter', letters.length ? `${letters.length} written. Aim for five before States.` : 'Draw a secret topic and write for 60 minutes, just like the event.') }
  if (tab === 'talk') {
    const { cards } = saved('talk')
    const seconds = sumSeconds(cards.filter((card) => !card.beat || card.notes?.trim()))
    const limit = project.talk * 60
    const rehearsed = stats.runs.filter((run) => run.skill === 'rehearse').length
    if (seconds > limit) return step(0.4, `Cut ${seconds - limit} seconds from your talk`, `Your cards add up to more than ${project.talk} minutes.`)
    if (seconds < limit * 0.75) return step((seconds / limit) * 0.6, cards.length ? 'Finish your notecards' : 'Start your notecards', cards.length ? `${Math.round(seconds / 60 * 10) / 10} of ${project.talk} minutes planned.` : 'One idea for each card, with a time. Judges allow notecards.')
    return step(0.6 + Math.min(4, rehearsed) * 0.1, 'Rehearse with your cards', rehearsed ? `Rehearsed ${rehearsed} ${rehearsed === 1 ? 'time' : 'times'}. Do at least four.` : 'Your cards fit. Now time yourself for real.')
  }
  if (tab === 'check') { const done = stats.checks[`rules:${event.id}`]?.done.length || 0; return step(done / project.confirm.length, 'Finish the final checks', `${done} of ${project.confirm.length} confirmed.`) }
  return null // charts are made on the device and not saved
}

export function projectState({ event, project, space, stats, measure }) {
  const tabs = project.tabs.map(([id, name]) => ({ id, name, ...tabState(id, { event, project, space, stats, measure }) }))
  const counted = tabs.filter((tab) => tab.share !== undefined)
  return { tabs, talk: Boolean(project.talk), percent: Math.round((counted.reduce((sum, tab) => sum + tab.share, 0) / counted.length) * 100), next: counted.find((tab) => tab.share < 1) || null }
}
