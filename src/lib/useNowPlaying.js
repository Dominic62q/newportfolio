import { useCallback, useEffect, useState } from 'react'

const REFRESH_MS = 5_000

// Polls Spotify and moves the progress along between polls.
export function useNowPlaying() {
  const [track, setTrack] = useState(null)
  const [loading, setLoading] = useState(true)
  const [elapsedMs, setElapsedMs] = useState(0)

  const load = useCallback(async () => {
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
      const next = payload.isPlaying ? payload.track : null
      setTrack(next)
      setElapsedMs(next?.progressMs ?? 0)
    } catch {
      setTrack(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0)
    const interval = window.setInterval(load, REFRESH_MS)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(interval)
    }
  }, [load])

  useEffect(() => {
    if (!track?.durationMs) return undefined
    const tick = window.setInterval(() => {
      setElapsedMs((current) => Math.min(track.durationMs, current + 1000))
    }, 1000)
    return () => window.clearInterval(tick)
  }, [track])

  const percent = track?.durationMs ? Math.min(100, (elapsedMs / track.durationMs) * 100) : 0

  return { track, loading, percent }
}
