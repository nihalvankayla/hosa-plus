const unreadable = () => Object.assign(new Error('The AI sent an answer the app could not read. Please try again.'), { readable: true })

// AI models often wrap JSON in extra text or code fences. Finds and reads the list inside.
export function parseList(text) {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  if (start < 0 || end < start) throw unreadable()
  try {
    return JSON.parse(text.slice(start, end + 1).replace(/,\s*([\]}])/g, '$1'))
  } catch {
    throw unreadable()
  }
}

// Keeps only usable questions, and accepts answers given as a letter such as "B".
export function cleanQuestions(items, limit) {
  if (!Array.isArray(items)) return []
  return items.map((item) => {
    const options = Array.isArray(item?.options) ? item.options.map((option) => String(option).replace(/^[A-D][.)]\s+/, '').trim()) : []
    const raw = String(item?.answer ?? '').trim()
    const letter = raw.match(/^([A-D])(?:[.)].*)?$/s)
    const answer = options.includes(raw) ? raw : options.find((option) => option === raw.replace(/^[A-D][.)]\s+/, '')) || (letter && options['ABCD'.indexOf(letter[1])]) || ''
    return { question: String(item?.question || '').trim(), options, answer, explanation: String(item?.explanation || '').trim() }
  }).filter((item) => item.question && item.options.length === 4 && new Set(item.options).size === 4 && item.answer).slice(0, limit)
}

export function cleanCards(items, limit) {
  if (!Array.isArray(items)) return []
  const seen = new Set()
  return items
    .map((item) => ({ term: String(item?.term || '').trim().slice(0, 120), definition: String(item?.definition || '').trim().slice(0, 600) }))
    .filter(({ term, definition }) => term && definition && !seen.has(term.toLowerCase()) && seen.add(term.toLowerCase()))
    .slice(0, limit)
}
