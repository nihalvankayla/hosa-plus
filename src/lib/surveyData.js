// Turns pasted survey results into counts, averages, and before-and-after changes.
// Runs on the student's device; nothing is uploaded.
export const MAX_ROWS = 5000

// Reads CSV or cells copied from a spreadsheet (tabs), including quoted commas and line breaks.
export function parseTable(text) {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim()
  if (!clean) return null
  const first = clean.split('\n')[0]
  const mark = first.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ','
  const rows = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i]
    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') { cell += '"'; i += 1 } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"' && cell === '') quoted = true
    else if (char === mark || char === '\n') {
      rows.at(-1).push(cell.trim())
      cell = ''
      if (char === '\n') rows.push([])
    } else cell += char
  }
  rows.at(-1).push(cell.trim())
  const [head, ...body] = rows.filter((row) => row.some(Boolean))
  if (!body.length) return null
  const kept = body.slice(0, MAX_ROWS)
  const used = {}
  return {
    rows: kept.length,
    columns: head.map((name, index) => {
      const base = name || `Column ${index + 1}`
      used[base] = (used[base] || 0) + 1
      const values = kept.map((row) => row[index] ?? '')
      return { name: used[base] > 1 ? `${base} (${used[base]})` : base, values, kind: kindOf(values) }
    }),
  }
}

// Agreement answers count as 1 to 5.
const AGREEMENT = { 'strongly disagree': 1, disagree: 2, neutral: 3, 'neither agree nor disagree': 3, agree: 4, 'strongly agree': 5 }
const toNumber = (value) => {
  const level = AGREEMENT[String(value).trim().toLowerCase()]
  if (level) return level
  const match = String(value).replace(/,(?=\d{3}\b)/g, '').match(/^[$\s]*(-?\d*\.?\d+)\s*%?$/)
  return match ? Number(match[1]) : null
}
function kindOf(values) {
  const filled = values.filter(Boolean)
  if (!filled.length) return 'empty'
  const numbers = filled.map(toNumber).filter((value) => value !== null)
  if (numbers.length / filled.length < 0.9) return new Set(filled.map((value) => value.toLowerCase())).size > Math.max(12, filled.length * 0.5) ? 'text' : 'choice'
  return 'number'
}

// How many people gave each answer. Percentages are of people who answered.
export function countAnswers(column, limit = 8) {
  const counts = new Map()
  column.values.filter(Boolean).forEach((value) => {
    const key = value.toLowerCase()
    counts.set(key, { label: counts.get(key)?.label || value, count: (counts.get(key)?.count || 0) + 1 })
  })
  const answered = [...counts.values()].reduce((sum, item) => sum + item.count, 0)
  let bars = [...counts.values()]
  // Numbered scales keep their order; everything else goes from most to least.
  if (bars.every((bar) => toNumber(bar.label) !== null)) bars.sort((a, b) => toNumber(a.label) - toNumber(b.label))
  else bars.sort((a, b) => b.count - a.count)
  if (bars.length > limit) bars = [...bars.slice(0, limit - 1), { label: 'Other', count: bars.slice(limit - 1).reduce((sum, bar) => sum + bar.count, 0) }]
  return { answered, blank: column.values.length - answered, bars: bars.map((bar) => ({ ...bar, percent: Math.round((bar.count / answered) * 100) })) }
}

export function describeNumbers(column) {
  const list = column.values.map(toNumber).filter((value) => value !== null).sort((a, b) => a - b)
  if (!list.length) return null
  const mean = list.reduce((sum, value) => sum + value, 0) / list.length
  const middle = Math.floor(list.length / 2)
  const spread = list.length > 1 ? Math.sqrt(list.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (list.length - 1)) : 0
  return { n: list.length, mean, median: list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2, min: list[0], max: list.at(-1), spread }
}

// Only people who answered both count, so the comparison is fair.
export function compareBeforeAfter(before, after) {
  const pairs = before.values.map((value, index) => [toNumber(value), toNumber(after.values[index])]).filter(([a, b]) => a !== null && b !== null)
  if (!pairs.length) return null
  const mean = (at) => pairs.reduce((sum, pair) => sum + pair[at], 0) / pairs.length
  const [from, to] = [mean(0), mean(1)]
  return { n: pairs.length, from, to, change: to - from, percent: from ? ((to - from) / Math.abs(from)) * 100 : null, up: pairs.filter(([a, b]) => b > a).length, down: pairs.filter(([a, b]) => b < a).length }
}

// Percent of people who gave one answer, such as "Yes" or the right answer to a quiz question.
export function percentAnswering(column, answer) {
  const answered = column.values.filter(Boolean)
  const same = answered.filter((value) => value.toLowerCase() === answer.toLowerCase())
  return { n: answered.length, percent: answered.length ? (same.length / answered.length) * 100 : 0 }
}

export function averageByGroup(groups, numbers, limit = 8) {
  const byGroup = new Map()
  groups.values.forEach((group, index) => {
    const value = toNumber(numbers.values[index])
    if (!group || value === null) return
    const key = group.toLowerCase()
    const found = byGroup.get(key) || { label: group, total: 0, n: 0 }
    byGroup.set(key, { ...found, total: found.total + value, n: found.n + 1 })
  })
  return [...byGroup.values()].map(({ label, total, n }) => ({ label, n, value: total / n })).sort((a, b) => b.n - a.n).slice(0, limit).sort((a, b) => b.value - a.value)
}

export const tidy = (value) => (Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 1 }))

// Honest limits to print next to a chart or say out loud to judges.
export function cautions({ n, comparing = false, groups = null }) {
  const list = []
  if (n < 30) list.push(`Only ${n} ${n === 1 ? 'person' : 'people'} answered. Call it a small sample, and don't say "most students".`)
  if (groups?.some((group) => group.n < 5)) list.push('At least one group has fewer than 5 people, so its average can swing on one answer.')
  if (comparing) list.push('A change after your event does not prove your event caused it. Say scores "rose after", not "rose because of".')
  list.push('If you surveyed people who were easy to reach, say so. They may not represent everyone.')
  return list
}
