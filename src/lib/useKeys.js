import { useEffect, useRef } from 'react'

// Keyboard shortcuts for quizzes. Ignores typing in boxes and keys that already press a focused button.
export function useKeys(handler) {
  const latest = useRef(handler)
  useEffect(() => { latest.current = handler })
  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select, button')) {
        // Space and Enter already press a focused button.
        if (event.key === ' ' || event.key === 'Enter' || !event.target.closest('button')) return
      }
      if (event.key === ' ') event.preventDefault()
      latest.current(event.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
