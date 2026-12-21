// Study sources stay in this browser's database (IndexedDB), which can hold whole textbooks.
// Only the few passages that match a question are sent to the AI, which keeps answers
// on topic and works within the limits of free models.
const STORE = 'sources'
const PASSAGE = 900
const COMMON = new Set('about after also and are because been before being between both but can could did does each explain for from give had has have help her his how into its just know like make many more most much not one only other our out over quiz should some such summarize tell than that the their them then there these they this those through under use using very was way were what when where which while who why will with would you your'.split(' '))

function openStore(mode) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hosa-plus', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('user', 'user')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const transaction = request.result.transaction(STORE, mode)
      transaction.oncomplete = () => request.result.close()
      resolve(transaction.objectStore(STORE))
    }
  })
}

const finish = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
  request.transaction.onabort = () => reject(request.transaction.error)
})

// A source: { id, user, title, kind: 'pdf' | 'notes' | 'ai', pages: [text], active, addedAt }
export async function listSources(user) {
  const store = await openStore('readonly')
  const rows = await finish(store.index('user').getAll(user))
  return rows.sort((a, b) => a.addedAt.localeCompare(b.addedAt))
}
export async function putSource(source) { return finish((await openStore('readwrite')).put(source)) }
export async function deleteSource(id) { return finish((await openStore('readwrite')).delete(id)) }

const wordsIn = (text) => (text.toLowerCase().match(/[a-z0-9]{3,}/g) || []).map((word) => (word.length > 4 ? word.replace(/(es|s)$/, '') : word))

// Picks the passages that best match the question, or an even spread when nothing matches.
export function findPassages(sources, query, limit = 9000) {
  const passages = sources.flatMap((source) => source.pages.flatMap((page, index) => splitPage(page).map((text) => ({
    text, label: source.kind === 'pdf' ? `${source.title}, page ${index + 1}` : source.title,
  }))))
  if (!passages.length) return []

  const terms = [...new Set(wordsIn(query).filter((word) => !COMMON.has(word)))]
  let ranked = []
  if (terms.length) {
    const found = passages.map(({ text }) => {
      const counts = new Map()
      wordsIn(text).forEach((word) => counts.set(word, (counts.get(word) || 0) + 1))
      return counts
    })
    // Rare words say more about the topic than common ones.
    const weight = Object.fromEntries(terms.map((term) => [term, Math.log(1 + passages.length / (1 + found.filter((counts) => counts.has(term)).length))]))
    ranked = passages
      .map((passage, i) => ({ passage, order: i, score: terms.reduce((sum, term) => sum + weight[term] * Math.min(3, found[i].get(term) || 0) ** 0.5, 0) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
  }
  if (!ranked.length) {
    const wanted = Math.min(passages.length, Math.floor(limit / PASSAGE))
    ranked = Array.from({ length: wanted }, (_, i) => {
      const order = Math.floor((i * passages.length) / wanted)
      return { passage: passages[order], order }
    })
  }

  const picked = []
  let size = 0
  for (const item of ranked) {
    if (size + item.passage.text.length > limit) break
    size += item.passage.text.length
    picked.push(item)
  }
  return picked.sort((a, b) => a.order - b.order).map((item) => item.passage)
}

function splitPage(page) {
  const parts = []
  let rest = page.trim()
  while (rest.length > PASSAGE) {
    const cut = Math.max(rest.lastIndexOf('\n', PASSAGE), rest.lastIndexOf('. ', PASSAGE) + 1)
    const at = cut > PASSAGE / 2 ? cut : PASSAGE
    parts.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  if (rest) parts.push(rest)
  return parts
}
