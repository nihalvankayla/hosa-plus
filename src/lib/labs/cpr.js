// Turns taps or phone movement into a compression rate.
export const TARGET = [100, 120]

export function rateOf(times, now, windowMs = 6000) {
  const recent = times.filter((time) => now - time <= windowMs)
  if (recent.length < 4) return null
  const span = recent.at(-1) - recent[0]
  return span > 0 ? Math.round(((recent.length - 1) * 60000) / span) : null
}

export const zoneOf = (rate) => (rate === null ? 'none' : rate < TARGET[0] ? 'slow' : rate > TARGET[1] ? 'fast' : 'good')

// Watches acceleration and reports each push. One push = one big swing up then back.
export function createPushDetector({ threshold = 3, minGapMs = 280 } = {}) {
  let slow = null
  let armed = true
  let last = -Infinity
  return (strength, time) => {
    // `slow` follows gravity and drift, so only quick movement is left.
    slow = slow === null ? strength : slow * 0.9 + strength * 0.1
    const swing = strength - slow
    if (armed && swing > threshold && time - last >= minGapMs) {
      armed = false
      last = time
      return true
    }
    if (swing < threshold * 0.2) armed = true
    return false
  }
}

// Score for a finished set: share of time in the target zone, and the longest stop.
export function summarize(times, startedAt, endedAt) {
  const gaps = times.slice(1).map((time, index) => time - times[index])
  const total = Math.max(1, endedAt - startedAt)
  const good = gaps.filter((gap) => gap >= 60000 / 122 && gap <= 60000 / 98).reduce((sum, gap) => sum + gap, 0)
  const pauses = [times[0] === undefined ? total : times[0] - startedAt, ...gaps, times.length ? endedAt - times.at(-1) : 0]
  const moving = gaps.filter((gap) => gap < 2000)
  return {
    count: times.length,
    average: moving.length ? Math.round(60000 / (moving.reduce((sum, gap) => sum + gap, 0) / moving.length)) : null,
    inZone: Math.round((good / total) * 100),
    longestPause: Math.round(Math.max(...pauses) / 100) / 10,
  }
}
