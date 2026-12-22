// Lays out typed pages the way Word does: Arial 12, double-spaced, 1 inch margins on letter paper.
// Sizes are in CSS pixels (96 per inch).
export const PAGE = { width: 624, lines: 23, lineHeight: 36.8, indent: 48 }

export const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0)

// "# Heading", "- bullet", "[photo: caption]", and everything else is a paragraph.
export function toBlocks(text) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    if (/^#+\s/.test(line)) return { kind: 'heading', text: line.replace(/^#+\s*/, '') }
    if (/^[-•*]\s/.test(line)) return { kind: 'bullet', text: line.slice(1).trim() }
    const photo = line.match(/^\[photo:?\s*(.*)\]$/i)
    return photo ? { kind: 'photo', text: photo[1] || 'Photo' } : { kind: 'text', text: line }
  })
}

const PHOTO_LINES = 10

// measure(text, bold) gives the width of the text. Returns pages of lines.
export function paginate(blocks, measure) {
  const pages = [[]]
  const room = () => PAGE.lines - pages.at(-1).reduce((sum, line) => sum + (line.tall || 1), 0)
  const add = (line) => {
    if (room() < (line.tall || 1)) pages.push([])
    pages.at(-1).push(line)
  }
  blocks.forEach((block) => {
    if (block.kind === 'photo') { add({ ...block, tall: PHOTO_LINES }); return }
    const bold = block.kind === 'heading'
    // A heading never sits alone at the bottom of a page.
    if (bold && room() < 2) pages.push([])
    const left = block.kind === 'bullet' ? PAGE.indent : 0
    wrap(block.text, (first) => PAGE.width - left - (first && block.kind === 'text' ? PAGE.indent : 0), (part) => measure(part, bold))
      .forEach((text, index) => add({ kind: block.kind, text, first: index === 0 }))
  })
  return pages.filter((page) => page.length)
}

function wrap(text, widthOf, measure) {
  const lines = []
  let line = ''
  const push = () => { lines.push(line); line = '' }
  text.split(/\s+/).forEach((word) => {
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= widthOf(!lines.length)) { line = next; return }
    if (line) push()
    // Long links are cut to fit.
    while (measure(word) > widthOf(!lines.length)) {
      let cut = word.length - 1
      while (cut > 1 && measure(word.slice(0, cut)) > widthOf(!lines.length)) cut -= 1
      line = word.slice(0, cut)
      word = word.slice(cut)
      push()
    }
    line = word
  })
  if (line) push()
  return lines
}

export const splitSlides = (text) => text.split(/^\s*-{3,}\s*$/m).map((slide) => slide.trim()).filter(Boolean)
