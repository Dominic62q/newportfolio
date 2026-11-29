import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

// A generative view of the contribution calendar: one plant per day.
// Height follows the day's contribution count, peak days bloom in the signal
// colour, and the plant species follows the repo that day's work landed in.

const SPECIES = ['flower', 'leafy', 'fern', 'sapling']
const SPECIES_LABEL = { flower: 'Flower', leafy: 'Leafy stalk', fern: 'Fern', sapling: 'Sapling' }
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const PAD = 16
const GROW_MS = 2800
const TAU = Math.PI * 2

const GLYPHS = {
  flower: (
    <>
      <path d="M8 15V7" />
      <circle cx="8" cy="5" r="2.4" fill="var(--signal)" stroke="none" />
      <path d="M8 11c-2 0-3-1-3.4-2.2M8 12c2 0 3-1 3.4-2.2" />
    </>
  ),
  leafy: (
    <>
      <path d="M8 15V3" />
      <path d="M8 6c2-.2 3.4-1 4-2.4M8 9c-2-.2-3.4-1-4-2.4M8 12c2-.2 3.4-1 4-2.4" />
    </>
  ),
  fern: (
    <>
      <path d="M8 15C8 9 9 5 12 2" />
      <path d="M8.2 12l-3-1M8.4 10l-3.2-1.4M8.8 8l-2.8-1.6M9.4 6l-2.4-1.6M8.4 12l3-.2M8.8 10l2.8-.4M9.4 8l2.4-.8" />
    </>
  ),
  sapling: (
    <>
      <path d="M8 15V8M8 10L4.5 6M8 8l3.5-4" />
      <circle cx="4.2" cy="5.4" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="11.8" cy="3.4" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="8" cy="6.6" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
}

function Glyph({ kind }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {GLYPHS[kind]}
    </svg>
  )
}

// Small deterministic hash so a given date always grows the same plant.
function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967296
}

const ease = (t) => 1 - (1 - t) ** 3
const clamp01 = (t) => Math.min(1, Math.max(0, t))

function buildPlants(days, dayRepo) {
  const max = Math.max(1, ...days.map((d) => d.count))

  // Rank repos by how many contributions they account for in this window.
  const totals = new Map()
  for (const d of days) {
    const repo = dayRepo?.[d.date]
    if (repo && d.count > 0) totals.set(repo, (totals.get(repo) || 0) + d.count)
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, SPECIES.length)
  const speciesByRepo = new Map(ranked.map(([name], i) => [name, SPECIES[i]]))

  const plants = days.map((d, i) => {
    const repo = dayRepo?.[d.date] ?? null
    const species = speciesByRepo.get(repo) ?? SPECIES[Math.floor(hash(`${d.date}s`) * SPECIES.length)]
    const [, month, dom] = d.date.split('-')
    return {
      ...d,
      i,
      repo,
      species,
      month: Number(month) - 1,
      dom: Number(dom),
      ratio: d.count / max,
      bend: (hash(`${d.date}b`) - 0.5) * 0.55,
      phase: hash(`${d.date}p`) * 6.28,
      flip: hash(`${d.date}f`) > 0.5 ? 1 : -1,
      x: 0,
      h: 0,
    }
  })
  return { plants, legend: ranked.map(([name], i) => ({ name, kind: SPECIES[i] })) }
}

function readColors() {
  const cs = getComputedStyle(document.documentElement)
  const get = (name) => cs.getPropertyValue(name).trim()
  return {
    ink: get('--ink'),
    mute: get('--mute'),
    rule: get('--rule'),
    signal: get('--signal'),
    hi: get('--highlight'),
  }
}

// Sizes the canvas and positions every plant. Lives outside the component
// because it writes to the canvas element; it returns new objects and leaves
// the memoised plant list untouched.
function computeLayout(wrap, canvas, plants) {
  const N = plants.length
  const W = wrap.clientWidth
  if (!W || !N) return null
  const H = W < 520 ? 232 : 300
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  canvas.style.height = `${H}px`
  const step = N > 1 ? (W - PAD * 2) / (N - 1) : 0
  const u = Math.min(1.15, Math.max(0.55, step / 7))
  const base = H - 28
  const maxH = base - 20
  const placed = plants.map((p) => ({
    ...p,
    x: N > 1 ? PAD + p.i * step : W / 2,
    h: p.count ? 12 + Math.sqrt(p.ratio) * (maxH - 12) : 0,
  }))
  return { W, H, dpr, step, base, u, maxH, placed }
}

