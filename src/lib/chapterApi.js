import { supabase } from './supabaseClient.js'

// Calls one of the chapter's database functions (see supabase/migrations). Those functions
// decide what each person may see or change.
export async function call(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw error
  return data
}

// The app can be newer than the database for a while after an update.
export const isNotReady = (error) => error?.code === 'PGRST202' || error?.code === '42883'

const MESSAGES = {
  wrong_code: "That code isn't right. Check it and try again.",
  too_many_tries: 'Too many tries today. Ask an officer to help, or try again tomorrow.',
  no_event: 'Choose your event first.',
  own_code: "That's your own code. Type the other person's.",
  not_waiting: 'They need to open Judge Mode and press "Get a judge" first.',
  different_event: 'That person is in a different event, so you can\'t be on a team together.',
  already_together: "You're already on a team together.",
  other_team: "They're already on another team. One of you has to leave your team first.",
  team_full: 'That team is full.',
  has_judge: 'Someone else is already judging them.',
  not_judge: "You're not the judge for this one.",
  already_scored: 'This one has already been scored.',
  slot_taken: 'Someone just took that slot. Pick another.',
  slot_empty: 'No one has signed up for that slot.',
  one_slot: 'You already have a slot. Leave it first to pick another.',
  judging_this: "You're judging that slot, so you can't perform in it.",
  mock_over: 'That mock competition is over.',
  bad_schedule: 'Check the number of slots, rooms, and minutes.',
  past_midnight: 'That schedule runs past midnight. Use fewer slots or start earlier.',
  busy: 'A teammate is editing that right now. Try again in a few minutes.',
  too_many: "You've reached the limit for this. Delete something first.",
}

export function chapterError(error) {
  if (isNotReady(error)) return "This feature isn't switched on yet. An officer needs to finish the database update."
  return MESSAGES[error?.message] || 'That did not work. Check your connection and try again.'
}
