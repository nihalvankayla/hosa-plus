// Makes a calendar file that iPhone, Google, and Outlook calendars can open. Times have no time
// zone on purpose, so "4 PM" means 4 PM wherever the phone is.
const escape = (text) => String(text).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
const pad = (n) => String(n).padStart(2, '0')
const stamp = (date, time) => `${date.replaceAll('-', '')}T${time.replace(':', '')}00`

// Calendar files limit lines to 75 bytes, and longer ones continue after a space.
function fold(line) {
  const parts = []
  let part = ''
  let size = 0
  for (const char of line) {
    const bytes = new TextEncoder().encode(char).length
    if (size + bytes > (parts.length ? 74 : 75)) { parts.push(part); part = ''; size = 0 }
    part += char
    size += bytes
  }
  return [...parts, part].join('\r\n ')
}
function endTime(time, minutes) {
  const total = Math.min(23 * 60 + 59, Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

// items: { id, title, note, date, time, minutes, until, days }. No time makes an all-day entry.
// `until` repeats it through that date, on `days` such as ['MO', 'WE'] or every day.
export function makeCalendar(name, items, now = new Date()) {
  const made = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HOSA Plus//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escape(name)}`]
  items.forEach(({ id, title, note, date, time, minutes = 15, until, days }) => {
    lines.push('BEGIN:VEVENT', `UID:${id}@hosa-plus`, `DTSTAMP:${made}`, `SUMMARY:${escape(title)}`)
    if (time) lines.push(`DTSTART:${stamp(date, time)}`, `DTEND:${stamp(date, endTime(time, minutes))}`)
    else lines.push(`DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`)
    if (until) lines.push(`RRULE:FREQ=${days ? `WEEKLY;BYDAY=${days.join(',')}` : 'DAILY'};UNTIL=${time ? stamp(until, '23:59') : until.replaceAll('-', '')}`)
    if (note) lines.push(`DESCRIPTION:${escape(note)}`)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(title)}`, `TRIGGER:${time ? 'PT0S' : '-PT6H'}`, 'END:VALARM', 'END:VEVENT')
  })
  return `${[...lines, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`
}
