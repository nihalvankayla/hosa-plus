// Draws a finished chart as a picture for posters and slides, on a white background.
// Two series at most: blue for the first, orange for the second. All text stays dark.
const INK = '#191919'
const SOFT = '#5c5c5c'
const SERIES = ['#257de0', '#f47230']
const FONT = '"DM Sans", Arial, sans-serif'

export function drawBars(canvas, { title, note, bars, unit = '', series = null }) {
  const width = 1600
  const row = 92
  const top = 150 + (series ? 50 : 0)
  const height = top + bars.length * row + 90
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#ffffff'
  pen.fillRect(0, 0, width, height)
  pen.textBaseline = 'middle'
  pen.fillStyle = INK
  pen.font = `600 46px ${FONT}`
  fit(pen, title, 60, 70, width - 120)
  if (series) {
    let x = 60
    pen.font = `500 28px ${FONT}`
    series.forEach((name, index) => {
      pen.fillStyle = SERIES[index]
      round(pen, x, 128, 26, 26, 5)
      pen.fillStyle = INK
      pen.fillText(name, x + 38, 142)
      x += 38 + pen.measureText(name).width + 50
    })
  }
  const labels = 430
  const room = width - labels - 60 - 190
  const most = Math.max(...bars.flatMap((bar) => bar.values), 1e-9)
  bars.forEach((bar, index) => {
    const y = top + index * row
    pen.fillStyle = INK
    pen.font = `500 30px ${FONT}`
    pen.textAlign = 'right'
    const [one, two] = twoLines(pen, bar.label, labels - 80)
    if (two) { fit(pen, one, labels - 20, y + row / 2 - 24, labels - 80, true); fit(pen, two, labels - 20, y + row / 2 + 12, labels - 80, true) } else fit(pen, one, labels - 20, y + row / 2 - 6, labels - 80, true)
    pen.textAlign = 'left'
    const tall = bar.values.length > 1 ? 32 : 46
    const start = y + row / 2 - 6 - (tall * bar.values.length + 3 * (bar.values.length - 1)) / 2
    bar.values.forEach((value, at) => {
      const long = Math.max(4, (Math.max(0, value) / most) * room)
      pen.fillStyle = SERIES[at]
      round(pen, labels, start + at * (tall + 3), long, tall, 6)
      pen.fillStyle = INK
      pen.font = `600 ${bar.values.length > 1 ? 26 : 30}px ${FONT}`
      pen.fillText(bar.texts[at] + unit, labels + long + 14, start + at * (tall + 3) + tall / 2 + 1)
    })
  })
  pen.strokeStyle = '#c9c9c9'
  pen.lineWidth = 2
  pen.beginPath()
  pen.moveTo(labels, top - 6)
  pen.lineTo(labels, top + bars.length * row - 6)
  pen.stroke()
  pen.fillStyle = SOFT
  pen.font = `400 26px ${FONT}`
  fit(pen, note, 60, height - 44, width - 120)
}

function twoLines(pen, text, room) {
  if (pen.measureText(text).width <= room) return [text]
  const words = text.split(' ')
  let count = words.length - 1
  while (count > 1 && pen.measureText(words.slice(0, count).join(' ')).width > room) count -= 1
  return [words.slice(0, count).join(' '), words.slice(count).join(' ')]
}

function fit(pen, text, x, y, room, isRight) {
  let shown = text
  while (shown.length > 4 && pen.measureText(shown).width > room) shown = `${shown.slice(0, -2).trimEnd()}…`
  if (shown !== text) shown = shown.replace(/…+/, '…')
  pen.textAlign = isRight ? 'right' : 'left'
  pen.fillText(shown, x, y)
}

// Square at the baseline, rounded at the data end.
function round(pen, x, y, width, height, radius) {
  pen.beginPath()
  pen.roundRect(x, y, width, height, [0, Math.min(radius, width), Math.min(radius, width), 0])
  pen.fill()
}

export function downloadCanvas(canvas, name) {
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob)
    Object.assign(document.createElement('a'), { href: url, download: `${name.replace(/[^\w -]+/g, '').trim().slice(0, 60) || 'chart'}.png` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
}
