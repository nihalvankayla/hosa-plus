import { useCallback, useEffect, useRef, useState } from 'react'
import { call, chapterError } from '../../lib/chapterApi.js'

const parse = (body, empty) => { try { return { ...empty, ...JSON.parse(body || '{}') } } catch { return empty } }

// One tool's saved work, shared with the team. The first change reserves it, so two people can't
// overwrite each other. It's released after a minute without changes, or when you leave.
export function useSection(key, empty, space, patch) {
  const saved = space.sections[key]?.body || ''
  const [value, setValue] = useState(() => parse(saved, empty))
  const [state, setState] = useState({})
  const [seen, setSeen] = useState(saved)
  const work = useRef({ base: saved, next: null, open: false, timer: null, idle: null, chain: Promise.resolve(), alive: true, patch })
  useEffect(() => { work.current.patch = patch })

  // A teammate's saved changes show up here, unless you're in the middle of your own.
  if (saved !== seen && state.text !== 'Saving...') {
    setSeen(saved)
    setValue(parse(saved, empty))
  }

  const flush = useCallback((release = false) => {
    const mine = work.current
    clearTimeout(mine.timer)
    mine.chain = mine.chain.then(async () => {
      const text = mine.next
      if (text === null && !(release && mine.open)) return
      const show = (next) => { if (mine.alive) setState(next) }
      const revert = (body, message) => { mine.next = null; mine.base = body; if (mine.alive) { setSeen(body); setValue(parse(body, empty)) } mine.patch(key, body); show({ error: message }) }
      try {
        if (!mine.open) {
          const latest = await call('project_open_section', { section: key })
          if ((latest || '') !== mine.base) { revert(latest || '', 'A teammate changed this first, so here is their version. Please make your change again.'); return }
          mine.open = true
        }
        const body = text ?? mine.base
        await call('project_save_section', { section: key, content: body, finished: release })
        mine.base = body
        if (mine.next === text) mine.next = null
        if (release) mine.open = false
        if (mine.alive) setSeen(body)
        mine.patch(key, body)
        show({ text: 'Saved' })
      } catch (error) {
        console.error(error)
        mine.open = false
        if (error.message === 'busy') revert(mine.base, 'A teammate is editing this right now. Try again in a few minutes.')
        else show({ error: `${chapterError(error)} Your change is still on this page.` })
      }
    })
    return mine.chain
  }, [empty, key])

  const change = useCallback((next) => {
    const mine = work.current
    setValue(next)
    setState({ text: 'Saving...' })
    mine.next = JSON.stringify(next)
    clearTimeout(mine.timer)
    clearTimeout(mine.idle)
    mine.timer = setTimeout(() => flush(), 1200)
    mine.idle = setTimeout(() => flush(true), 60_000)
  }, [flush])

  useEffect(() => {
    const mine = work.current
    mine.alive = true
    const away = () => { if (document.visibilityState === 'hidden') flush(true) }
    document.addEventListener('visibilitychange', away)
    return () => {
      document.removeEventListener('visibilitychange', away)
      clearTimeout(mine.idle)
      mine.alive = false
      flush(true)
    }
  }, [flush])

  return [value, change, state]
}
