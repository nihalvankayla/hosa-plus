// Small helpers for made-up practice problems. `rand` can be replaced in tests.
export const int = (rand, min, max) => min + Math.floor(rand() * (max - min + 1))
export const pick = (rand, list) => list[Math.floor(rand() * list.length)]
export const sample = (rand, list, count) => {
  const copy = [...list]
  return Array.from({ length: Math.min(count, copy.length) }, () => copy.splice(Math.floor(rand() * copy.length), 1)[0])
}
// A repeatable random source for tests.
export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}
export const round = (value, places = 0) => Number(`${Math.round(Number(`${value}e${places}`))}e-${places}`)
