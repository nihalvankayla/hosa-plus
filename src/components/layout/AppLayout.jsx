import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AccountProvider } from '../../contexts/AccountContext.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { ChapterProvider } from '../../contexts/ChapterContext.jsx'
import { PlannerProvider } from '../../contexts/PlannerContext.jsx'
import { StudyProvider } from '../../contexts/StudyContext.jsx'
import { preloadPages } from '../../lib/lazyPage.js'
import { loadAccount } from '../../lib/studentEvent.js'
import ChooseEvent from '../../pages/ChooseEvent.jsx'
import PageBoundary from '../PageBoundary.jsx'
import Sidebar from './Sidebar.jsx'

export default function AppLayout() {
  const { user } = useAuth()
  return <Account key={user.id} user={user} />
}

function Account({ user }) {
  const [account, setAccount] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => loadAccount(user.id)
    .then((loaded) => { setAccount(loaded); setFailed(false) })
    .catch((error) => { console.error('Could not load account:', error); setFailed(true) }), [user.id])
  useEffect(() => { load() }, [load])

  const event = account?.event
  const value = useMemo(() => ({ user, event, officer: account?.officer || null }), [account, event, user])
  if (!event) return <ChooseEvent status={failed ? 'error' : account ? 'ready' : 'loading'} user={user} reload={load} />

  return (
    <AccountProvider value={value}>
    <StudyProvider key={`${user.id}:${event.id}`} user={user} event={event}>
      <ChapterProvider>
        <PlannerProvider user={user}>
          <Shell />
        </PlannerProvider>
      </ChapterProvider>
    </StudyProvider>
    </AccountProvider>
  )
}

function Shell() {
  const { key, pathname } = useLocation()
  // Remember which navigation the menu was opened on, so choosing a page closes it.
  const [menuOpenedAt, setMenuOpenedAt] = useState(null)
  const menuOpen = menuOpenedAt === key

  useEffect(() => {
    const timer = setTimeout(preloadPages, 2500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div id="app">
      <header className="mobile-bar">
        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpenedAt(menuOpen ? null : key)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
        <span className="mobile-bar-name">HOSA+</span>
      </header>
      <Sidebar open={menuOpen} />
      {menuOpen && <div className="mobile-backdrop" onClick={() => setMenuOpenedAt(null)} />}
      <main id="main">
        <PageBoundary key={pathname}><Outlet /></PageBoundary>
      </main>
    </div>
  )
}
