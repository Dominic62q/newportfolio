import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { useUI } from '../context/useUI'
import { timeAgo } from '../lib/ambient'
import { repoPulseForUrl } from '../lib/github'
import { useIsDesktop } from '../lib/useIsDesktop'
import { useModalA11y } from '../lib/useModalA11y'
import Reveal from './Reveal'
import Section from './Section'
import { TechLogo } from './TechLogo'
import { highlights, projects } from '../data/projects'

const EASE = [0.22, 1, 0.36, 1]
const pad = (n) => String(n).padStart(2, '0')

function Flag({ children }) {
  return (
    <span className="rounded-full border border-signal/40 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-signal">
      {children}
    </span>
  )
}

function Flags({ project }) {
  if (!project.staging && !project.contributor && !project.desktopOnly) return null
  return (
    <span className="flex flex-wrap items-center gap-2">
      {project.staging && <Flag>Staging</Flag>}
      {project.contributor && <Flag>Contributor</Flag>}
      {project.desktopOnly && <Flag>Desktop-first</Flag>}
    </span>
  )
}

// What the fake browser bar says above each preview.
function frameLabel(project) {
  if (project.frameLabel) return project.frameLabel
  if (project.staging) return 'staging server'
  if (project.demo) return new URL(project.demo).host.replace(/^www\./, '')
  if (project.github) return `github.com${new URL(project.github).pathname}`
  return 'private'
}

// Covers for work that has nothing to screenshot (a CLI, a desktop app).
// They show real commands and facts, never an invented interface.
function Cover({ cover }) {
  if (cover.kind === 'terminal') {
    return (
      <div className="flex h-full flex-col justify-center gap-[0.7em] bg-[oklch(0.17_0.012_70)] px-[7%] font-mono text-[clamp(11px,1.35vw,15px)] leading-snug text-[oklch(0.9_0.012_85)]">
        {cover.lines.map((line) => (
          <p key={line} className={line.startsWith('#') ? 'text-[oklch(0.62_0.012_80)]' : ''}>
            {line.startsWith('$') ? (
              <>
                <span className="text-[oklch(0.74_0.16_268)]">$</span>
                {line.slice(1)}
              </>
            ) : (
              line
            )}
          </p>
        ))}
        <span aria-hidden="true" className="mt-1 inline-block h-[1.1em] w-[0.55em] bg-[oklch(0.9_0.012_85)]" />
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col justify-between bg-signal p-[7%] text-signal-ink">
      <p className="display text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[0.95]">
        {cover.lines[0]}
        <br />
        <em className="!text-signal-ink/80">{cover.lines[1]}</em>
      </p>
      <p className="eyebrow !text-signal-ink/75">{cover.meta}</p>
    </div>
  )
}

// A project's preview inside a quiet browser frame.
function Preview({ project, sizes, eager = false, zoom = true }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-rule bg-paper-deep shadow-[0_24px_60px_-32px_rgb(0_0_0/0.35)] transition-shadow duration-500 group-hover:shadow-[0_32px_70px_-30px_rgb(0_0_0/0.45)]">
      <div className="flex h-8 items-center gap-1.5 border-b border-rule px-3">
        <span className="size-2 rounded-full bg-rule" />
        <span className="size-2 rounded-full bg-rule" />
        <span className="size-2 rounded-full bg-rule" />
        <span className="ml-3 min-w-0 truncate font-mono text-[10.5px] tracking-[0.02em] text-mute">{frameLabel(project)}</span>
      </div>
      <div className="relative aspect-[16/10] overflow-hidden">
        {project.image ? (
          <img
            src={project.image}
            alt={project.imageAlt ?? `${project.title} preview`}
            width={1600}
            height={1000}
            sizes={sizes}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className={`size-full object-cover object-top ${zoom ? 'transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.035]' : ''}`}
          />
        ) : (
          project.cover && <Cover cover={project.cover} />
        )}
        {project.imageNote && (
          <span className="absolute bottom-3 left-3 rounded-full bg-paper/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink backdrop-blur-sm">
            {project.imageNote}
          </span>
        )}
      </div>
    </div>
  )
}

