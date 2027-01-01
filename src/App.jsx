import { lazy, Suspense, useCallback, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { ThemeProvider } from './context/ThemeContext'
import { UIProvider } from './context/UIContext'
import { useUI } from './context/useUI'
import { prefersReducedMotion } from './lib/motion'
import { useNowPlaying } from './lib/useNowPlaying'
import Contact from './components/Contact'
import Experience from './components/Experience'
import Intro from './components/Intro'
import Profile from './components/Profile'
import Stack from './components/Stack'
import TopNav from './components/TopNav'
import Work from './components/Work'

// The command palette and field log are hidden until opened, so they ship as their own chunks.
const CommandPalette = lazy(() => import('./components/CommandPalette'))
const FieldLogDialog = lazy(() => import('./components/FieldLogDialog'))

const PANELS = { work: Work, experience: Experience, stack: Stack, contact: Contact }
const INTRO_KEY = 'intro-seen'

// The intro plays once per visit, only on the front page, and never for reduced motion.
function shouldPlayIntro() {
  if (prefersReducedMotion() || window.location.hash) return false
  try {
    return !sessionStorage.getItem(INTRO_KEY)
  } catch {
    return false
  }
}

function Shell() {
  const { tab } = useUI()
  const music = useNowPlaying()
  const [play] = useState(shouldPlayIntro)
  const [introMounted, setIntroMounted] = useState(play)
  const [ready, setReady] = useState(!play)
  const Panel = PANELS[tab]

  const onReady = useCallback(() => {
    setReady(true)
    try {
      sessionStorage.setItem(INTRO_KEY, '1')
    } catch {
      /* storage unavailable: the intro simply plays again next time */
    }
  }, [])
  const onEnd = useCallback(() => setIntroMounted(false), [])

  return (
    <div className={`site ${ready ? 'is-ready' : ''}`}>
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-[110] -translate-y-20 rounded-full bg-ink px-4 py-2 text-sm text-paper transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Profile ready={ready} play={play} music={music} />
      <main id="main-content" className="content">
        <TopNav music={music} />
        <Panel key={tab} />
      </main>
      {introMounted && <Intro onReady={onReady} onEnd={onEnd} />}
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <UIProvider>
        <MotionConfig reducedMotion="user">
          <Shell />
          <Suspense fallback={null}>
            <CommandPalette />
            <FieldLogDialog />
          </Suspense>
          <Analytics />
          <SpeedInsights />
        </MotionConfig>
      </UIProvider>
    </ThemeProvider>
  )
}

export default App
