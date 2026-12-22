import { countWords, PAGE, paginate, splitSlides, toBlocks } from './paginate.js'

export const options = (section) => section[3] || {}
export const readTitle = (body) => { try { return JSON.parse(body) || {} } catch { return {} } }
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const plural = (count, word) => `${count.toLocaleString()} ${count === 1 ? word : word === 'person' ? 'people' : `${word}s`}`

// "[activities]" in a section turns into the team's own activity log, oldest first.
export const activityLines = (log) => [...log].sort((a, b) => a.happened.localeCompare(b.happened)).map((entry) => {
  const facts = [Number(entry.hours) > 0 && plural(Number(entry.hours), 'hour'), entry.people > 0 && plural(entry.people, 'person')].filter(Boolean).join(', ')
  return `- ${day(entry.happened)}: ${entry.title}${facts ? ` (${facts})` : ''}`
})
export const fillIn = (body, log) => body.split('\n').flatMap((line) => (/^\s*\[activities\]\s*$/i.test(line) ? activityLines(log) : [line])).join('\n')

const words = (text) => text.replace(/^\s*(\[.*\]|-{3,})\s*$/gm, '')
export const hasText = (section, body = '') => {
  const { kind, fields } = options(section)
  if (kind === 'title') { const filled = readTitle(body); return fields.every((field) => filled[field]?.trim()) }
  if (kind === 'outside') return Number(body) > 0
  return countWords(words(body)) >= (kind === 'refs' || section[0] === 'thanks' || section[0] === 'photo' ? 3 : 15) || /\[activities\]/i.test(body)
}

// Everything the app can check by itself. measure(text, bold) gives a text width in pixels.
export function checkPortfolio(spec, sections, log, measure) {
  const body = (key) => sections[key]?.body || ''
  const items = []
  const counts = {}
  const blocks = []
  let pages = 0
  const references = { pages: 0, layout: [] }
  spec.sections.forEach((section) => {
    const [key, name] = section
    const { kind, max, plain } = options(section)
    const text = fillIn(body(key), log)
    const filled = hasText(section, body(key))
    items.push({ key, ok: filled, text: kind === 'title' ? 'Title page has every required item' : kind === 'outside' ? `${name} are counted` : `${name} is written`.replace(/(s) is written$/, '$1 are written') })
    if (spec.format === 'pages') {
      if (kind === 'title') { pages += 1; return }
      if (kind === 'outside') { pages += Number(body(key)) || 0; return }
      if (!text.trim()) return
      const mine = [...(plain ? [] : [{ kind: 'heading', text: name }]), ...toBlocks(text)]
      if (kind === 'refs') { references.layout = paginate(mine, measure); references.pages = references.layout.length; return }
      blocks.push(...mine)
      if (max) {
        counts[key] = paginate(mine, measure).length
        items.push({ key, ok: counts[key] <= max, text: `${name}: ${counts[key]} of ${max} pages` })
      }
    } else if (spec.format === 'slides') {
      const slides = kind === 'title' ? 1 : splitSlides(text).length
      counts[key] = slides
      if (kind !== 'refs') pages += slides
      if (max && kind !== 'title' && filled) items.push({ key, ok: slides <= max, text: `${name}: ${plural(slides, 'slide')}, ${max} allowed` })
    } else if (spec.format === 'poster') {
      counts[key] = countWords(text)
      if (filled) items.push({ key, ok: counts[key] <= max, text: `${name}: ${counts[key]} of ${max} words` })
    }
  })
  const layout = paginate(blocks, measure)
  pages += layout.length
  if (spec.limit) items.unshift({ ok: pages <= spec.limit, text: `${pages} of ${spec.limit} ${spec.format} used, not counting references` })
  const early = log.filter((entry) => entry.happened < '2026-07-01').length
  if (spec.format === 'poster' && early) items.push({ ok: false, text: `${early} logged ${early === 1 ? 'activity is' : 'activities are'} from before July 1, 2026, which is too early for research` })
  return { items, counts, pages, layout, references, done: spec.sections.filter((section) => hasText(section, body(section[0]))).length }
}

let canvas
// Real Arial widths, so page counts match Word.
export function measureArial(text, bold) {
  canvas ||= document.createElement('canvas').getContext('2d')
  canvas.font = `${bold ? '700' : '400'} 16px Arial, Helvetica, "Liberation Sans", Arimo, sans-serif`
  return canvas.measureText(text).width
}
export { PAGE }
