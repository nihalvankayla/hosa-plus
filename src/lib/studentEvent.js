import { SQT1_EVENTS } from '../data/events.js'
import { supabase } from './supabaseClient.js'
import { saveUserDataToAccount } from './userDataSync.js'

// The chosen event is stored on the login itself, so it follows the student to every device.
export function getStudentEvent(user) {
  return SQT1_EVENTS.find((event) => event.id === user?.user_metadata?.hosa_event) || null
}

// A device can hold an old copy of the login, so ask the server before offering a choice.
// Returns true if an event was already chosen (and loads it into this device).
export async function syncChosenEvent() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!getStudentEvent(data.user)) return false
  const { error: refreshError } = await supabase.auth.refreshSession()
  if (refreshError) throw refreshError
  return true
}

export async function chooseEvent(eventId) {
  if (await syncChosenEvent()) return
  const { data, error } = await supabase.auth.updateUser({ data: { hosa_event: eventId } })
  if (error) throw error
  saveUserDataToAccount(data.user.id, { activeEventId: eventId })
}
