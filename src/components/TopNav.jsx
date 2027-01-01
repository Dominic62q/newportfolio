import { Moon, Search, Sun } from 'lucide-react'
import { useTheme } from '../context/useTheme'
import { useUI } from '../context/useUI'
import { Disc } from './Listening'
import Mark from './Mark'

const tabs = [
  ['work', 'Work'],
  ['experience', 'Experience'],
  ['stack', 'Stack'],
  ['contact', 'Contact'],
]

// The pill nav. On phones it sits at the bottom of the screen.
export default function TopNav({ music }) {
  const { tab, setTab, setPaletteOpen } = useUI()
  const { isDark, toggle } = useTheme()

  return (
    <div className="topbar">
      <nav className="pill" aria-label="Primary">
        <span className="pill-mark" data-nav-mark>
          <Mark />
        </span>
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <div className="tools">
        <Disc music={music} />
        <button type="button" className="round search" onClick={() => setPaletteOpen(true)} aria-label="Search">
          <Search className="size-[17px]" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="round theme"
          onClick={toggle}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="size-[18px]" aria-hidden="true" /> : <Moon className="size-[18px]" aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
