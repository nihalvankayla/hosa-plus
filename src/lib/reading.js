import { COMPETITION } from './competition.js'
import { daysBetween } from './studyEngine.js'

// Medical Reading: all 50 questions come from five books, 10 from each.
export const BOOKS = [
  { id: 'crisis-averted', title: 'Crisis Averted', author: 'Caitlin Rivers' },
  { id: 'everything-tb', title: 'Everything Is Tuberculosis', author: 'John Green' },
  { id: 'fragmented', title: 'Fragmented', author: 'Ilana Yurkiewicz, MD' },
  { id: 'next-patient', title: 'The Next Patient', author: 'J. Thomas Grant, MD' },
  { id: 'grit', title: 'Grit', author: 'Angela Duckworth' },
]
const REVIEW_DAYS = 14 // the last two weeks are for reviewing notes, not first reads

// Saved in the study log as checks.books: ['grit|333|120', ...] plus 'day|2027-01-05' for the last day read.
export function readingState(saved = [], today) {
  const rows = Object.fromEntries(saved.map((entry) => { const [id, total, at] = entry.split('|'); return [id, { total: Number(total) || 0, at: Number(at) || 0 }] }))
  const books = BOOKS.map((book) => { const { total = 0, at = 0 } = rows[book.id] || {}; return { ...book, total, at: Math.min(at, total), left: Math.max(0, total - at), done: total > 0 && at >= total } })
  const daysLeft = Math.max(1, daysBetween(today, COMPETITION.start) - REVIEW_DAYS)
  const known = books.filter((book) => book.total)
  const left = known.reduce((sum, book) => sum + book.left, 0)
  const pages = known.reduce((sum, book) => sum + book.total, 0)
  const current = books.find((book) => book.total && !book.done && book.at) || books.find((book) => book.total && !book.done) || null
  return { books, known: known.length, daysLeft, left, pages, percent: pages ? Math.round(((pages - left) / pages) * 100) : 0, goal: left ? Math.ceil(left / daysLeft) : 0, title: current?.title || '', today: saved.includes(`day|${today}`) }
}
export const saveBook = (saved = [], id, total, at, today) => [...saved.filter((entry) => !entry.startsWith(`${id}|`) && !entry.startsWith('day|')), `${id}|${total}|${at}`, `day|${today}`]
