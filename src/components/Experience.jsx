import { experiences } from '../data/experience'

const certifications = [
  'ALX Software Engineering Program: Python Backend Development',
  'ALX Cybersecurity Program',
  'ALX Professional Foundations',
]

const languages = [
  { lang: 'English', level: 'Expert' },
  { lang: 'Twi', level: 'Expert' },
  { lang: 'French', level: 'Intermediate' },
]

export default function Experience() {
  return (
    <div className="stack-list">
      <h2 className="sr-only">Experience and education</h2>

      {experiences.map((job, i) => (
        <article key={job.id} className="panel rise" style={{ '--d': `${i * 0.06}s` }}>
          <h3>
            {job.role} · {job.company}
          </h3>
          <p className="panel-meta">{job.period}</p>
          <ul className="bullets">
            {job.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        </article>
      ))}

      <article className="panel rise" style={{ '--d': '0.12s' }}>
        <h3>Education</h3>
        <p>BSc Biological Sciences (Biochemistry &amp; Plant Biology)</p>
        <p className="panel-meta">University of Ghana · 2021 – 2024</p>
      </article>

      <article className="panel rise" style={{ '--d': '0.18s' }}>
        <h3>Certifications</h3>
        <ul>
          {certifications.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </article>

      <article className="panel rise" style={{ '--d': '0.24s' }}>
        <h3>Languages</h3>
        <p>{languages.map(({ lang, level }) => `${lang} (${level})`).join(' · ')}</p>
      </article>
    </div>
  )
}
