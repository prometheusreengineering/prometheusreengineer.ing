// Motion follows the scroll: each tracked element gets its progress, 0 to 1, from where it is on screen, so scrolling
// halfway shows it halfway and scrolling back up plays it backwards. Without motion (prefers-reduced-motion) nothing is
// tracked, and the CSS defaults (--p: 1) show everything as it ends; no clip plays by itself.

export const reducedMotion = () =>
  typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)

/** An element's progress from its position: its top and height on screen, and the screen's height. */
export type Range = (top: number, height: number, screen: number) => number

/** From when the element's top reaches `from` of the screen's height (0 at the top) to when it reaches `to`. */
export const entering =
  (from = 0.95, to = 0.6, offset = 0): Range =>
  (top, _height, screen) =>
    (screen * from - top - offset) / (screen * (from - to))

/**
 * The element's own range, but done at the latest once its section is centered on screen, or wholly on screen when
 * it's shorter than the screen (the last one can't reach the middle). Nothing waits for its section to scroll past.
 */
export function bySection(node: Element, range: Range): Range {
  const section = node.closest('.section')
  if (!section) return range
  return (top, height, screen) => {
    const box = section.getBoundingClientRect()
    const end = Math.max(screen / 2 - box.height / 2, screen - box.height)
    return Math.max(range(top, height, screen), (screen - box.top) / Math.max(1, screen - end))
  }
}

/** Across a tall section with a sticky inside: from its top at the screen's top until three quarters through, so the
 * finished state holds on screen for the last quarter before the section scrolls away. */
export const through: Range = (top, height, screen) => -top / Math.max(1, (height - screen) * 0.75)

type Tracked = { range: Range; apply: (p: number) => void; measure: Element }
const tracked = new Set<Tracked>()
let frame = 0

function update() {
  frame = 0
  const screen = window.innerHeight
  for (const item of tracked) {
    const box = item.measure.getBoundingClientRect()
    item.apply(Math.min(1, Math.max(0, item.range(box.top, box.height, screen))))
  }
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(update)
}

const setProgress = (node: HTMLElement, name: string) => (p: number) => node.style.setProperty(name, p.toFixed(3))

/**
 * Keeps `apply` called with the element's progress as the page scrolls; by default it sets --p on the element.
 * `measure` is the element whose position counts, when that isn't the element itself. Returns the stop function.
 */
export function track(node: HTMLElement, range: Range, apply = setProgress(node, '--p'), measure: Element = node) {
  if (reducedMotion()) return () => {}
  if (!tracked.size) {
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
  }
  const item = { range, apply, measure }
  tracked.add(item)
  schedule()
  return () => {
    tracked.delete(item)
    if (tracked.size) return
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    cancelAnimationFrame(frame)
    frame = 0
  }
}

/** Svelte action: tracks the element with `range` (entering the screen by default) or its section, setting --p. */
export function scrub(node: HTMLElement, range: Range = entering()) {
  return { destroy: track(node, bySection(node, range)) }
}

/**
 * Svelte action: lights the element's words one by one as it scrolls in. Each word becomes a span with its index
 * (--w), the element gets the count (--n) and its progress (--p). A `.num` counter is lit as one word. `sticky` tracks
 * the element's section instead, for a tall section whose inside stays on screen while you scroll through it.
 */
export function wordByWord(node: HTMLElement, { sticky = false }: { sticky?: boolean } = {}) {
  let n = 0
  const word = (element: HTMLElement) => element.style.setProperty('--w', String(n++))
  const walk = (parent: Node) => {
    for (const child of [...parent.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const pieces = document.createDocumentFragment()
        for (const part of (child.textContent ?? '').split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) {
            pieces.append(part)
          } else {
            const span = document.createElement('span')
            span.className = 'w'
            span.textContent = part
            word(span)
            pieces.append(span)
          }
        }
        child.replaceWith(pieces)
      } else if (child instanceof HTMLElement && child.classList.contains('num')) {
        child.classList.add('w')
        word(child)
      } else if (child instanceof HTMLElement) {
        walk(child)
      }
    }
  }
  walk(node)
  node.classList.add('scrub-words')
  node.style.setProperty('--n', String(n))
  const section = sticky ? (node.closest('.section') ?? node) : node
  return { destroy: track(node, sticky ? through : bySection(node, entering(0.92, 0.4)), setProgress(node, '--p'), section) }
}

const format = (n: number) => n.toLocaleString('en-US')

/** Svelte action: the element's text counts from 0 to `to` as it scrolls in, and back down as it scrolls out. */
export function countUp(node: HTMLElement, { to }: { to: number }) {
  let target = to
  let progress = reducedMotion() ? 1 : 0
  const show = () => (node.textContent = format(Math.round(target * (1 - Math.pow(1 - progress, 2)))))
  show()
  const stop = track(node, bySection(node, entering(1, 0.45)), (p) => {
    progress = p
    show()
  })
  return {
    update(next: { to: number }) {
      target = next.to
      show()
    },
    destroy: stop,
  }
}

/** Plays a muted clip while it's on screen and pauses it off screen, so only what you see uses the CPU. */
export function playInView(video: HTMLVideoElement) {
  if (reducedMotion()) return
  const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? void video.play().catch(() => {}) : video.pause()), {
    threshold: 0.1,
  })
  observer.observe(video)
  return { destroy: () => observer.disconnect() }
}