export default function CommitGarden({ days, dayRepo }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const stateRef = useRef({ hover: null, start: 0, raf: 0, last: 0 })
  const geomRef = useRef({ W: 0, H: 0, dpr: 1, step: 8, base: 0, u: 1, maxH: 0, placed: [] })
  const colorsRef = useRef(null)
  const [hover, setHoverState] = useState(null)

  const safeDays = useMemo(() => (Array.isArray(days) ? days : []), [days])
  const { plants, legend } = useMemo(() => buildPlants(safeDays, dayRepo), [safeDays, dayRepo])
  const N = plants.length

  const reduce = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const draw = useCallback(
    (now) => {
      const canvas = canvasRef.current
      const { W, H, dpr, base, u, maxH, placed } = geomRef.current
      if (!canvas || !W || !colorsRef.current || !placed?.length) return
      const ctx = canvas.getContext('2d')
      const colors = colorsRef.current
      const { hover: hov, start } = stateRef.current
      const t = reduce ? 1 : Math.min(1, (now - start) / GROW_MS)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      const leaf = (px, py, ang, len, wid) => {
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(ang)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.5, -wid, len, 0)
        ctx.quadraticCurveTo(len * 0.5, wid, 0, 0)
        ctx.fill()
        ctx.restore()
      }
      const bloom = (px, py, r, petal) => {
        ctx.save()
        ctx.translate(px, py)
        ctx.fillStyle = petal
        for (let k = 0; k < 6; k++) {
          ctx.save()
          ctx.rotate((k * Math.PI) / 3)
          ctx.beginPath()
          ctx.ellipse(r * 0.62, 0, r * 0.62, r * 0.32, 0, 0, TAU)
          ctx.fill()
          ctx.restore()
        }
        ctx.fillStyle = colors.hi
        ctx.beginPath()
        ctx.arc(0, 0, r * 0.28, 0, TAU)
        ctx.fill()
        ctx.restore()
      }
      // Point and tangent angle along a plant's stem (quadratic curve).
      const point = (p, g, sway, k) => {
        const x0 = p.x
        const y0 = base
        const x1 = p.x + p.bend * p.h * 0.25 + sway * 0.5
        const y1 = base - p.h * g * 0.55
        const x2 = p.x + p.bend * p.h * g + sway
        const y2 = base - p.h * g
        const m = 1 - k
        return {
          x: m * m * x0 + 2 * m * k * x1 + k * k * x2,
          y: m * m * y0 + 2 * m * k * y1 + k * k * y2,
          a: Math.atan2(2 * m * (y1 - y0) + 2 * k * (y2 - y1), 2 * m * (x1 - x0) + 2 * k * (x2 - x1)),
          cx: x1,
          cy: y1,
        }
      }

      const drawPlant = (p, g, state) => {
        const peak = p.ratio > 0.65
        const mid = p.ratio > 0.3
        const col = state === 'hot' || peak ? colors.signal : colors.ink
        let alpha = state === 'hot' || peak ? 1 : mid ? 0.75 : 0.4
        if (state === 'dim') alpha *= 0.55

        if (p.count === 0) {
          ctx.globalAlpha = state === 'dim' ? 0.25 : 0.45
          ctx.strokeStyle = colors.mute
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x, base)
          ctx.lineTo(p.x + 0.5, base - 3.2 * u * g)
          ctx.stroke()
          ctx.globalAlpha = 1
          return
        }

        const sway = reduce ? 0 : Math.sin(now * 0.0012 + p.phase) * 2.4 * (p.h / maxH + 0.25) * g
        const tip = point(p, g, sway, 1)
        const root = point(p, g, sway, 0)

        ctx.globalAlpha = alpha
        ctx.strokeStyle = col
        ctx.fillStyle = col
        ctx.lineWidth = Math.max(0.9, 1.15 * u)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(root.x, root.y)
        ctx.quadraticCurveTo(tip.cx, tip.cy, tip.x, tip.y)
        ctx.stroke()

        ctx.globalAlpha = alpha * 0.85
        if (p.species === 'leafy') {
          const n = 2 + Math.floor(p.h / 15)
          const len = (6 + p.ratio * 6) * u
          for (let k = 0; k < n; k++) {
            const tk = 0.28 + 0.62 * (k / n)
            const q = point(p, g, sway, tk)
            leaf(q.x, q.y, q.a + (k % 2 ? 0.9 : -0.9), len * (1 - tk * 0.4) * g, len * 0.34 * g)
          }
          leaf(tip.x, tip.y, tip.a, len * 0.9 * g, len * 0.3 * g)
        } else if (p.species === 'fern') {
          const n = 4 + Math.floor(p.h / 8)
          const len = (3.6 + p.ratio * 3.2) * u
          for (let k = 0; k < n; k++) {
            const tk = 0.2 + 0.78 * (k / n)
            const q = point(p, g, sway, tk)
            leaf(q.x, q.y, q.a + (k % 2 ? 0.62 : -0.62), len * (1.1 - tk * 0.7) * g, len * 0.3 * g)
          }
        } else if (p.species === 'sapling') {
          const bp = point(p, g, sway, 0.55)
          const bx = bp.x + p.flip * p.h * 0.28 * g
          const by = bp.y - p.h * 0.26 * g
          ctx.globalAlpha = alpha
          ctx.beginPath()
          ctx.moveTo(bp.x, bp.y)
          ctx.quadraticCurveTo(bp.x + p.flip * p.h * 0.05, by + 4, bx, by)
          ctx.stroke()
          ctx.globalAlpha = alpha * 0.85
          const r = (3 + p.ratio * 3) * u * g
          for (const [cx, cy] of [
            [tip.x, tip.y],
            [bx, by],
          ]) {
            ctx.beginPath()
            ctx.arc(cx, cy, r, 0, TAU)
            ctx.fill()
            leaf(cx, cy, -1.9, r * 1.6, r * 0.55)
            leaf(cx, cy, -1.2, r * 1.6, r * 0.55)
          }
        } else {
          let q = point(p, g, sway, 0.38)
          leaf(q.x, q.y, q.a - 0.9, 6 * u * g, 2.2 * u * g)
          q = point(p, g, sway, 0.62)
          leaf(q.x, q.y, q.a + 0.9, 6 * u * g, 2.2 * u * g)
        }

        // Peak days always bloom; flowers bloom at any size.
        if (p.species === 'flower' || peak) {
          const r = (p.species === 'flower' ? 2.6 + p.ratio * 4.2 : 3.2 + p.ratio * 1.8) * u * g
          ctx.globalAlpha = state === 'dim' ? 0.55 : 1
          bloom(tip.x, tip.y - (p.species === 'sapling' ? 3 : 0), r, state === 'hot' || mid ? colors.signal : colors.mute)
        }
        ctx.globalAlpha = 1
      }

      // Ground line, soil ticks and month labels.
      ctx.fillStyle = colors.rule
      ctx.fillRect(PAD - 6, base + 1, W - PAD * 2 + 12, 1)
      ctx.fillStyle = colors.mute
      ctx.globalAlpha = 0.35
      for (const p of placed) ctx.fillRect(p.x - 0.5, base + 5, 1, 1)
      ctx.globalAlpha = 1
      ctx.font = '500 9.5px "Geist Mono Variable", ui-monospace, monospace'
      ctx.fillStyle = colors.mute
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      for (const p of placed) {
        if (p.dom === 1 && p.x < W - 70) ctx.fillText(MONTHS[p.month], p.x, base + 14)
      }
      ctx.textAlign = 'right'
      ctx.fillText('TODAY', W - PAD, base + 14)

      if (hov !== null && placed[hov]) {
        ctx.save()
        ctx.strokeStyle = colors.signal
        ctx.globalAlpha = 0.35
        ctx.setLineDash([2, 3])
        ctx.beginPath()
        ctx.moveTo(placed[hov].x, 4)
        ctx.lineTo(placed[hov].x, base)
        ctx.stroke()
        ctx.restore()
      }

      const growth = (i) => (reduce ? 1 : ease(clamp01((t - (i / N) * 0.65) / 0.35)))
      for (let i = 0; i < N; i++) {
        const g = growth(i)
        if (g <= 0 || i === hov) continue
        drawPlant(placed[i], g, hov === null ? 'normal' : 'dim')
      }
      if (hov !== null && placed[hov]) drawPlant(placed[hov], growth(hov) || 1, 'hot')
    },
    [N, reduce],
  )

  const kick = useCallback(() => {
    const s = stateRef.current
    cancelAnimationFrame(s.raf)
    const loop = (now) => {
      // Once grown, sway at ~30fps; this view should stay cheap to leave open.
      if (reduce) {
        draw(now)
        return
      }
      const grown = now - s.start > GROW_MS
      if (!grown || now - s.last > 32) {
        s.last = now
        draw(now)
      }
      s.raf = requestAnimationFrame(loop)
    }
    s.raf = requestAnimationFrame(loop)
  }, [draw, reduce])

  const layout = useCallback(() => {
    if (!wrapRef.current || !canvasRef.current) return
    const geom = computeLayout(wrapRef.current, canvasRef.current, plants)
    if (geom) geomRef.current = geom
  }, [plants])

  useEffect(() => {
    colorsRef.current = readColors()
    stateRef.current.start = performance.now()
    layout()
    kick()

    const ro = new ResizeObserver(() => {
      layout()
      kick()
    })
    if (wrapRef.current) ro.observe(wrapRef.current)

    const recolor = () => {
      colorsRef.current = readColors()
      kick()
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', recolor)
    const mo = new MutationObserver(recolor)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })

    const stateAtMount = stateRef.current
    return () => {
      cancelAnimationFrame(stateAtMount.raf)
      ro.disconnect()
      mq.removeEventListener('change', recolor)
      mo.disconnect()
    }
  }, [layout, kick])

  const setHover = (idx) => {
    stateRef.current.hover = idx
    setHoverState(idx)
    if (reduce) kick()
  }
  const indexFromPointer = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const { step } = geomRef.current
    if (!step) return null
    return Math.max(0, Math.min(N - 1, Math.round((e.clientX - rect.left - PAD) / step)))
  }
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const cur = hover === null ? N - 1 : hover
    setHover(Math.max(0, Math.min(N - 1, cur + (e.key === 'ArrowRight' ? 1 : -1))))
  }
  const replay = () => {
    stateRef.current.start = performance.now()
    kick()
  }

  if (!N) return null
  const selected = plants[hover === null ? N - 1 : hover]
  const peakDay = plants.reduce((a, b) => (b.count > a.count ? b : a), plants[0])

  return (
    <div className="rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="eyebrow">Commit Garden · Last 16 Weeks</span>
        <span className="font-mono text-[11px] tabular-nums text-ink" aria-live="polite">
          {selected.date} ·{' '}
          <strong className="font-semibold text-signal">
            {selected.count} {selected.count === 1 ? 'contribution' : 'contributions'}
          </strong>
          {selected.count > 0 && selected.repo ? ` · ${selected.repo}` : ''}
        </span>
      </div>

      <div ref={wrapRef} className="w-full">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={`Garden of ${N} days, one plant per day. Taller plants mean more contributions; the busiest day had ${peakDay.count}. Use the left and right arrow keys to inspect days.`}
          className="block w-full cursor-crosshair rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
          style={{ touchAction: 'pan-y' }}
          onPointerMove={(e) => setHover(indexFromPointer(e))}
          onPointerDown={(e) => setHover(indexFromPointer(e))}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={onKeyDown}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-rule pt-3 text-[12px] text-mute">
        <span>
          Height <span className="font-mono text-ink">= contributions</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-signal" aria-hidden="true" />
          Bloom <span className="font-mono text-ink">= peak day</span>
        </span>
        {legend.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5 text-ink" title={SPECIES_LABEL[item.kind]}>
            <Glyph kind={item.kind} />
            <span className="font-mono">{item.name}</span>
          </span>
        ))}
        {!reduce && (
          <button
            type="button"
            onClick={replay}
            className="ml-auto rounded-full border border-rule px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] transition-colors hover:border-signal hover:text-signal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
          >
            ↻ Replay
          </button>
        )}
      </div>
    </div>
  )
}
