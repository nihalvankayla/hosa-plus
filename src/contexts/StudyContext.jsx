import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { loadDeck } from '../data/decks.js'
import { loadSkills } from '../data/skills.js'
import { supabase } from '../lib/supabaseClient.js'
import { applyAnswer, dayKey, getStats, logAnswer, mergeLogs, planToday } from '../lib/studyEngine.js'
import { readProfileData, updateProfileData } from '../lib/userDataSync.js'

const StudyContext = createContext(null)
const PAGE = 1000

// Holds one student's cards, progress and metrics for the whole app. Answers are kept on
// the device right away, then saved to their account; anything unsaved is retried.
export function StudyProvider({ user, event, children }) {
  const userId = user.id
  const eventId = event.id
  const [deck, setDeck] = useState(null)
  const [practice, setPractice] = useState({ activities: [] })
  const [custom, setCustom] = useState(() => readLocal(`cards:${userId}:${eventId}`, []))
  const [progress, setProgress] = useState(() => readLocal(`progress:${userId}:${eventId}`, {}))
  const [log, setLog] = useState(() => readLocal(`log:${userId}`, {}))
  const [status, setStatus] = useState('loading') // loading | saved | saving | error
  const [deckError, setDeckError] = useState(false)
  const [today, setToday] = useState(() => dayKey())

  // Latest values for code that runs outside of rendering.
  const live = useRef({ progress, log, custom })
  const unsaved = useRef({ cards: new Set(), log: false, custom: readLocal(`cards-unsaved:${userId}:${eventId}`, false) })
  const timer = useRef(null)
  const saving = useRef(null)
  const loaded = useRef(false)

  const put = useCallback((key, value) => {
    live.current[key] = value
    if (key === 'progress') { setProgress(value); writeLocal(`progress:${userId}:${eventId}`, value) }
    if (key === 'log') { setLog(value); writeLocal(`log:${userId}`, value) }
    if (key === 'custom') { setCustom(value); writeLocal(`cards:${userId}:${eventId}`, value) }
  }, [eventId, userId])

  const save = useCallback(async () => {
    const work = unsaved.current
    const ids = [...work.cards]
    const saveLog = work.log
    const saveCustom = work.custom
    if (!ids.length && !saveLog && !saveCustom) { setStatus('saved'); return }

    setStatus('saving')
    work.cards.clear()
    work.log = false
    work.custom = false
    try {
      if (ids.length) await saveRows(ids.map((id) => live.current.progress[id]).filter(Boolean))
      ids.length = 0
      if (saveLog || saveCustom) {
        await updateProfileData(userId, (current) => ({
          ...current,
          lastActive: new Date().toISOString(),
          ...(saveLog && { study: mergeLogs(current.study, live.current.log) }),
          ...(saveCustom && { customFlashcards: { ...current.customFlashcards, [eventId]: live.current.custom } }),
        }))
        if (saveCustom && !work.custom) writeLocal(`cards-unsaved:${userId}:${eventId}`, false)
      }
      setStatus('saved')
    } catch (error) {
      console.error('Could not save study progress:', error)
      ids.forEach((id) => work.cards.add(id))
      work.log ||= saveLog
      work.custom ||= saveCustom
      setStatus('error')
    }
  }, [eventId, userId])

  // Only one save runs at a time, so an older answer can't land after a newer one.
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    if (!loaded.current) return Promise.resolve()
    saving.current = (saving.current || Promise.resolve()).then(save)
    return saving.current
  }, [save])

  const saveSoon = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 1500)
  }, [flush])

  const loadAccount = useCallback(async () => {
    setStatus('loading')
    try {
      const [rows, profile] = await Promise.all([fetchRows(userId, eventId), readProfileData(userId)])

      const merged = { ...live.current.progress }
      const remote = Object.fromEntries(rows.map((row) => [row.card_id, row]))
      rows.forEach((row) => {
        const mine = merged[row.card_id]
        if (!mine || time(row) >= time(mine)) merged[row.card_id] = row
      })
      Object.entries(merged).forEach(([id, row]) => {
        if (!remote[id] || time(row) > time(remote[id])) unsaved.current.cards.add(id)
      })
      put('progress', merged)

      const mergedLog = mergeLogs(profile.study, live.current.log)
      if (JSON.stringify(mergedLog) !== JSON.stringify(mergeLogs(profile.study))) unsaved.current.log = true
      put('log', mergedLog)

      if (!unsaved.current.custom) {
        // An old bug could copy the whole built-in deck in here; keep only real custom cards.
        put('custom', (profile.customFlashcards?.[eventId] || []).filter((card) => String(card.id).startsWith('custom-card-')))
      }
      loaded.current = true
      await flush()
    } catch (error) {
      console.error('Could not load study progress:', error)
      setStatus('error')
    }
  }, [eventId, flush, put, userId])

  const retry = useCallback(() => (loaded.current ? flush() : loadAccount()), [flush, loadAccount])

  useEffect(() => {
    let alive = true
    Promise.all([loadDeck(event), loadSkills(event.id)]).then(([cards, found]) => {
      if (!alive) return
      setDeck(cards)
      setPractice(found)
    }).catch((error) => {
      console.error(error)
      if (alive) setDeckError(true)
    })
    return () => { alive = false }
  }, [event])

  useEffect(() => {
    // Deferred so React's development double-run doesn't load twice.
    const start = setTimeout(loadAccount, 0)
    return () => clearTimeout(start)
  }, [loadAccount])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
      else setToday(dayKey())
    }
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', onVisibility)
      flush()
    }
  }, [flush, retry])

  // Cards seen in the placement test don't use up the day's new cards.
  const recordAnswer = useCallback((card, result, { placement = false } = {}) => {
    const previous = live.current.progress[card.id]
    const row = applyAnswer(previous, result, { userId, eventId, cardId: card.id })
    put('progress', { ...live.current.progress, [card.id]: row })
    put('log', logAnswer(live.current.log, { correct: result === 'correct', isNew: !previous && !placement }))
    unsaved.current.cards.add(card.id)
    unsaved.current.log = true
    setToday(dayKey())
    saveSoon()
  }, [eventId, put, saveSoon, userId])

  const addToLog = useCallback((entry) => {
    put('log', mergeLogs(live.current.log, entry))
    unsaved.current.log = true
    saveSoon()
  }, [put, saveSoon])
  const recordTest = useCallback((score, total, kind) => addToLog({ tests: [{ at: new Date().toISOString(), score, total, ...(kind && { kind }) }] }), [addToLog])
  const recordRun = useCallback((run) => addToLog({ runs: [{ at: new Date().toISOString(), ...run }] }), [addToLog])
  const saveDraft = useCallback((id, text) => addToLog({ drafts: { [`${eventId}:${id}`]: { at: new Date().toISOString(), text } } }), [addToLog, eventId])
  const saveChecks = useCallback((skill, done) => addToLog({ checks: { [skill]: { at: new Date().toISOString(), done } } }), [addToLog])

  const saveCustomCards = useCallback((cards) => {
    put('custom', cards)
    unsaved.current.custom = true
    writeLocal(`cards-unsaved:${userId}:${eventId}`, true)
    flush()
  }, [eventId, flush, put, userId])

  const value = useMemo(() => {
    const cards = [
      ...(deck || []),
      ...custom.map((card) => ({ id: card.id, term: card.term, definition: card.definition, topic: 'My Cards', kind: 'term', custom: true })),
    ]
    return {
      event,
      cards,
      skills: practice.activities,
      rubrics: practice.rubrics || [],
      drafts: practice.drafts || [],
      progress,
      ready: Boolean(deck),
      deckError,
      status,
      today,
      days: log.days || {},
      customCards: custom,
      plan: planToday(cards, progress, log, today),
      stats: getStats(cards, progress, log, today),
      recordAnswer,
      recordTest,
      recordRun,
      saveChecks,
      saveDraft,
      saveCustomCards,
      flush,
      retry,
    }
  }, [custom, deck, deckError, event, flush, log, progress, recordAnswer, recordRun, recordTest, retry, saveChecks, saveCustomCards, saveDraft, practice, status, today])

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudy() {
  const context = useContext(StudyContext)
  if (!context) throw new Error('useStudy must be used inside StudyProvider')
  return context
}

