import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { normalizeTask, normalizeTasks } from '../lib/planner.js'
import { buildWeeks, linkDoneOn, weekToTasks } from '../lib/studyPlan.js'
import { readProfileData, saveUserDataToAccount } from '../lib/userDataSync.js'
import { useStudy } from './StudyContext.jsx'

const PlannerContext = createContext(null)
const SAVE_DELAY = 800

// Planner tasks for the whole app, so Study Plan and Command Center can use them too.
export function PlannerProvider({ user, children }) {
  const storageKey = `hosa-plus-planner:${user.id}`
  const { stats, days, cards, progress, plan, skills, today } = useStudy()
  const [tasks, setTasks] = useState(() => readTasks(storageKey))
  const [loaded, setLoaded] = useState(false)
  const latest = useRef(tasks)
  const changed = useRef(false)
  const timer = useRef(null)

  const save = useCallback(() => {
    clearTimeout(timer.current)
    if (!changed.current) return
    changed.current = false
    saveUserDataToAccount(user.id, { plannerTasks: latest.current })
  }, [user.id])

  useEffect(() => {
    let alive = true
    readProfileData(user.id)
      .then((profile) => {
        // Keep anything the student added while this was loading.
        if (!alive || changed.current || !profile.plannerTasks) return
        latest.current = normalizeTasks(profile.plannerTasks)
        setTasks(latest.current)
      })
      .catch((error) => console.error('Could not load planner:', error))
      .finally(() => alive && setLoaded(true))
    const onHide = () => document.visibilityState === 'hidden' && save()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onHide)
      save()
    }
  }, [save, user.id])

  const update = useCallback((change) => {
    latest.current = change(latest.current)
    setTasks(latest.current)
    changed.current = true
    try { localStorage.setItem(storageKey, JSON.stringify(latest.current)) } catch { /* storage full or blocked */ }
    clearTimeout(timer.current)
    timer.current = setTimeout(save, SAVE_DELAY)
  }, [save, storageKey])

  const addTasks = useCallback((items) => update((current) => {
    const has = (item) => item.link && current.some((task) => task.link === item.link && task.due === item.due)
    return [...current, ...items.filter((item) => !has(item)).map((item) => normalizeTask(item))]
  }), [update])

  const value = useMemo(() => {
    const context = { stats, days, cards, progress, today, sessionCleared: plan.due.length + plan.fresh.length === 0 }
    const live = tasks
      .map((task) => {
        const doneOn = !task.done && task.link ? linkDoneOn(task, context) : null
        return doneOn ? { ...task, done: true, doneOn, auto: true } : task
      })
      // A missed daily session isn't a debt: today's session already includes what's due.
      .filter((task) => task.done || task.link !== 'session' || task.due >= today)
    const week = buildWeeks(today, stats, skills)[0]

    return {
      tasks: live,
      loaded,
      today,
      week,
      isWeekPlanned: Boolean(week) && live.some((task) => task.link && !task.done && task.due > today),
      planWeek: () => addTasks(weekToTasks(week)),
      addTask: (task) => addTasks([task]),
      editTask: (id, fields) => update((current) => current.map((task) => (task.id === id ? { ...task, ...fields } : task))),
      removeTask: (id) => update((current) => current.filter((task) => task.id !== id)),
    }
  }, [addTasks, cards, days, loaded, plan, progress, skills, stats, tasks, today, update])

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlanner() {
  const context = useContext(PlannerContext)
  if (!context) throw new Error('usePlanner must be used inside PlannerProvider')
  return context
}

function readTasks(key) {
  try {
    return normalizeTasks(JSON.parse(localStorage.getItem(key)))
  } catch {
    return []
  }
}
