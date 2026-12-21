import { dueLabel } from './planner.js'
import { supabase } from './supabaseClient.js'

// Chapter board: officers write, students read what is shared with them. Teams: only
// teammates can see a team. The database enforces both.

const run = async (request) => {
  const { data, error } = await request
  if (error) throw error
  return data
}

export const loadPosts = () => run(supabase.from('chapter_posts').select('id,kind,title,body,event_date,event_type,for_students,pinned,author_name,created_at').order('created_at', { ascending: false }).limit(300))
export const addPosts = (posts) => run(supabase.from('chapter_posts').insert(posts))
export const changePost = (id, change) => run(supabase.from('chapter_posts').update(change).eq('id', id))
export const deletePost = (id) => run(supabase.from('chapter_posts').delete().eq('id', id))

// Cards students flagged as wrong. Only officers can read these.
export const loadReports = () => run(supabase.from('card_reports').select('id,event_id,card_id,card_text,note,created_at').order('created_at', { ascending: false }).limit(200))
export const clearReports = (cardId) => run(supabase.from('card_reports').delete().eq('card_id', cardId))
export async function reportCard(eventId, card, note) {
  const { error } = await supabase.from('card_reports').insert({ event_id: eventId, card_id: card.id.slice(0, 160), card_text: `${card.term} → ${card.definition}`.slice(0, 900), note: note.trim().slice(0, 500) })
  // 23505: this student already reported this card.
  if (error && error.code !== '23505') throw error
}

export const loadTeam = () => run(supabase.rpc('my_team'))
export const teamAction = (name, args) => run(supabase.rpc(name, args))

const TEAM_ERRORS = {
  wrong_code: 'No team has that code. Check it with your teammate.',
  different_event: 'That team is for a different event than yours.',
  team_full: 'That team is full.',
  already_on_team: "You're already on a team. Refresh the page to see it.",
  too_many_tasks: 'Your team has 100 tasks. Delete some first.',
}
export const teamError = (error) => TEAM_ERRORS[error?.message] || 'That did not save. Check your connection and try again.'

// Chapter dates that have passed are over, not overdue.
export const dateLabel = (date, today) => dueLabel(date, today).replace('Overdue: ', '')

export const EVENT_TYPES = { meeting: 'Meeting', competition: 'Competition', deadline: 'Deadline', social: 'Social', practice: 'Practice' }
export const sortNotes = (posts) => posts.filter((post) => post.kind === 'note').sort((a, b) => b.pinned - a.pinned || b.created_at.localeCompare(a.created_at))
export const sortEvents = (posts) => posts.filter((post) => post.kind === 'event').sort((a, b) => a.event_date.localeCompare(b.event_date))
