// Motion that starts when its element scrolls into view. Without motion (prefers-reduced-motion) or without an
// IntersectionObserver, everything shows its end state at once and no clip plays by itself.

export const reducedMotion = () =>
  typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)

/** Calls `enter` each time the element comes into view and `leave` each time it goes out. */
function watch(node: Element, enter: () => void, leave = () => {}, threshold = 0.25) {
  const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? enter() : leave()), { threshold })
  observer.observe(node)
  return () => observer.disconnect()
}

const format = (n: number) => n.toLocaleString('en-US')

/**
 * Counts the element's text up from 0 to `to`, easing out over `ms`, each time it scrolls into view; out of view it
 * goes back to 0. When `to` changes while it shows (the live numbers arrive), it counts on to the new number.
 */
export function countUp(node: HTMLElement, { to, ms = 1600 }: { to: number; ms?: number }) {
  if (reducedMotion()) {
    node.textContent = format(to)
    return { update: (next: { to: number }) => void (node.textContent = format(next.to)) }
  }
  let value = 0
  let target = to
  let visible = false
  let frame = 0
  const show = (n: number) => {
    value = n
    node.textContent = format(n)
  }
  const run = (duration: number) => {
    cancelAnimationFrame(frame)
    const from = value
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      show(Math.round(from + (target - from) * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  show(0)
  const stop = watch(
    node,
    () => {
      visible = true
      run(ms)
    },
    () => {
      visible = false
      cancelAnimationFrame(frame)
      show(0)
    },
  )
  return {
    update(next: { to: number }) {
      if (next.to === target) return
      target = next.to
      if (visible) run(800)
    },
    destroy: () => (stop(), cancelAnimationFrame(frame)),
  }
}

/** Plays a muted clip while it's on screen and pauses it off screen, so only what you see uses the CPU. */
export function playInView(video: HTMLVideoElement) {
  if (reducedMotion()) return
  const stop = watch(video, () => void video.play().catch(() => {}), () => video.pause(), 0.1)
  return { destroy: stop }
}
