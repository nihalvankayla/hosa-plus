import { PASSING } from '../data/sheets.js'

// items: [[text, possible, given]], as saved with each judging.
export const percentOf = ({ total, possible }) => (possible ? Math.round((total / possible) * 100) : 0)

// The items that cost the most points, biggest first.
export const lostPoints = (items) => items
  .map(([text, possible, given]) => ({ text, possible, given, lost: possible - given }))
  .filter((item) => item.lost > 0)
  .sort((a, b) => b.lost - a.lost)

// Finished attempts at one sheet, oldest first, for a progress line.
export const attemptsAt = (judgings, sheetId) => judgings.filter((item) => item.done && item.sheet_id === sheetId).sort((a, b) => a.at.localeCompare(b.at))

export const passes = (judging) => judging.total / judging.possible >= PASSING
