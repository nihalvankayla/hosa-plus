import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient.js'
import { updateProfileData } from '../lib/userDataSync.js'

const AuthContext = createContext(null)
const SLOW_CONNECTION_MS = 8000

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connectionSlow, setConnectionSlow] = useState(false)

  useEffect(() => {
    let alive = true

    // With an expired login, getSession keeps retrying while the database is
    // unreachable. Tell the user instead of showing the loading screen forever.
    const slowTimer = setTimeout(() => setConnectionSlow(true), SLOW_CONNECTION_MS)

    supabase.auth.getSession()
      .then(({ data }) => {
        if (!alive) return
        setSession(data.session)
        setLoading(false)
      })
      .catch((error) => {
        console.error('Could not restore session:', error)
        if (alive) setConnectionSlow(true)
      })
      .finally(() => clearTimeout(slowTimer))

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      alive = false
      clearTimeout(slowTimer)
      listener.subscription.unsubscribe()
    }
  }, [])

  // Make sure the student has a profile for the officer directory, and note when they were last here
  const user = session?.user
  useEffect(() => {
    if (!user) return
    updateProfileData(user.id, (current) => {
      const minutesAway = (Date.now() - new Date(current.lastActive || 0)) / 60000
      if (current.email === user.email && current.fullName && minutesAway < 5) return undefined
      return {
        ...current,
        email: user.email,
        fullName: current.fullName || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student',
        lastActive: new Date().toISOString(),
      }
    }).catch((error) => console.warn('Could not update profile:', error))
  }, [user])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      connectionSlow,
      signOut: () => supabase.auth.signOut(),
    }),
    [connectionSlow, loading, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
