// Shared motion constants and capability checks.

export const EASE_SOFT = [0.22, 1, 0.36, 1]

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
