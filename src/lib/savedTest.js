// A test in progress is kept on this device, so a refresh or a closed tab doesn't lose it.
const keyFor = (userId, eventId) => `hosa-plus:test:${userId}:${eventId}`

export function readTest(userId, eventId) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(userId, eventId)))
    return Array.isArray(saved?.questions) && saved.questions.length && saved.answers ? saved : null
  } catch {
    return null
  }
}
export function writeTest(userId, eventId, test) {
  try {
    localStorage.setItem(keyFor(userId, eventId), JSON.stringify(test))
  } catch {
    // Storage full or blocked: the test still works until the page closes.
  }
}
export function clearTest(userId, eventId) {
  try {
    localStorage.removeItem(keyFor(userId, eventId))
  } catch {
    // Nothing was saved.
  }
}
