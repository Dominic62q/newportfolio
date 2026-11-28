import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Music2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useUI } from '../context/useUI'
import { describeWeather, timeAgo } from '../lib/ambient'
import MobileIsland from './MobileIsland'
import WeatherGlyph from './WeatherGlyph'

const MUSIC_REFRESH_INTERVAL = 5_000
const WEATHER_REFRESH_INTERVAL = 10 * 60_000
const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=5.6037&longitude=-0.1870&current=temperature_2m,apparent_temperature,weather_code&timezone=Africa%2FAccra'

const PANEL_LABELS = {
  commits: 'Shipping and GitHub Field Log',
  weather: 'Accra weather',
  music: 'Spotify soundtrack',
}

function Equalizer({ muted = false }) {
  return (
    <span className={`flex items-end gap-0.5 ${muted ? 'opacity-40' : ''}`} aria-hidden="true">
      <span className="h-1.5 w-0.5 animate-pulse rounded-full bg-signal" />
      <span className="h-3 w-0.5 animate-pulse rounded-full bg-signal [animation-delay:120ms]" />
      <span className="h-2 w-0.5 animate-pulse rounded-full bg-signal [animation-delay:240ms]" />
      <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-signal [animation-delay:360ms]" />
    </span>
  )
}

function SparkIcon() {
  return (
    <span className="flex h-3.5 items-end gap-[2px] px-0.5" aria-hidden="true">
      <span className="h-1.5 w-[2.5px] origin-bottom rounded-full bg-signal transition-transform duration-300 group-hover:scale-y-125" />
      <span className="h-3.5 w-[2.5px] origin-bottom rounded-full bg-signal transition-transform duration-300 group-hover:scale-y-75" />
      <span className="h-2.5 w-[2.5px] origin-bottom rounded-full bg-signal transition-transform duration-300 group-hover:scale-y-125" />
    </span>
  )
}

function PillShell({ children, onPauseChange }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 hidden justify-start px-4 sm:flex md:px-10">
      <div
        className="pointer-events-auto flex w-fit max-w-full items-center gap-2"
        onMouseEnter={() => onPauseChange(true)}
        onMouseLeave={() => onPauseChange(false)}
        onFocusCapture={() => onPauseChange(true)}
        onBlurCapture={() => onPauseChange(false)}
      >
        {children}
      </div>
    </div>
  )
}

function AlbumArt({ imageUrl }) {
  return (
    <div className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper-deep text-signal ring-1 ring-rule">
      {imageUrl ? (
        <img src={imageUrl} alt="" className="size-full object-cover" />
      ) : (
        <Music2 className="size-3.5" aria-hidden="true" />
      )}
    </div>
  )
}

