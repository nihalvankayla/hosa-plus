import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'

export default function AppLayout() {
  const { key } = useLocation()
  // Remember which navigation the menu was opened on, so choosing a page closes it.
  const [menuOpenedAt, setMenuOpenedAt] = useState(null)
  const menuOpen = menuOpenedAt === key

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
        <Outlet />
      </main>
    </div>
  )
}
