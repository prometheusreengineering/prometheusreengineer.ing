// What the moving parts share. Without motion (prefers-reduced-motion) nothing moves by itself: the page is an ordinary
// one, each section as it ends, one under the other, and no clip plays.

export const reducedMotion = () =>
  typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)

export const clamp = (x: number, from = 0, to = 1) => Math.min(to, Math.max(from, x))
export const mix = (from: number, to: number, q: number) => from + (to - from) * q
/** Starts and ends slowly. */
export const smooth = (q: number) => q * q * (3 - 2 * q)
