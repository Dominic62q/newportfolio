import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { ExternalLink, GitCommit } from 'lucide-react'
import { useUI } from '../context/useUI'
import { useAccraClock } from '../lib/accra'
import { timeAgo } from '../lib/ambient'
import { EASE_SOFT } from '../lib/motion'
import { useIsDesktop } from '../lib/useIsDesktop'
import { useModalA11y } from '../lib/useModalA11y'

// The garden draws on a canvas, so it ships as its own chunk and only loads
// when the Field Log is open.
const CommitGarden = lazy(() => import('./CommitGarden'))

const LANG_COLORS = [
  'bg-signal',
  'bg-ink',
  'bg-ink/55',
  'bg-signal/45',
]

const LANG_DOT_COLORS = [
  'bg-signal',
  'bg-ink',
  'bg-ink/55',
  'bg-signal/45',
]

function buildRhythmPaths(hourly) {
  const safe = Array.isArray(hourly) && hourly.length === 24 ? hourly : Array(24).fill(0)
  const max = Math.max(1, ...safe)
  const hasActivity = safe.some((v) => v > 0)

  const pts = safe.map((val, h) => ({
    x: (h / 23) * 900,
    y: hasActivity ? 88 - (val / max) * 70 : 88,
  }))

  let lineD = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const mx = (p0.x + p1.x) / 2
    lineD += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`
  }

  return {
    lineD,
    areaD: `${lineD} L 900 94 L 0 94 Z`,
    pts,
    hasActivity,
  }
}

function ContributionStrip({ days }) {
  const [activeIndex, setActiveIndex] = useState(null)

  const max = useMemo(() => Math.max(1, ...(days ?? []).map((d) => d.count)), [days])
  const safeDays = days?.length ? days : []
  const selectedIndex = activeIndex !== null && activeIndex < safeDays.length ? activeIndex : safeDays.length - 1
  const selected = safeDays[selectedIndex]

  return (
    <div className="rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="eyebrow">Contribution Signal · Last 16 Weeks</span>
        <span className="font-mono text-[11px] tabular-nums text-ink" aria-live="polite">
          {selected ? (
            <>
              {selected.date} ·{' '}
              <strong className="font-semibold text-signal">
                {selected.count} {selected.count === 1 ? 'contribution' : 'contributions'}
              </strong>
            </>
          ) : (
            'No data yet'
          )}
        </span>
      </div>

      <div className="flex h-20 items-end gap-[2px] border-b border-rule pt-2 sm:h-24 sm:gap-[3px]">
        {safeDays.map((day, idx) => {
          const ratio = day.count / max
          const height = day.count === 0 ? '3px' : `${Math.max(14, Math.round(ratio * 100))}%`
          const colorClass =
            day.count === 0
              ? 'bg-rule'
              : ratio > 0.65
                ? 'bg-signal'
                : ratio > 0.3
                  ? 'bg-ink/75'
                  : 'bg-ink/35'
          const isSelected = idx === selectedIndex
          const hideOnMobile = idx < safeDays.length - 70

          return (
            <button
              key={day.date}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              aria-label={`${day.date}: ${day.count} contributions`}
              className={`group h-full min-w-0 flex-1 items-end focus-visible:outline-none ${
                hideOnMobile ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <span
                style={{ height }}
                className={`block w-full origin-bottom rounded-t-[2px] transition-[background-color,transform] duration-150 group-hover:scale-y-105 group-hover:bg-signal ${
                  isSelected ? 'scale-y-105 bg-signal' : colorClass
                }`}
              />
            </button>
          )
        })}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <span className="eyebrow hidden sm:inline">16w ago</span>
        <span className="eyebrow sm:hidden">10w ago</span>
        <span className="eyebrow">Low · Med · High</span>
        <span className="eyebrow">Today</span>
      </div>
    </div>
  )
}

