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

/** Counts the element's text up from 0 to `to`, easing out over `ms`, the first time it shows. */
export function countUp(node: HTMLElement, { to, ms = 1600 }: { to: number; ms?: number }) {
  if (reducedMotion()) {
    node.textContent = format(to)
    return
  }
  node.textContent = format(0)
  let frame = 0
  const stop = watch(node, () => {
    stop()
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / ms, 1)
      node.textContent = format(Math.round(to * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  })
  return { destroy: () => (stop(), cancelAnimationFrame(frame)) }
}

/** Plays a muted clip while it's on screen and pauses it off screen, so only what you see uses the CPU. */
export function playInView(video: HTMLVideoElement) {
  if (reducedMotion()) return
  const stop = watch(video, () => void video.play().catch(() => {}), () => video.pause(), 0.1)
  return { destroy: stop }
}
