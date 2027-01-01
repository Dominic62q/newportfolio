import { Music2 } from 'lucide-react'

const spotifyUrl = (track) => track.url || 'https://open.spotify.com'

function Bars() {
  return (
    <span className="bars" aria-hidden="true">
      {[0.9, 0.6, 1.1, 0.75].map((seconds, i) => (
        <span key={seconds} style={{ animation: `eq ${seconds}s ease-in-out ${i * 0.11}s infinite` }} />
      ))}
    </span>
  )
}

// The line in the bio that says what is on.
export function ListeningLine({ music }) {
  const { track, loading } = music
  if (loading) return <p className="listening">&nbsp;</p>
  if (!track) return <p className="listening">Nothing is playing on my Spotify right now.</p>
  return (
    <p className="listening">
      Right now I'm listening to{' '}
      <a href={spotifyUrl(track)} target="_blank" rel="noopener noreferrer">
        {track.name}
      </a>{' '}
      by {track.artist}. <Bars />
    </p>
  )
}

// A spinning record with the song's progress around it. Only there while music plays.
export function Disc({ music, className = '' }) {
  const { track, percent } = music
  if (!track) return null
  const label = `Now playing: ${track.name} by ${track.artist}. Open in Spotify`
  return (
    <a
      href={spotifyUrl(track)}
      target="_blank"
      rel="noopener noreferrer"
      className={`round disc ${className}`}
      aria-label={label}
      title={label}
    >
      <span className="disc-art">
        {track.imageUrl ? <img src={track.imageUrl} alt="" /> : <Music2 className="size-4" aria-hidden="true" />}
      </span>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="16.5" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - percent} />
      </svg>
    </a>
  )
}