function Slide({ children, panel, reducedMotion }) {
  const isWeather = panel === 'weather'

  return (
    <motion.div
      key={panel}
      initial={{ opacity: 0, x: reducedMotion ? 0 : isWeather ? 18 : -18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: reducedMotion ? 0 : isWeather ? -18 : 18 }}
      transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

function MusicPanel({ track, progressPercent, loading }) {
  if (loading) {
    return (
      <div className="flex min-h-11 items-center gap-2.5 rounded-full border border-rule bg-paper/85 px-3.5 backdrop-blur-xl">
        <div className="size-7 shrink-0 animate-pulse rounded-full bg-rule" />
        <div className="h-2.5 w-32 animate-pulse rounded-full bg-rule" />
        <span className="ml-auto size-1.5 animate-pulse rounded-full bg-rule" />
      </div>
    )
  }

  if (!track) {
    return (
      <div
        className="flex min-h-11 items-center justify-between gap-3 rounded-full border border-rule bg-paper/85 px-3.5 backdrop-blur-xl"
        role="group"
        aria-label="Spotify is offline"
      >
        <span className="flex min-w-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          <Equalizer muted />
          <span className="truncate">Dominic&apos;s soundtrack</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-mute">
          <span className="size-1.5 rounded-full bg-mute/50" />
          Offline
        </span>
      </div>
    )
  }

  return (
    <motion.a
      href={track.url || 'https://open.spotify.com'}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Currently listening to ${track.name} by ${track.artist} on Spotify`}
      className="group relative flex min-h-11 max-w-[calc(100vw-6rem)] items-center gap-2.5 overflow-hidden rounded-full border border-signal/40 bg-paper/85 px-2.5 pr-3.5 backdrop-blur-xl transition-colors hover:border-signal"
    >
      <AlbumArt imageUrl={track.imageUrl} />
      <span className="hidden items-center sm:inline-flex">
        <Equalizer />
      </span>

      <span className="flex min-w-0 max-w-[18rem] items-center gap-1.5 text-left">
        <span className="shrink-0 text-[9px] font-bold uppercase tracking-[0.12em] text-signal">
          Now playing
        </span>
        <span className="min-w-0 truncate text-xs font-semibold text-ink">
          {track.name}
        </span>
        <span className="hidden max-w-40 truncate text-xs text-mute md:inline">
          · {track.artist}
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-2 text-[10px] font-medium uppercase tracking-[0.1em] text-mute transition-colors group-hover:text-ink">
        <span className="hidden md:inline">Spotify</span>
        <ExternalLink className="size-3.5 text-signal" aria-hidden="true" />
      </span>

      {track.durationMs ? (
        <span className="absolute inset-x-4 bottom-0 h-0.5 overflow-hidden rounded-full bg-rule" aria-hidden="true">
          <motion.span
            className="block h-full rounded-full bg-signal"
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.6, ease: 'linear' }}
          />
        </span>
      ) : null}
    </motion.a>
  )
}

function WeatherPanel({ weather }) {
  return (
    <div
      className="flex min-h-11 max-w-[calc(100vw-6rem)] items-center gap-2.5 rounded-full border border-rule bg-paper/85 px-3.5 backdrop-blur-xl"
      role="group"
      aria-label={`Current weather in Accra: ${Math.round(weather.temperature)} degrees Celsius, ${describeWeather(weather.code)}`}
    >
      <WeatherGlyph code={weather.code} className="size-4 shrink-0 text-signal" />
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-mute">Accra</span>
      <span className="text-sm font-semibold tabular-nums text-ink">{Math.round(weather.temperature)}°C</span>
      <span className="hidden text-xs text-mute md:inline">{describeWeather(weather.code)}</span>
      <span className="hidden text-xs text-mute lg:inline">Feels {Math.round(weather.apparentTemperature)}°</span>
    </div>
  )
}

function CommitsPanel({ commit, onOpenFieldLog }) {
  const message = commit?.message ?? 'Building and shipping on GitHub'
  const metadata = commit ? timeAgo(commit.createdAt) : '@Dominic62q'

  return (
    <button
      type="button"
      onClick={onOpenFieldLog}
      aria-haspopup="dialog"
      aria-label={
        commit
          ? `Open Field Log. Latest commit: ${commit.message} in ${commit.repo}, ${metadata}`
          : 'Open Field Log for GitHub activity'
      }
      className="group flex min-h-11 max-w-[calc(100vw-6rem)] cursor-pointer items-center gap-2.5 rounded-full border border-signal/35 bg-paper/85 py-1 pl-3 pr-1.5 backdrop-blur-xl transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-signal hover:shadow-[0_14px_32px_-16px_rgb(0_0_0/0.35)]"
    >
      <SparkIcon />
      <span className="flex min-w-0 max-w-[16rem] items-center gap-1.5 text-left md:max-w-[20rem]">
        <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-signal">
          Shipping
        </span>
        <span className="min-w-0 truncate text-xs font-semibold text-ink">
          {message}
        </span>
        <span className="hidden shrink-0 font-mono text-[11px] text-mute md:inline">
          · {metadata}
        </span>
      </span>

      <span className="inline-flex h-8 shrink-0 items-center rounded-full border border-signal/25 bg-signal/10 px-2.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-signal transition-colors duration-200 group-hover:border-signal group-hover:bg-signal group-hover:text-signal-ink">
        Field log ↗
      </span>
    </button>
  )
}

function PanelDots({ rotation, activePanel, onSelect }) {
  if (rotation.length < 2) return null

  return (
    <div
      className="flex h-8 items-center gap-1 rounded-full border border-rule bg-paper/85 px-2 backdrop-blur-xl"
      role="group"
      aria-label="Switch ambient widget"
    >
      {rotation.map((item) => {
        const isCurrent = item === activePanel
        return (
          <button
            key={item}
            type="button"
            onClick={() => onSelect(item)}
            aria-label={`Show ${PANEL_LABELS[item]}`}
            aria-current={isCurrent ? 'true' : undefined}
            title={PANEL_LABELS[item]}
            className="flex h-6 items-center px-0.5"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                isCurrent ? 'w-4 bg-signal' : 'w-1.5 bg-mute/35 hover:bg-mute'
              }`}
            />
          </button>
        )
      })}
    </div>
  )
}

