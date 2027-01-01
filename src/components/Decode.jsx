import { useLayoutEffect, useRef } from 'react'

const GLYPHS = 'abcdefghjkmnpqrstuvwxyz#%&<>=+'

// A paragraph whose text resolves out of random characters, left to right.
// Use it for fixed copy only: it writes to the text nodes while it runs.
export default function Decode({ children, ready, play, delay = 0 }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !play) return undefined
    el.style.visibility = 'hidden'
    if (!ready) return () => (el.style.visibility = '')

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.textContent])
    const total = nodes.reduce((sum, [, text]) => sum + text.length, 0)
    let frame = 0

    const restore = () => nodes.forEach(([node, text]) => (node.textContent = text))
    const timer = window.setTimeout(() => {
      const start = performance.now()
      const step = (now) => {
        const done = Math.floor((now - start) / 5)
        if (done >= total) return restore()
        let left = done
        for (const [node, text] of nodes) {
          const shown = Math.max(0, Math.min(text.length, left))
          left -= text.length
          const noise = text.slice(shown, shown + 4).replace(/\S/g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0])
          node.textContent = text.slice(0, shown) + noise
        }
        frame = requestAnimationFrame(step)
      }
      el.style.visibility = ''
      frame = requestAnimationFrame(step)
    }, delay)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      restore()
      el.style.visibility = ''
    }
  }, [ready, play, delay])

  return <p ref={ref}>{children}</p>
}
