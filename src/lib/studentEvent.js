import { SQT1_EVENTS } from '../data/events.js'
import { supabase } from './supabaseClient.js'

// The database lets a student add their event once and never change it (see
// supabase/migrations). Officers can reset it from the Officers page.
const cacheKey = (userId) => `hosa-plus:account:${userId}`
const findEvent = (id) => SQT1_EVENTS.find((event) => event.id === id) || null

// Returns { event, officer }. event is null if none is chosen yet.
export async function loadAccount(userId) {
  try {
    const [chosen, officer] = await Promise.all([
      supabase.from('student_events').select('event_id').eq('user_id', userId).maybeSingle(),
      supabase.from('officers').select('is_lead').eq('user_id', userId).maybeSingle(),
    ])
    if (chosen.error) throw chosen.error
    if (officer.error) throw officer.error
    const account = { eventId: chosen.data?.event_id || null, officer: officer.data }
    localStorage.setItem(cacheKey(userId), JSON.stringify(account))
    return { event: findEvent(account.eventId), officer: account.officer }
  } catch (error) {
    // Offline or the database is down: use what this device saw last, so studying still works.
    const saved = JSON.parse(localStorage.getItem(cacheKey(userId)) || 'null')
    if (findEvent(saved?.eventId)) return { event: findEvent(saved.eventId), officer: saved.officer }
    throw error
  }
}

export async function chooseEvent(userId, eventId) {
  const { error } = await supabase.from('student_events').insert({ user_id: userId, event_id: eventId })
  // 23505: already chosen, perhaps on another device. Loading the account again picks it up.
  if (error && error.code !== '23505') throw error
}