export default function AmbientPill() {
  const { githubActivity, setFieldLogOpen, fieldLogOpen } = useUI()
  const [track, setTrack] = useState(null)
  const [musicLoading, setMusicLoading] = useState(true)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [weather, setWeather] = useState(null)
  const [panel, setPanel] = useState('commits')
  const [paused, setPaused] = useState(false)
  const manualSwitchRef = useRef(false)
  const initialTrackCheckedRef = useRef(false)
  const tickRef = useRef(null)
  const reducedMotion = useReducedMotion()

  const loadTrack = useCallback(async () => {
    try {
      const response = await fetch('/api/spotify-now-playing', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })

      if (response.status === 204 || response.status === 404) {
        setTrack(null)
        return
      }

      if (!response.ok) throw new Error('Spotify request failed')

      const payload = await response.json()
      const nextTrack = payload.isPlaying ? payload.track : null
      setTrack(nextTrack)
      setElapsedMs(nextTrack?.progressMs ?? 0)

      if (!initialTrackCheckedRef.current && nextTrack && !manualSwitchRef.current) {
        setPanel('music')
      }
    } catch {
      setTrack(null)
    } finally {
      initialTrackCheckedRef.current = true
      setMusicLoading(false)
    }
  }, [])

  const loadWeather = useCallback(async () => {
    try {
      const response = await fetch(WEATHER_URL, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })

      if (!response.ok) throw new Error('Weather request failed')

      const payload = await response.json()
      const current = payload.current
      setWeather({
        temperature: current.temperature_2m,
        apparentTemperature: current.apparent_temperature,
        code: current.weather_code,
      })
    } catch {
      setWeather(null)
    }
  }, [])

  useEffect(() => {
    const initialTrackRequest = window.setTimeout(() => {
      void loadTrack()
    }, 0)
    const initialWeatherRequest = window.setTimeout(() => {
      void loadWeather()
    }, 0)
    const trackInterval = window.setInterval(loadTrack, MUSIC_REFRESH_INTERVAL)
    const weatherInterval = window.setInterval(loadWeather, WEATHER_REFRESH_INTERVAL)

    return () => {
      window.clearTimeout(initialTrackRequest)
      window.clearTimeout(initialWeatherRequest)
      window.clearInterval(trackInterval)
      window.clearInterval(weatherInterval)
    }
  }, [loadTrack, loadWeather])

  useEffect(() => {
    window.clearInterval(tickRef.current)
    if (!track?.durationMs) return undefined

    tickRef.current = window.setInterval(() => {
      setElapsedMs((current) => Math.min(track.durationMs, current + 1000))
    }, 1000)

    return () => window.clearInterval(tickRef.current)
  }, [track])

  const latestCommit = githubActivity?.recent?.[0] ?? null
  const rotation = ['commits']
  if (weather) rotation.push('weather')
  rotation.push('music')
  const rotationKey = rotation.join(',')

  useEffect(() => {
    if (rotation.length < 2 || paused || fieldLogOpen) return undefined

    const interval = window.setInterval(() => {
      setPanel((current) => {
        const index = rotation.indexOf(current)
        return rotation[(index + 1) % rotation.length]
      })
    }, 8_000)

    return () => window.clearInterval(interval)
  }, [rotationKey, paused, fieldLogOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  const progressPercent = track?.durationMs
    ? Math.min(100, (elapsedMs / track.durationMs) * 100)
    : 0
  const visiblePanel = rotation.includes(panel) ? panel : 'commits'

  const selectPanel = (next) => {
    manualSwitchRef.current = true
    setPanel(next)
  }

  return (
    <>
      <MobileIsland
        track={track}
        progressPercent={progressPercent}
        elapsedMs={elapsedMs}
        loading={musicLoading}
        weather={weather}
        commit={latestCommit}
      />
      <PillShell onPauseChange={setPaused}>
        <AnimatePresence initial={false} mode="wait">
          {visiblePanel === 'weather' && weather ? (
            <Slide key="weather" panel="weather" reducedMotion={reducedMotion}>
              <WeatherPanel weather={weather} />
            </Slide>
          ) : visiblePanel === 'music' ? (
            <Slide key="music" panel="music" reducedMotion={reducedMotion}>
              <MusicPanel
                track={track}
                progressPercent={progressPercent}
                loading={musicLoading}
              />
            </Slide>
          ) : (
            <Slide key="commits" panel="commits" reducedMotion={reducedMotion}>
              <CommitsPanel
                commit={latestCommit}
                onOpenFieldLog={() => setFieldLogOpen(true)}
              />
            </Slide>
          )}
        </AnimatePresence>
        <PanelDots
          rotation={rotation}
          activePanel={visiblePanel}
          onSelect={selectPanel}
        />
      </PillShell>
    </>
  )
}
