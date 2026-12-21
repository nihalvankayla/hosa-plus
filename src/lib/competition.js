// Update this once a year. Dates are YYYY-MM-DD.
export const COMPETITION = {
  start: '2027-03-04',
  end: '2027-03-06',
  dateLabel: 'March 4–6, 2027',
}

const DAY_MS = 86400000

// Returns the countdown as a number and caption for the dashboard card, plus a short sidebar label.
export function getCompetitionCountdown(now = new Date()) {
  // Compare calendar days in the student's own time zone.
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((Date.parse(COMPETITION.start) - today) / DAY_MS)

  if (days > 0) return { value: String(days), unit: days === 1 ? 'day remaining' : 'days remaining', chip: `STATES ${days}D` }
  if (today <= Date.parse(COMPETITION.end)) return { value: 'Now', unit: 'good luck!', chip: 'STATES NOW' }
  return { value: 'Done', unit: 'see you next year', chip: 'STATES DONE' }
}
