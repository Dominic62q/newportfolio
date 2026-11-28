import { createContext, useCallback, useEffect, useState } from 'react'
import { shouldPlayIntro } from '../lib/motion'
import { fetchGithubActivity } from '../lib/github'

const UIContext = createContext(null)
const GITHUB_REFRESH_INTERVAL = 5 * 60_000

export function UIProvider({ children }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [fieldLogOpen, setFieldLogOpen] = useState(false)
  // False while the curtain preloader is up; hero choreography waits for it.
  const [introDone, setIntroDone] = useState(() => !shouldPlayIntro())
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

  return (
    <UIContext.Provider
      value={{
        paletteOpen,
        setPaletteOpen,
        fieldLogOpen,
        setFieldLogOpen,
        introDone,
        setIntroDone,
        githubActivity,
        githubLoading,
      }}
    >
      {children}
    </UIContext.Provider>
  )
}

export { UIContext }
