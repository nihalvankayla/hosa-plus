import { lazy } from 'react'

const RELOADED = 'hosa-plus:reloaded-for-update'

const loaders = []

// Fetch the other pages quietly once the first one is up, so opening them feels instant.
export const preloadPages = () => loaders.forEach((load) => load().catch(() => {}))

// After an update goes live, a tab left open still asks for the old files, which are gone.
// Reloading once picks up the new version.
export const lazyPage = (load) => loaders.push(load) && lazy(async () => {
  try {
    const page = await load()
    sessionStorage.removeItem(RELOADED)
    return page
  } catch (error) {
    if (sessionStorage.getItem(RELOADED)) throw error
    sessionStorage.setItem(RELOADED, '1')
    window.location.reload()
    return new Promise(() => {})
  }
})
