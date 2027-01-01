import { stackGroups } from '../data/stack'
import { TechLogo } from './TechLogo'

export default function Stack() {
  return (
    <div className="stack-list">
      <h2 className="sr-only">Stack</h2>
      {stackGroups.map(({ category, items }, i) => (
        <section key={category} className="panel rise" style={{ '--d': `${i * 0.06}s` }}>
          <h3>{category}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {items.map((item) => (
              <TechLogo key={item} name={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
