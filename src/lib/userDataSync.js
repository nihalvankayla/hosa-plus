import { supabase } from './supabaseClient.js'

// A student's saved data lives as JSON in profiles.name. Every write reads the latest
// copy first and changes only its own part. Writes run one at a time so that, say,
// saving a chat can't undo study progress saved a moment earlier.
let queue = Promise.resolve()

// change(current) returns the new data, or undefined to leave it as is.
export function updateProfileData(userId, change) {
  const task = queue.then(async () => {
    const { data: row, error } = await supabase.from('profiles').select('name').eq('id', userId).maybeSingle()
    // Never write after a failed read: that would replace saved data with an empty copy.
    if (error) throw error

    const next = change(parseProfile(row?.name))
    if (!next) return
    delete next.sources // left over from an old version

    const name = JSON.stringify(next)
    const { error: saveError } = row
      ? await supabase.from('profiles').update({ name }).eq('id', userId)
      : await supabase.from('profiles').insert({ id: userId, name })
    if (saveError) throw saveError
  })
  queue = task.catch(() => {})
  return task
}

export async function readProfileData(userId) {
  const { data: row, error } = await supabase.from('profiles').select('name').eq('id', userId).maybeSingle()
  if (error) throw error
  return parseProfile(row?.name)
}

function parseProfile(name) {
  if (!name) return {}
  try {
    const parsed = JSON.parse(name)
    if (parsed && typeof parsed === 'object') return parsed
  } catch {
    // Not JSON: an older profile that held just the student's name.
  }
  return { fullName: String(name) }
}

// Saves only the fields given, e.g. { chatHistory } or { plannerTasks }.
export async function saveUserDataToAccount(userId, fields) {
  if (!userId) return
  try {
    await updateProfileData(userId, (current) => ({ ...current, ...fields, lastActive: new Date().toISOString() }))
  } catch (error) {
    console.error('Could not save to your account:', error)
  }
}

export async function loadUserDataFromAccount(userId) {
  if (!userId) return null
  try {
    return await readProfileData(userId)
  } catch (error) {
    console.error('Could not load from your account:', error)
    return null
  }
}
