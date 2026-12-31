import { useEffect, useMemo, useRef, useState } from 'react'
import { projects } from '../data/projects'
import { useTheme } from '../context/useTheme'
import { useUI } from '../context/useUI'
import { useModalA11y } from '../lib/useModalA11y'

function fuzzyScore(query, text) {
  const q = query.toLowerCase()
  const t = text.toLowerCase()
  if (!q) return 1
  let score = 0
  let ti = 0
  let streak = 0
  for (const ch of q) {
    const idx = t.indexOf(ch, ti)
    if (idx === -1) return 0
    streak = idx === ti ? streak + 1 : 1
    score += 1 + streak * 0.5 + (idx === 0 ? 2 : 0)
    ti = idx + 1
  }
  return score
}

export default function CommandPalette() {
  const { paletteOpen, setPaletteOpen, setFieldLogOpen, githubActivity } = useUI()
  const { isDark, toggle } = useTheme()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const dialogRef = useRef(null)

  useModalA11y(paletteOpen, dialogRef, inputRef)

  const commands = useMemo(
    () => [
      ...[
        { label: 'Go to About', id: 'about' },
        { label: 'Go to Selected work', id: 'projects' },
        { label: 'Go to Stack', id: 'stack' },
        { label: 'Go to Experience', id: 'experience' },
        { label: 'Go to Capabilities', id: 'strengths' },
        { label: 'Go to Contact', id: 'contact' },
      ].map(({ label, id }) => ({
        label,
        hint: 'section',
        action: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }),
      })),
      ...projects.map((p) => ({
        label: p.title,
        hint: 'project',
        action: () => {
          const url = p.demo || p.github
          if (url) window.open(url, '_blank', 'noopener,noreferrer')
        },
      })),
      {
        label: 'Open Field Log (GitHub activity)',
        hint: 'github',
        keywords: 'github commits shipping activity rhythm',
        action: () => setFieldLogOpen(true),
      },
      ...(githubActivity?.recent ?? []).slice(0, 4).map((item) => ({
        label: `${item.repo}: ${item.message}`,
        hint: 'commit',
        keywords: `github commit ${item.repo}`,
        action: () => window.open(item.url, '_blank', 'noopener,noreferrer'),
      })),
      { label: 'GitHub', hint: 'link', action: () => window.open('https://github.com/Dominic62q', '_blank', 'noopener,noreferrer') },
      { label: 'LinkedIn', hint: 'link', action: () => window.open('https://www.linkedin.com/in/dominic-amuah-bb116428b', '_blank', 'noopener,noreferrer') },
      { label: 'Email Dominic', hint: 'link', action: () => window.open('mailto:dominicquainoo62@gmail.com') },
      {
        label: isDark ? 'Switch to light mode' : 'Switch to dark mode',
        hint: 'action',
        action: toggle,
      },
      {
        label: 'Download résumé',
        hint: 'file',
        keywords: 'cv resume pdf',
        action: () => {
          const link = document.createElement('a')
          link.href = '/documents/Dominic-Amuah-Resume.pdf'
          link.download = 'Dominic-Amuah-Resume.pdf'
          link.click()
        },
      },
    ],
    [isDark, toggle, setFieldLogOpen, githubActivity],
  )

  const results = useMemo(() => {
    return commands
      .map((command) => ({
        command,
        score: Math.max(
          fuzzyScore(query, command.label),
          command.keywords ? fuzzyScore(query, command.keywords) * 0.9 : 0,
        ),
      }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.command)
  }, [commands, query])

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => {
          if (!open) {
            setQuery('')
            setSelected(0)
          }
          return !open
        })
      }
      if (e.key === 'Escape') setPaletteOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setPaletteOpen])

  useEffect(() => {
    if (!paletteOpen) return undefined
    const t = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(t)
  }, [paletteOpen])

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  if (!paletteOpen) return null

  const activeIndex = Math.min(selected, Math.max(0, results.length - 1))

  const runCommand = (command) => {
    setPaletteOpen(false)
    command.action()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((s) => Math.min(results.length - 1, s + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((s) => Math.max(0, s - 1))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      runCommand(results[activeIndex])
    }
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center bg-black/55 p-4 pt-[12vh] backdrop-blur-md"
      onClick={() => setPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg overflow-hidden rounded-md border border-ink/20 bg-paper shadow-[0_30px_80px_-20px_rgba(0,0,0,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setSelected(0)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Jump to a section, project or action…"
          aria-label="Search commands"
          className="w-full border-b border-rule bg-transparent px-5 py-4 font-serif text-[1.35rem] text-ink placeholder:text-mute/60 outline-none"
        />
        <ul ref={listRef} className="max-h-72 overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-mute">
              No results for &ldquo;{query}&rdquo;
            </li>
          )}
          {results.map((command, i) => (
            <li key={command.label}>
              <button
                type="button"
                data-selected={i === activeIndex}
                onMouseEnter={() => setSelected(i)}
                onClick={() => runCommand(command)}
                className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-sm transition-colors ${
                  i === activeIndex
                    ? 'bg-ink text-paper'
                    : 'text-ink hover:bg-paper-deep'
                }`}
              >
                <span className="truncate">{command.label}</span>
                <span className="ml-3 shrink-0 font-mono text-[10px] uppercase tracking-wider opacity-60">
                  {command.hint}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t border-rule px-4 py-2 font-mono text-[10px] text-mute">
          <span>&uarr;&darr; navigate</span>
          <span>&crarr; select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  )
}