function ProjectLinks({ project }) {
  const linkClass =
    'link-u inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-ink hover:text-signal'
  return (
    <div className="flex flex-wrap items-center gap-x-7">
      {project.demo && (
        <a
          href={project.demo}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
          aria-label={`${project.staging ? 'Staging' : 'Live'} site for ${project.title}`}
        >
          {project.staging ? 'View staging' : 'Visit live site'} ↗
        </a>
      )}
      {project.github && (
        <a
          href={project.github}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
          aria-label={`Source code for ${project.title} on GitHub`}
        >
          Source on GitHub ↗
        </a>
      )}
      {!project.demo && !project.github && <span className="py-3 text-sm text-mute">Private codebase</span>}
    </div>
  )
}

// A number set in the display serif, with an optional smaller unit ("1.75" + "M").
function Figure({ value, unit, className = '' }) {
  return (
    <span className={`display tabular-nums ${className}`}>
      {value}
      {unit && <span className="ml-0.5 text-[0.5em] text-mute">{unit}</span>}
    </span>
  )
}

// Section-level proof strip under "Things I've built.": four figures between hairlines.
function Highlights() {
  return (
    <Reveal y={14} className="mb-16 lg:mb-24">
      <dl className="grid grid-cols-2 border-y border-rule lg:grid-cols-4">
        {highlights.items.map((item, i) => (
          <div
            key={item.label}
            className={`py-6 pr-5 lg:py-8 ${i % 2 === 1 ? 'border-l border-rule pl-5' : ''} ${i > 0 ? 'lg:border-l lg:border-rule lg:pl-6' : ''} ${i > 1 ? 'border-t border-rule lg:border-t-0' : ''}`}
          >
            <dt className="sr-only">{item.label}</dt>
            <dd>
              <Figure value={item.value} unit={item.unit} className="block text-[clamp(2.5rem,4.6vw,4rem)] leading-[0.9]" />
              <span className="mt-3 block max-w-[24ch] text-sm leading-snug text-mute">{item.label}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1">
        <p className="eyebrow !normal-case !tracking-[0.02em]">{highlights.source}</p>
        <p className="eyebrow !normal-case !tracking-[0.02em]">{highlights.scope}</p>
      </div>
    </Reveal>
  )
}

// Three small figures under a card's summary.
function CardMetrics({ metrics }) {
  if (!metrics?.length) return null
  return (
    <span className="mt-5 flex flex-wrap gap-x-7 gap-y-3 border-t border-rule pt-4">
      {metrics.map((m) => (
        <span key={m.label} className="block">
          <span className="display block text-[1.75rem] leading-none tabular-nums">{m.value}</span>
          <span className="mt-1.5 block text-xs text-mute">{m.label}</span>
        </span>
      ))}
    </span>
  )
}

function Role({ role, className = '' }) {
  if (!role) return null
  return (
    <span className={`flex items-baseline gap-2 text-sm leading-snug ${className}`}>
      <span className="eyebrow shrink-0 !text-signal">My role</span>
      <span className="text-ink">{role}</span>
    </span>
  )
}

// Stat tiles in the case study. The scope tag says whose numbers these are.
function Scale({ scale }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="eyebrow">At scale</p>
        <span className="rounded-full border border-rule px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-mute">
          {scale.scope}
        </span>
      </div>
      <dl className={`mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule ${scale.items.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
        {scale.items.map((item) => (
          <div key={item.label} className="bg-paper px-4 py-4">
            <dt className="sr-only">{item.label}</dt>
            <dd>
              <span className="display block text-[2rem] leading-none tabular-nums">{item.value}</span>
              <span className="mt-2 block text-[13px] leading-snug text-mute">{item.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// My measured improvement: before and after as two bars on the same scale.
function Impact({ impact }) {
  const ratio = impact.after / impact.before
  const factor = (impact.before / impact.after).toFixed(1)
  return (
    <div className="grid gap-6 rounded-xl bg-paper-deep p-5 sm:p-6 md:grid-cols-[1fr_1.05fr] md:items-center">
      <div>
        <p className="eyebrow !text-signal">My contribution</p>
        <p className="mt-2 text-[15px] leading-relaxed">{impact.text}</p>
      </div>
      <figure className="grid grid-cols-[1fr_auto] items-center gap-5">
        <div className="space-y-2.5">
          <figcaption className="eyebrow mb-3">{impact.label}</figcaption>
          {[
            ['Before', impact.before, 1, 'bg-mute'],
            ['After', impact.after, ratio, 'bg-signal'],
          ].map(([name, value, scale, color]) => (
            <div key={name} className="grid grid-cols-[3.25rem_1fr_2.5rem] items-center gap-3 font-mono text-[11px] text-mute">
              <span>{name}</span>
              <span className="h-3 overflow-hidden rounded-[3px] bg-rule">
                <motion.span
                  className={`block h-full origin-left rounded-[3px] ${color}`}
                  initial={{ transform: 'scaleX(1)' }}
                  animate={{ transform: `scaleX(${scale})` }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.35 }}
                />
              </span>
              <span className="text-right text-ink">
                {value}
                {impact.unit}
              </span>
            </div>
          ))}
        </div>
        <p className="display text-[2.75rem] leading-none text-signal" aria-label={`${factor} times faster`}>
          {factor}×
        </p>
      </figure>
    </div>
  )
}

function Engineering({ engineering }) {
  const parts = [
    ['Challenge', engineering.challenge],
    ['Approach', engineering.approach],
    ['Trade-off', engineering.tradeoff],
  ]
  return (
    <div className="grid gap-x-8 gap-y-7 md:grid-cols-3">
      {parts.map(([title, text], i) => (
        <div key={title} className={`border-t-2 pt-3.5 ${i === 2 ? 'border-signal' : 'border-ink'}`}>
          <p className={`eyebrow ${i === 2 ? '!text-signal' : ''}`}>{title}</p>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-mute">{text}</p>
        </div>
      ))}
    </div>
  )
}

// Only the big blocks animate (not every list item), and they use a full
// `transform` string so Motion can run them on the compositor. Keeping the
// whole cascade under ~0.7s makes the case study feel instant to open.
const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } },
}
const rise = {
  hidden: { opacity: 0, transform: 'translateY(10px)' },
  show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.45, ease: EASE } },
}

// Case-study body inside the dialog.
function Detail({ project }) {
  return (
    <motion.div initial="hidden" animate="show" variants={stagger}>
      <motion.div variants={rise}>
        <Preview project={project} sizes="(min-width: 1024px) 832px, 100vw" eager zoom={false} />
      </motion.div>

      <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <motion.div variants={rise}>
          <Flags project={project} />
          <p className="mt-4 text-[17px] leading-[1.65]">{project.summary}</p>
          <Role role={project.role} className="mt-4" />
          {project.problem && (
            <figure className="mt-7 border-l-2 border-signal pl-5">
              <figcaption className="eyebrow mb-2 !text-signal">The problem</figcaption>
              <blockquote className="font-serif text-[1.3rem] italic leading-[1.3]">{project.problem}</blockquote>
            </figure>
          )}
        </motion.div>

        {project.features?.length > 0 && <motion.div variants={rise}>
          <p className="eyebrow mb-4">What I did</p>
          <ol className="space-y-3">
            {project.features.map((feature, i) => (
              <li key={feature} className="grid grid-cols-[2rem_1fr] text-[15px] leading-relaxed text-mute">
                <span className="eyebrow pt-[3px]">{pad(i + 1)}</span>
                {feature}
              </li>
            ))}
          </ol>
        </motion.div>}
      </div>

      {(project.scale || project.impact) && (
        <motion.div variants={rise} className="mt-10 space-y-6">
          {project.scale && <Scale scale={project.scale} />}
          {project.impact && <Impact impact={project.impact} />}
        </motion.div>
      )}

      {project.engineering && (
        <motion.div variants={rise} className="mt-10">
          <Engineering engineering={project.engineering} />
        </motion.div>
      )}

      <motion.div variants={rise}>
        {project.source && (
          <p className="mt-8 border-t border-rule pt-3 font-mono text-[10.5px] leading-relaxed text-mute">Source: {project.source}</p>
        )}
        <div className="mt-8 flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <TechLogo key={tech} name={tech} />
          ))}
        </div>

        {project.desktopOnly && (
          <p className="mt-6 text-sm text-mute">
            Built mainly for PC viewing; the mobile layout is still in progress.
          </p>
        )}

        <div className="mt-6 border-t border-rule pt-2">
          <ProjectLinks project={project} />
        </div>
      </motion.div>
    </motion.div>
  )
}

// Case study: a bottom sheet on touch layouts (drag the handle down to close),
// a centred dialog on desktop (arrow keys step between projects).
function ProjectDialog({ project, index, total, isDesktop, onClose, onStep }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const bodyRef = useRef(null)
  const controls = useDragControls()
  useModalA11y(true, dialogRef, closeRef)

  // Reset scroll when stepping to another project. Skipped on first mount: the
  // body already starts at the top, and scrollTo would force a layout mid-open.
  const shownId = useRef(project.id)
  useEffect(() => {
    if (shownId.current === project.id) return
    shownId.current = project.id
    bodyRef.current?.scrollTo({ top: 0 })
  }, [project.id])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose()
    if (e.key === 'ArrowRight') onStep(1)
    if (e.key === 'ArrowLeft') onStep(-1)
  }

  const motionProps = isDesktop
    ? {
        initial: { opacity: 0, y: 24, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 16, scale: 0.98 },
        transition: { duration: 0.45, ease: EASE },
      }
    : {
        initial: { y: '100%' },
        animate: { y: 0 },
        exit: { y: '100%' },
        transition: { duration: 0.5, ease: EASE },
        drag: 'y',
        dragListener: false,
        dragControls: controls,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.6 },
        onDragEnd: (_, info) => (info.offset.y > 110 || info.velocity.y > 600) && onClose(),
      }

  const stepClass =
    'inline-flex min-h-11 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-mute hover:text-ink'

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 z-[74] bg-ink/60"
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
        aria-label={project.title}
        onKeyDown={onKeyDown}
        className="fixed inset-x-0 bottom-0 z-[75] mx-auto flex max-h-[92svh] max-w-2xl flex-col rounded-t-[1.5rem] border border-b-0 border-rule bg-paper shadow-[0_-20px_60px_-20px_rgb(0_0_0/0.45)] lg:inset-0 lg:my-auto lg:h-fit lg:max-h-[90vh] lg:max-w-[56rem] lg:rounded-2xl lg:border-b lg:shadow-[0_40px_120px_-40px_rgb(0_0_0/0.55)]"
        {...motionProps}
      >
        <div
          className="shrink-0 touch-none px-6 pb-4 pt-3 lg:touch-auto lg:px-10 lg:pt-7"
          onPointerDown={(e) => !isDesktop && controls.start(e)}
        >
          <span aria-hidden="true" className="mx-auto mb-4 block h-1 w-10 rounded-full bg-rule lg:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow mb-1.5">
                Case {pad(index + 1)} / {pad(total)}
              </p>
              <h3 className="display text-[1.9rem] leading-[1.05] lg:text-[2.6rem]">{project.title}</h3>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close project"
              className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full font-mono text-sm text-mute transition-colors hover:bg-paper-deep hover:text-ink"
            >
              ✕
            </button>
          </div>
        </div>

        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-rule px-6 pb-8 pt-6 lg:px-10 lg:pt-8">
          <Detail key={project.id} project={project} />
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-rule px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-10">
          <button type="button" onClick={() => onStep(-1)} className={stepClass}>
            ← Prev
          </button>
          <span className="eyebrow hidden lg:inline">Use ← → to browse</span>
          <button type="button" onClick={() => onStep(1)} className={stepClass}>
            Next →
          </button>
        </div>
      </motion.div>
    </>
  )
}

const ProjectCard = memo(function ProjectCard({ project, index, wide, className = '', pulse, onOpen }) {
  return (
    <Reveal as="li" delay={(index % 3) * 0.07} y={22} className={`${wide ? 'md:col-span-2 lg:col-span-3' : ''} ${className}`}>
      <button
        type="button"
        onClick={() => onOpen(project.id)}
        aria-haspopup="dialog"
        className={`group block w-full cursor-pointer text-left ${wide ? 'lg:grid lg:grid-cols-12 lg:items-end lg:gap-12' : ''}`}
      >
        <div className={`transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-1 ${wide ? 'lg:col-span-8' : ''}`}>
          <Preview
            project={project}
            sizes={wide ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'}
            eager={index === 0}
          />
        </div>

        <div className={`mt-6 grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-3 ${wide ? 'lg:col-span-4 lg:mt-0 lg:pb-2' : ''}`}>
          <span className="eyebrow transition-colors duration-300 group-hover:!text-signal">{pad(index + 1)}</span>
          <span className="min-w-0">
            <span
              className={`display block leading-[1.02] transition-colors duration-300 group-hover:text-signal ${
                wide ? 'text-[clamp(2rem,3.6vw,3.25rem)]' : 'text-[clamp(1.75rem,2.6vw,2.4rem)]'
              }`}
            >
              {project.title}
            </span>
            <span className="mt-3 line-clamp-2 block text-[15px] leading-relaxed text-mute">{project.summary}</span>
            {project.contributor && <Role role={project.role} className="mt-3" />}
            <CardMetrics metrics={project.metrics} />
            <span className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="eyebrow !normal-case !tracking-[0.04em]">{project.stack.slice(0, 3).join(' · ')}</span>
              {pulse?.pushedAt && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-mute">
                  <span className="size-1.5 rounded-full bg-signal" aria-hidden="true" />
                  Pushed {timeAgo(pulse.pushedAt)}
                </span>
              )}
              <Flags project={project} />
            </span>
          </span>
          <span
            aria-hidden="true"
            className="font-mono text-lg text-mute transition-[transform,color] duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal"
          >
            ↗
          </span>
        </div>
      </button>
    </Reveal>
  )
})

// The smaller projects: one line each, opening the same case study.
const ProjectRow = memo(function ProjectRow({ project, index, onOpen }) {
  return (
    <li className="border-b border-rule">
      <button
        type="button"
        onClick={() => onOpen(project.id)}
        aria-haspopup="dialog"
        className="group grid w-full cursor-pointer grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-3 py-6 text-left md:grid-cols-[1.75rem_13rem_1fr_auto] md:gap-x-8"
      >
        <span className="eyebrow transition-colors group-hover:!text-signal">{pad(index + 1)}</span>
        <span className="display text-[1.75rem] leading-[1.05] transition-colors group-hover:text-signal">{project.title}</span>
        <span className="col-start-2 row-start-2 mt-2 md:col-start-3 md:row-start-1 md:mt-0">
          <span className="block text-[15px] leading-relaxed text-mute">{project.summary}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="eyebrow !normal-case !tracking-[0.04em]">{project.stack.slice(0, 3).join(' · ')}</span>
            <Flags project={project} />
          </span>
        </span>
        <span
          aria-hidden="true"
          className="col-start-3 row-start-1 font-mono text-lg text-mute transition-colors group-hover:text-signal md:col-start-4"
        >
          ↗
        </span>
      </button>
    </li>
  )
})

const featured = projects.filter((p) => p.featured)
const more = projects.filter((p) => !p.featured)

export default function Projects() {
  const { githubActivity, setFieldLogOpen } = useUI()
  const [openId, setOpenId] = useState(null)
  const isDesktop = useIsDesktop()
  const openIndex = projects.findIndex((p) => p.id === openId)
  const step = (dir) => setOpenId(projects[(openIndex + dir + projects.length) % projects.length].id)
  const close = useCallback(() => setOpenId(null), [])

  return (
    <Section
      id="projects"
      index="02"
      label="Selected work"
      title="Things I've *built.*"
      aside={
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => setFieldLogOpen(true)}
            className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-signal/35 bg-signal/10 px-3 py-1 !text-signal transition-colors hover:border-signal hover:bg-signal hover:!text-signal-ink"
          >
            Field log ↗
          </button>
          <a
            href="https://github.com/Dominic62q"
            target="_blank"
            rel="noopener noreferrer"
            className="eyebrow link-u hidden hover:!text-signal sm:inline"
          >
            All on GitHub ↗
          </a>
        </div>
      }
    >
      <Highlights />
      <ul className="grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-20" aria-label="Featured projects">
        {featured.map((project, i) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={i}
            wide={i === 0}
            // Three small cards on a two-column grid: the last one takes the full row.
            className={i === featured.length - 1 ? 'md:col-span-2 lg:col-span-1' : ''}
            pulse={repoPulseForUrl(githubActivity?.repoPulse, project.github)}
            onOpen={setOpenId}
          />
        ))}
      </ul>

      <p className="eyebrow mt-20 border-b border-rule pb-3">More work</p>
      <ul aria-label="More projects">
        {more.map((project, i) => (
          <ProjectRow key={project.id} project={project} index={featured.length + i} onOpen={setOpenId} />
        ))}
      </ul>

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
    </Section>
  )
}
