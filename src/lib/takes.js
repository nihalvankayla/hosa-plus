// Speech recordings stay in this browser's own storage and are never uploaded.
const KEEP = 6

function open(mode) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hosa-plus-takes', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('takes', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const transaction = request.result.transaction('takes', mode)
      transaction.oncomplete = () => request.result.close()
      resolve(transaction.objectStore('takes'))
    }
  })
}
const finish = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
  request.transaction.onabort = () => reject(request.transaction.error)
})

// A take: { id, user, at, title, limitSeconds, blob, levels, report, words, transcript }
export async function listTakes(user) {
  const rows = await finish((await open('readonly')).getAll())
  return rows.filter((take) => take.user === user).sort((a, b) => b.at.localeCompare(a.at))
}
export async function deleteTake(id) { return finish((await open('readwrite')).delete(id)) }
export async function saveTake(take) {
  await finish((await open('readwrite')).put(take))
  const old = (await listTakes(take.user)).slice(KEEP)
  for (const item of old) await deleteTake(item.id)
}
