import { useAccraClock } from '../lib/accra'
import { useUI } from '../context/useUI'
import Decode from './Decode'
import { ListeningLine } from './Listening'

const links = [
  ['Email', 'mailto:dominicquainoo62@gmail.com'],
  ['GitHub', 'https://github.com/Dominic62q'],
  ['LinkedIn', 'https://www.linkedin.com/in/dominic-amuah-bb116428b'],
]

// The left column: who I am, what I'm on, and where to find me.
export default function Profile({ ready, play, music }) {
  const { label: time, hour } = useAccraClock()
  const { setPaletteOpen } = useUI()

  return (
    <aside className="profile">
      <header>
        <h1>Dominic Amuah</h1>
        <p className="profile-role">Software developer, Accra</p>
      </header>

      <div className="bio">
        <Decode ready={ready} play={play}>
          I work at Rigelis, mostly on backends in Django and Node.js, and the React or Vue that goes with them.
        </Decode>
        <Decode ready={ready} play={play} delay={350}>
          Most of my time goes into <b>RigelOS</b>, pharmacy software used in over <b>320&nbsp;pharmacies</b>. I've
          worked on its supplier ordering, prescriptions and payments.
        </Decode>
        <ListeningLine music={music} />
      </div>

      <p className="signature" aria-hidden="true">
        Dominic
      </p>

      <div className="profile-foot">
        <p>
          Open to backend and full-stack roles.
          <br />
          It's {time} in Accra, so I'm probably {hour >= 8 && hour < 23 ? 'awake' : 'asleep'}.
        </p>
        <div className="profile-links">
          {links.map(([label, href]) => (
            <a
              key={label}
              href={href}
              target={href.startsWith('mailto') ? undefined : '_blank'}
              rel="noopener noreferrer"
            >
              {label}
            </a>
          ))}
          <a href="/documents/Dominic-Amuah-Resume.pdf" download="Dominic-Amuah-Resume.pdf">
            Résumé
          </a>
          <button type="button" onClick={() => setPaletteOpen(true)}>
            Search <kbd>⌘K</kbd>
          </button>
        </div>
      </div>
    </aside>
  )
}
