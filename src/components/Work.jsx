import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'framer-motion'
import { useUI } from '../context/useUI'
import { highlights, projects } from '../data/projects'
import { timeAgo } from '../lib/ambient'
import { repoPulseForUrl } from '../lib/github'
import { useIsDesktop } from '../lib/useIsDesktop'
import ProjectDialog, { Cover } from './ProjectDialog'

function Card({ project, index, pushedAt, onOpen }) {
  return (
    <li className="card rise" style={{ '--d': `${index * 0.06}s`, '--wash': project.wash }}>
      <div className="art">
        {project.image ? (
          <img
            src={project.image}
            alt={project.imageAlt ?? `${project.title} preview`}
            width={1600}
            height={1000}
            loading={index < 4 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : (
          <div className="art-cover">
            <Cover cover={project.cover} />
          </div>
        )}
        {project.imageNote && <span className="art-note">{project.imageNote}</span>}
        <span className="art-go" aria-hidden="true">
          ↗
        </span>
      </div>

      <h3>
        {/* The button stretches over the whole card. */}
        <button type="button" aria-haspopup="dialog" onClick={() => onOpen(project.id)}>
          {project.title}
        </button>
        <span>{project.tag}</span>
      </h3>
      <p>{project.blurb}</p>
      {(project.metrics || pushedAt) && (
        <div className="card-nums">
          {project.metrics?.map((m) => (
            <span key={m.label}>
              <b>{m.value}</b> {m.label}
            </span>
          ))}
          {pushedAt && <span>Pushed {timeAgo(pushedAt)}</span>}
        </div>
      )}
    </li>
  )
}

export default function Work() {
  const { githubActivity, setFieldLogOpen } = useUI()
  const [openId, setOpenId] = useState(null)
  const isDesktop = useIsDesktop()
  const openIndex = projects.findIndex((p) => p.id === openId)
  const step = (dir) => setOpenId(projects[(openIndex + dir + projects.length) % projects.length].id)
  const close = useCallback(() => setOpenId(null), [])

  return (
    <>
      <h2 className="sr-only">Work</h2>
      <ul className="grid-cards" aria-label="Projects">
        {projects.map((project, i) => (
          <Card
            key={project.id}
            project={project}
            index={i}
            pushedAt={repoPulseForUrl(githubActivity?.repoPulse, project.github)?.pushedAt}
            onOpen={setOpenId}
          />
        ))}
      </ul>

      <section className="panel numbers" aria-label="In numbers">
        <dl>
          {highlights.items.map((item) => (
            <div key={item.label}>
              <dt>
                {item.value}
                {item.unit}
              </dt>
              <dd>{item.label}</dd>
            </div>
          ))}
        </dl>
        <p>
          {highlights.source}. {highlights.scope}.
        </p>
      </section>

      <div className="more">
        <button type="button" className="chip-btn" onClick={() => setFieldLogOpen(true)}>
          Field log: what I've been committing ↗
        </button>
        <a className="chip-btn" href="https://github.com/Dominic62q" target="_blank" rel="noopener noreferrer">
          All on GitHub ↗
        </a>
      </div>

      {/* Portalled so it sits above the page's own stacking context. */}
      {createPortal(
        <AnimatePresence>
          {openIndex >= 0 && (
            <ProjectDialog
              project={projects[openIndex]}
              index={openIndex}
              total={projects.length}
              isDesktop={isDesktop}
              onClose={close}
              onStep={step}
            />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
