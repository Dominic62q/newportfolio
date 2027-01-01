import { createContext, useCallback, useEffect, useState } from 'react'
import { fetchGithubActivity } from '../lib/github'

const UIContext = createContext(null)
const GITHUB_REFRESH_INTERVAL = 5 * 60_000

// Tabs are linkable, and the old section links (#projects, #about) still land somewhere sensible.
const HASH_TABS = {
  '#work': 'work',
  '#projects': 'work',
  '#experience': 'experience',
  '#about': 'experience',
  '#stack': 'stack',
  '#contact': 'contact',
}

export function UIProvider({ children }) {
  const [tab, setTabState] = useState(() => HASH_TABS[window.location.hash] ?? 'work')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [fieldLogOpen, setFieldLogOpen] = useState(false)
  const [githubActivity, setGithubActivity] = useState(null)
  const [githubLoading, setGithubLoading] = useState(true)

  const loadGithub = useCallback(async () => {
    try {
      const data = await fetchGithubActivity()
      setGithubActivity(data)
    } catch {
      setGithubActivity((current) => current)
    } finally {
      setGithubLoading(false)
    }
  }, [])

  useEffect(() => {
    const initial = window.setTimeout(() => {
      void loadGithub()
    }, 0)
    const interval = window.setInterval(loadGithub, GITHUB_REFRESH_INTERVAL)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(interval)
    }
  }, [loadGithub])

  useEffect(() => {
    const onHash = () => {
      const next = HASH_TABS[window.location.hash]
      if (next) setTabState(next)
      else if (!window.location.hash) setTabState('work')
    }
    window.addEventListener('popstate', onHash)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('popstate', onHash)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  const setTab = useCallback((next) => {
    if (window.location.hash !== `#${next}`) window.history.pushState(null, '', `#${next}`)
    setTabState(next)
    // Wait for the new panel, then bring its top into view.
    window.requestAnimationFrame(() => document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth' }))
  }, [])

  return (
    <UIContext.Provider
      value={{
        tab,
        setTab,
        paletteOpen,
        setPaletteOpen,
        fieldLogOpen,
        setFieldLogOpen,
        githubActivity,
        githubLoading,
      }}
    >
      {children}
    </UIContext.Provider>
  )
}

export { UIContext }
