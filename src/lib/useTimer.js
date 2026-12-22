import { useEffect, useState } from 'react'

// Counts up from zero, and keeps correct time even if the phone sleeps.
export function useStopwatch() {
  const [startedAt, setStartedAt] = useState(null)
  const [banked, setBanked] = useState(0)
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!startedAt) return undefined
    const tick = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(tick)
  }, [startedAt])

  function start() {
    const at = Date.now()
    setNow(at)
    setStartedAt((current) => current || at)
  }
  function pause() {
    if (!startedAt) return
    setBanked(banked + Date.now() - startedAt)
    setStartedAt(null)
  }
  function reset() {
    setStartedAt(null)
    setBanked(0)
  }
  return { seconds: Math.floor((banked + (startedAt ? Math.max(0, now - startedAt) : 0)) / 1000), running: Boolean(startedAt), start, pause, reset }
}
