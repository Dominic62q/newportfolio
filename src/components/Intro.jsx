import { useEffect, useRef, useState } from 'react'
import Mark from './Mark'

const FLY_AT = 1500
const READY_AT = 2150
const FADE_MS = 400

// Construction lines draw, the monogram assembles, then it flies into the nav.
// Any click or key press skips it.
export default function Intro({ onReady, onEnd }) {
  const markRef = useRef(null)
  const [flying, setFlying] = useState(null)
  const [gone, setGone] = useState(false)
  const [size] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))

  useEffect(() => {
    let end = 0
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      setGone(true)
      onReady()
      end = window.setTimeout(onEnd, FADE_MS)
    }
    const fly = window.setTimeout(() => {
      const from = markRef.current?.getBoundingClientRect()
      const to = document.querySelector('[data-nav-mark]')?.getBoundingClientRect()
      if (!from || !to?.width) return
      setFlying(`translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`)
    }, FLY_AT)
    const ready = window.setTimeout(finish, READY_AT)
    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => {
      window.clearTimeout(fly)
      window.clearTimeout(ready)
      window.clearTimeout(end)
      window.removeEventListener('keydown', finish)
      window.removeEventListener('pointerdown', finish)
    }
  }, [onReady, onEnd])

  const { w, h } = size
  const cx = w / 2
  const cy = h / 2
  const unit = Math.min(380, w * 0.62) / 214
  const xs = [0, 50, 100, 110, 162, 214].map((x) => cx + (x - 107) * unit)
  const ys = [-50, 0, 50].map((y) => cy + y * unit)

  return (
    <div className={`intro ${flying ? 'is-flying' : ''} ${gone ? 'is-gone' : ''}`} aria-hidden="true">
      <svg className="intro-guides">
        {xs.map((x) => (
          <line key={`x${x}`} x1={x} y1="0" x2={x} y2={h} />
        ))}
        {ys.map((y) => (
          <line key={`y${y}`} x1="0" y1={y} x2={w} y2={y} />
        ))}
        <circle cx={xs[1]} cy={cy} r={50 * unit} />
        <line x1="0" y1="0" x2={w} y2={h} />
        <line x1={w} y1="0" x2="0" y2={h} />
      </svg>
      <div ref={markRef} className="intro-mark" style={flying ? { transform: flying } : undefined}>
        <Mark />
      </div>
    </div>
  )
}