const time = (row) => new Date(row.updated_at || row.last_seen || 0).getTime()

async function fetchRows(userId, eventId) {
  const rows = []
  for (;;) {
    const { data, error } = await supabase
      .from('card_progress')
      .select('user_id,event_id,card_id,rating,next_review_date,times_seen,times_correct,last_seen,updated_at')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .order('card_id')
      .range(rows.length, rows.length + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function saveRows(rows) {
  const upsert = () => supabase.from('card_progress').upsert(rows, { onConflict: 'user_id,card_id' })
  let { error } = await upsert()
  // 23503: cards need a profile row first, and a brand-new student's may not exist yet.
  if (error?.code === '23503') {
    await updateProfileData(rows[0].user_id, (current) => ({ ...current }))
    ;({ error } = await upsert())
  }
  if (!error) return
  // 42P10: the table has no unique rule on student + card, so update or insert by hand.
  if (error.code !== '42P10') throw error
  for (const row of rows) {
    const { data, error: updateError } = await supabase.from('card_progress').update(row)
      .eq('user_id', row.user_id).eq('card_id', row.card_id).select('card_id')
    if (updateError) throw updateError
    if (data.length) continue
    const { error: insertError } = await supabase.from('card_progress').insert(row)
    if (insertError) throw insertError
  }
}

function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`hosa-plus:${key}`)) ?? fallback
  } catch {
    return fallback
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(`hosa-plus:${key}`, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the account copy still saves.
  }
}
