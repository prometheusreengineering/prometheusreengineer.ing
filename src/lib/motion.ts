// What the moving parts share. Without motion (prefers-reduced-motion) nothing moves by itself: the page is an ordinary
// one, each section as it ends, one under the other, and no clip plays.

export const reducedMotion = () =>
  typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)

export const clamp = (x: number, from = 0, to = 1) => Math.min(to, Math.max(from, x))
export const mix = (from: number, to: number, q: number) => from + (to - from) * q
/** Starts and ends slowly. */
export const smooth = (q: number) => q * q * (3 - 2 * q)

export type Dial = { set: (q: number) => void; drop: () => void }
/**
 * A style of `element` that changes from frame to frame: `set` takes it from `from` (0) to `to` (1). It is a paused
 * animation moved by hand, not a change of the style attribute: ad blockers add rules that look at that attribute
 * ([style*="…"] a), and with them every change of it checks everything inside the element again, 13 ms a frame on the
 * wall with Super Ad Blocker. Animated variables have to be registered (app.css).
 */
export function dial(element: HTMLElement, property: string, from = '0', to = '1'): Dial {
  let was: number | undefined
  // Without registered variables they would jump, not move.
  const turns = typeof element.animate === 'function' && typeof CSS !== 'undefined' && 'registerProperty' in CSS
  const animation = turns ? element.animate({ [property]: [from, to] }, { duration: 1000, fill: 'both' }) : undefined
  animation?.pause()
  return {
    set(q) {
      if (q === was) return
      was = q
      if (animation) animation.currentTime = q * 1000
      else element.style.setProperty(property, from === '0' ? q.toFixed(4) : q ? to : from)
    },
    drop: () => (animation ? animation.cancel() : void element.style.removeProperty(property)),
  }
}
