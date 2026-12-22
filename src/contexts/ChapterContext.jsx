import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { call, isNotReady } from '../lib/chapterApi.js'

const ChapterContext = createContext(null)

// Whether this student has entered the chapter code. Features that involve other members need it.
export function ChapterProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', code: null }) // loading | member | visitor | off | error

  const refresh = useCallback(() => call('my_membership')
    .then((found) => setState({ status: found.member ? 'member' : 'visitor', code: found.code }))
    .catch((error) => { console.warn('Could not check chapter membership:', error); setState({ status: isNotReady(error) ? 'off' : 'error', code: null }) }), [])
  useEffect(() => { refresh() }, [refresh])

  const value = useMemo(() => ({ ...state, isMember: state.status === 'member', refresh }), [refresh, state])
  return <ChapterContext.Provider value={value}>{children}</ChapterContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChapter() {
  const context = useContext(ChapterContext)
  if (!context) throw new Error('useChapter must be used inside ChapterProvider')
  return context
}
