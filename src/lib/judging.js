import { loadSheets } from '../data/sheets.js'
import { call } from './chapterApi.js'

// A ticket is what the judge gets back: whose performance, and which sheet to load.
export async function openTicket(name, args) {
  const ticket = await call(name, args)
  const sheet = (await loadSheets(ticket.event_id)).find((item) => item.id === ticket.sheet_id)
  if (!sheet) throw Object.assign(new Error('missing sheet'), { shown: 'That score sheet could not be found. Refresh the page and try again.' })
  return { ...ticket, sheet }
}
