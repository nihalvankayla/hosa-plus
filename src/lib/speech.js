// Works out how a speech sounded from its loudness, measured many times a second.
// Everything runs on the student's device.

export const STEP_MS = 100
const LONG_PAUSE_MS = 1500
const GOOD_PACE = [120, 160] // words a minute that listeners follow easily

export const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0)

// levels: loudness from 0 to 1 every STEP_MS. words: words spoken, if known.
export function analyzeSpeech(levels, { words = 0, limitSeconds = null } = {}) {
  const seconds = (levels.length * STEP_MS) / 1000
  const sorted = [...levels].sort((a, b) => a - b)
  const at = (share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] || 0
  const room = at(0.05)
  const loud = at(0.9)
  // Speech is anything clearly above the room's own noise.
  // The cap handles someone who never stops talking, when even the quietest moments are speech.
  const cutoff = Math.min(Math.max(room * 1.6, room + (loud - room) * 0.15, 0.004), loud * 0.45)
  const heard = loud > 0.01 && (loud > room * 1.8 || loud > 0.05)
  const talking = levels.map((level) => heard && level >= cutoff)

  const pauses = []
  const first = talking.indexOf(true)
  const last = talking.lastIndexOf(true)
  for (let i = first, from = -1; i >= 0 && i <= last; i += 1) {
    if (!talking[i] && from < 0) from = i
    if (talking[i] && from >= 0) {
      if ((i - from) * STEP_MS >= LONG_PAUSE_MS) pauses.push({ at: (from * STEP_MS) / 1000, seconds: ((i - from) * STEP_MS) / 1000 })
      from = -1
    }
  }

  // Stretches where the voice drops well below its usual loudness.
  const usual = average(levels.filter((_, i) => talking[i]))
  const span = Math.round(4000 / STEP_MS)
  const quiet = []
  for (let i = Math.max(first, 0); i + span <= last; i += span) {
    const part = levels.slice(i, i + span).filter((_, j) => talking[i + j])
    if (part.length > span * 0.4 && average(part) < usual * 0.55) quiet.push((i * STEP_MS) / 1000)
  }

  const spoken = levels.filter((_, i) => talking[i])
  const spread = usual ? Math.sqrt(average(spoken.map((level) => (level - usual) ** 2))) / usual : 0
  const pace = words && seconds > 5 ? Math.round(words / (seconds / 60)) : null
  return { seconds, heard, pauses, quiet, pace, variety: spread, over: limitSeconds ? seconds - limitSeconds : null, startDelay: first > 0 ? (first * STEP_MS) / 1000 : 0 }
}

const average = (list) => (list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0)

// Turns the numbers into plain advice: { good, text, at }, with `at` in seconds when it points to a moment.
export function adviceFor(report, { limitSeconds = null } = {}) {
  if (!report.heard) return [{ good: false, text: "We couldn't hear you clearly. Move closer to the microphone and try again." }]
  const tips = []
  if (limitSeconds) {
    const share = report.seconds / limitSeconds
    if (share > 1) tips.push({ good: false, text: `You went ${Math.round(report.over)} seconds over. Judges stop you at the limit, so your closing would be lost.`, at: limitSeconds })
    else if (share < 0.75) tips.push({ good: false, text: `You used ${Math.round(share * 100)}% of your time. Add an example or story.` })
    else tips.push({ good: true, text: `Good use of time: ${Math.round(share * 100)}% of the limit.` })
  }
  if (report.pace) {
    if (report.pace > GOOD_PACE[1]) tips.push({ good: false, text: `About ${report.pace} words a minute is fast. Slow down on your key lines.` })
    else if (report.pace < GOOD_PACE[0]) tips.push({ good: false, text: `About ${report.pace} words a minute is slow. Shorten your pauses or add detail.` })
    else tips.push({ good: true, text: `About ${report.pace} words a minute is easy to follow.` })
  }
  const longest = [...report.pauses].sort((a, b) => b.seconds - a.seconds)[0]
  if (longest && longest.seconds >= 3) tips.push({ good: false, text: `A ${longest.seconds.toFixed(1)}-second gap. If you lost your place, practice that part three times.`, at: longest.at })
  if (report.pauses.length === 0 && report.seconds > 45) tips.push({ good: false, text: 'No clear pauses. Stop for two seconds after your most important line.' })
  else if (report.pauses.length > 0 && !(longest.seconds >= 3)) tips.push({ good: true, text: `${report.pauses.length} clear ${report.pauses.length === 1 ? 'pause' : 'pauses'}. Pauses make you sound confident.` })
  if (report.quiet.length) tips.push({ good: false, text: 'Your voice dropped here. Keep the ends of sentences as loud as the start.', at: report.quiet[0] })
  if (report.variety < 0.28) tips.push({ good: false, text: 'Your volume stayed almost flat. Get quieter for serious lines and louder for big ones.' })
  else tips.push({ good: true, text: 'Your volume rises and falls, which keeps listeners interested.' })
  return tips
}

const FILLERS = ['like', 'you know', 'basically', 'actually', 'kind of', 'sort of', 'literally', 'i mean', 'so yeah']

// Counts filler phrases in a transcript. Speech-to-text usually removes "um", so we don't claim to count it.
export function findFillers(transcript) {
  const text = ` ${transcript.toLowerCase().replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ')} `
  return FILLERS.map((phrase) => [phrase, text.split(` ${phrase} `).length - 1]).filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1])
}

// Lines of the script the student skipped or changed a lot.
export function skippedLines(script, transcript) {
  const said = new Set(wordsOf(transcript))
  return script.split(/(?<=[.!?])\s+|\n+/).map((line) => line.trim()).filter((line) => {
    const words = wordsOf(line).filter((word) => word.length > 3)
    return words.length >= 3 && words.filter((word) => said.has(word)).length / words.length < 0.4
  })
}
const wordsOf = (text) => text.toLowerCase().match(/[a-z']+/g) || []

// "Redefine the standard." -> "R____ t__ s____." for memorizing.
export const firstLetters = (text) => text.replace(/[A-Za-z][A-Za-z'’]*/g, (word) => word[0] + '_'.repeat(Math.min(word.length - 1, 6)))

// Shrinks the loudness list to a fixed number of bars, marking pauses and quiet spots.
export function toBars(levels, report, count = 120) {
  const size = Math.max(1, levels.length / count)
  const top = Math.max(...levels, 0.01)
  return Array.from({ length: Math.min(count, levels.length) }, (_, i) => {
    const part = levels.slice(Math.floor(i * size), Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)))
    const at = (i * size * STEP_MS) / 1000
    const inPause = report.pauses.some((pause) => at >= pause.at && at < pause.at + pause.seconds)
    const isQuiet = report.quiet.some((start) => at >= start && at < start + 4)
    return { height: Math.max(0.04, Math.max(...part) / top), at, kind: inPause ? 'pause' : isQuiet ? 'quiet' : '' }
  })
}