function ContributionView({ days, dayRepo }) {
  const [view, setView] = useState('garden')

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Contribution view"
        className="inline-flex gap-0.5 rounded-full border border-rule p-0.5"
      >
        {[
          ['garden', 'Garden'],
          ['bars', 'Bars'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`min-h-8 rounded-full px-3.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal ${
              view === id ? 'bg-ink text-paper' : 'text-mute hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'garden' ? (
        <Suspense fallback={<div className="h-[22rem] animate-pulse rounded-[10px] bg-paper-deep" />}>
          <CommitGarden days={days} dayRepo={dayRepo} />
        </Suspense>
      ) : (
        <ContributionStrip days={days} />
      )}
    </div>
  )
}

function RhythmCurve({ hourly }) {
  const { label: nowLabel, hour: nowHour } = useAccraClock()
  const { lineD, areaD, pts } = useMemo(() => buildRhythmPaths(hourly), [hourly])
  const nowPt = pts[nowHour] || pts[0]

  return (
    <div className="rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="eyebrow">When Dominic Ships · 24h Accra GMT</span>
        <span className="font-mono text-[11px] tabular-nums text-ink">
          Now in Accra: <strong className="font-semibold text-signal">{nowLabel} GMT</strong>
        </span>
      </div>

      <div className="h-20 sm:h-24">
        <svg viewBox="0 0 900 100" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
          <line x1="0" y1="94" x2="900" y2="94" className="stroke-rule" strokeWidth="1" />
          <path d={areaD} className="fill-signal/12" />
          <path d={lineD} fill="none" className="stroke-ink" strokeWidth="1.5" />
          <line x1={nowPt.x} y1="6" x2={nowPt.x} y2="94" className="stroke-signal" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={nowPt.x} cy={nowPt.y} r="4.5" className="fill-signal" />
        </svg>
      </div>

      <div className="mt-1.5 flex justify-between">
        <span className="eyebrow">00:00</span>
        <span className="eyebrow">06:00</span>
        <span className="eyebrow">12:00</span>
        <span className="eyebrow">18:00</span>
        <span className="eyebrow">23:00</span>
      </div>
    </div>
  )
}

function FieldLogContent({ activity, loading }) {
  if (loading && !activity) {
    return (
      <div className="space-y-4 py-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-[10px] bg-paper-deep" />
          ))}
        </div>
        <div className="h-36 animate-pulse rounded-[10px] bg-paper-deep" />
        <div className="h-32 animate-pulse rounded-[10px] bg-paper-deep" />
      </div>
    )
  }

  if (!activity) {
    return (
      <div className="rounded-[10px] border border-rule bg-paper-deep p-6 text-center">
        <p className="font-serif text-2xl">GitHub feed is taking a breather.</p>
        <p className="mt-2 text-sm text-mute">
          Check back shortly or browse repositories directly on GitHub.
        </p>
        <a
          href="https://github.com/Dominic62q"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-signal hover:text-signal-ink"
        >
          Open @Dominic62q
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    )
  }

  const { summary, days, dayRepo, hourly, recent, languages, activeRepos, hasPrivateCounts } = activity
  const peakHourLabel =
    summary?.peakHour !== null && summary?.peakHour !== undefined
      ? `${String(summary.peakHour).padStart(2, '0')}:00`
      : '—'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 overflow-hidden rounded-[10px] border border-rule bg-paper-deep sm:grid-cols-4">
        <div className="border-b border-r border-rule p-3.5 sm:border-b-0 sm:p-4">
          <p className="eyebrow">{hasPrivateCounts ? '16-week total' : 'Recent feed'}</p>
          <p className="mt-1.5 font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-tight">
            {summary?.total ?? 0}
          </p>
          <p className="mt-1 font-mono text-[10px] text-mute">
            {hasPrivateCounts && summary?.privateCount > 0
              ? `incl. ${summary.privateCount} private`
              : 'public events (~90d)'}
          </p>
        </div>

        <div className="border-b border-rule p-3.5 sm:border-b-0 sm:border-r sm:p-4">
          <p className="eyebrow">Active days</p>
          <p className="mt-1.5 font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-tight">
            {summary?.activeDays ?? 0}
            <em className="italic text-signal">d</em>
          </p>
          <p className="mt-1 font-mono text-[10px] text-mute">out of {summary?.windowDays ?? 112} days</p>
        </div>

        <div className="border-r border-rule p-3.5 sm:p-4">
          <p className="eyebrow">Peak hour</p>
          <p className="mt-1.5 font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-tight">
            {peakHourLabel === '—' ? (
              '—'
            ) : (
              <>
                {peakHourLabel.slice(0, 2)}
                <em className="italic text-signal">:00</em>
              </>
            )}
          </p>
          <p className="mt-1 font-mono text-[10px] text-mute">Accra GMT rhythm</p>
        </div>

        <div className="p-3.5 sm:p-4">
          <p className="eyebrow">Primary focus</p>
          <p className="mt-1.5 truncate font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-tight">
            {languages?.[0]?.name || 'Python'}
          </p>
          <p className="mt-1 font-mono text-[10px] text-mute">
            {languages?.[0] ? `${languages[0].pct}% of recent repos` : 'Backend & APIs'}
          </p>
        </div>
      </div>

      <ContributionView days={days} dayRepo={dayRepo} />

      <RhythmCurve hourly={hourly} />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="eyebrow">Latest Shipping Stream</span>
            <span className="eyebrow">{recent?.length ?? 0} recent</span>
          </div>

          {recent?.length ? (
            <ul className="divide-y divide-rule">
              {recent.slice(0, 6).map((item, idx) => (
                <li key={`${item.url}-${idx}`} className="py-2.5 first:pt-0 last:pb-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-ink transition-colors group-hover:text-signal">
                        {item.message}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-mute">
                        <span className="text-signal">{item.repo}</span> · {item.type} · {timeAgo(item.createdAt)}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-signal">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-sm text-mute">No recent public push events in this window.</p>
          )}
        </div>

        <div className="min-w-0 rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="eyebrow">Active Stack &amp; Repos</span>
            <span className="eyebrow">Pulse</span>
          </div>

          {languages?.length ? (
            <>
              <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-paper-deep">
                {languages.map((lang, i) => (
                  <span
                    key={lang.name}
                    style={{ width: `${lang.pct}%` }}
                    className={LANG_COLORS[i % LANG_COLORS.length]}
                  />
                ))}
              </div>
              <div className="mb-4 mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5">
                {languages.map((lang, i) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-mute">
                    <span className={`size-2 rounded-full ${LANG_DOT_COLORS[i % LANG_DOT_COLORS.length]}`} />
                    {lang.name} {lang.pct}%
                  </span>
                ))}
              </div>
            </>
          ) : null}

          <ul className="divide-y divide-rule border-t border-rule">
            {(activeRepos ?? []).slice(0, 4).map((repo) => (
              <li key={repo.fullName || repo.name}>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-10 items-center justify-between gap-3 py-2 text-[13px]"
                >
                  <span className="min-w-0 truncate font-medium text-ink transition-colors group-hover:text-signal">
                    {repo.name}
                  </span>
                  <span className="eyebrow shrink-0">
                    {repo.language ? `${repo.language} · ` : ''}
                    {timeAgo(repo.pushedAt)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function FieldLogSheet({ isDesktop, activity, loading, onClose }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const controls = useDragControls()

  useModalA11y(true, dialogRef, closeRef)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const motionProps = isDesktop
    ? {
        initial: { opacity: 0, y: 24, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 16, scale: 0.98 },
        transition: { duration: 0.45, ease: EASE_SOFT },
      }
    : {
        initial: { y: '100%' },
        animate: { y: 0 },
        exit: { y: '100%' },
        transition: { duration: 0.5, ease: EASE_SOFT },
        drag: 'y',
        dragListener: false,
        dragControls: controls,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.6 },
        onDragEnd: (_, info) => (info.offset.y > 110 || info.velocity.y > 600) && onClose(),
      }

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 z-[74] bg-ink/50 backdrop-blur-[3px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Field Log GitHub Activity"
        className="fixed inset-x-0 bottom-0 z-[75] mx-auto flex max-h-[92svh] max-w-2xl flex-col rounded-t-[1.5rem] border border-b-0 border-rule bg-paper shadow-[0_-20px_60px_-20px_rgb(0_0_0/0.45)] lg:inset-0 lg:my-auto lg:h-fit lg:max-h-[90vh] lg:max-w-[56rem] lg:rounded-2xl lg:border-b lg:shadow-[0_40px_120px_-40px_rgb(0_0_0/0.55)]"
        {...motionProps}
      >
        <div
          className="shrink-0 touch-none px-5 pb-4 pt-3 sm:px-6 lg:touch-auto lg:px-10 lg:pt-7"
          onPointerDown={(e) => !isDesktop && controls.start(e)}
        >
          <span aria-hidden="true" className="mx-auto mb-4 block h-1 w-10 rounded-full bg-rule lg:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow mb-1.5 flex items-center gap-2">
                <GitCommit className="size-3.5 text-signal" aria-hidden="true" />
                <span>Field Log · GitHub Activity</span>
              </p>
              <h2 className="display text-[1.9rem] leading-[1.05] lg:text-[2.6rem]">
                Building in <em>Accra.</em>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://github.com/Dominic62q"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden min-h-9 items-center gap-1.5 rounded-full border border-rule px-3 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink transition-colors hover:border-signal hover:text-signal sm:inline-flex"
              >
                @Dominic62q ↗
              </a>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close Field Log"
                className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full font-mono text-sm text-mute transition-colors hover:bg-paper-deep hover:text-ink"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-rule px-5 pb-6 pt-5 sm:px-6 lg:px-10 lg:py-7">
          <FieldLogContent activity={activity} loading={loading} />
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-rule px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10">
          <a
            href="https://github.com/Dominic62q"
            target="_blank"
            rel="noopener noreferrer"
            className="eyebrow link-u inline-flex min-h-9 items-center hover:!text-signal"
          >
            GitHub Profile ↗
          </a>
          <span className="eyebrow">
            {activity?.updatedAt ? `Synced ${timeAgo(activity.updatedAt)}` : 'Live telemetry'}
          </span>
        </div>
      </motion.div>
    </>
  )
}

export default function FieldLogDialog() {
  const { fieldLogOpen, setFieldLogOpen, githubActivity, githubLoading } = useUI()
  const isDesktop = useIsDesktop()

  return createPortal(
    <AnimatePresence>
      {fieldLogOpen && (
        <FieldLogSheet
          isDesktop={isDesktop}
          activity={githubActivity}
          loading={githubLoading}
          onClose={() => setFieldLogOpen(false)}
        />
      )}
    </AnimatePresence>,
    document.body,
  )
}
