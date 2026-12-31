import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Music2 } from 'lucide-react'
import { motion } from 'framer-motion'
import MobileIsland from './MobileIsland'

const MUSIC_REFRESH_INTERVAL = 5_000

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

function MusicPanel({ track, progressPercent }) {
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

export default function NowPlaying() {
  const [track, setTrack] = useState(null)
  const [loading, setLoading] = useState(true)
  const [elapsedMs, setElapsedMs] = useState(0)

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
    } catch {
      setTrack(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const first = window.setTimeout(() => void loadTrack(), 0)
    const interval = window.setInterval(loadTrack, MUSIC_REFRESH_INTERVAL)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(interval)
    }
  }, [loadTrack])

  // Move the progress bar between polls.
  useEffect(() => {
    if (!track?.durationMs) return undefined
    const tick = window.setInterval(() => {
      setElapsedMs((current) => Math.min(track.durationMs, current + 1000))
    }, 1000)
    return () => window.clearInterval(tick)
  }, [track])

  const progressPercent = track?.durationMs ? Math.min(100, (elapsedMs / track.durationMs) * 100) : 0

  if (loading) return null

  return (
    <>
      <MobileIsland track={track} progressPercent={progressPercent} elapsedMs={elapsedMs} />
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 hidden justify-start px-4 sm:flex md:px-10">
        <div className="pointer-events-auto w-fit max-w-full">
          <MusicPanel track={track} progressPercent={progressPercent} />
        </div>
      </div>
    </>
  )
}
