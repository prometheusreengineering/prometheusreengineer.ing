// The page after home doesn't scroll: it holds still, and the scroll takes it from scene to scene. The first scene is
// the headline, which comes up from below like any section and lights word by word; then each one appears where it
// stands as the one before it fades. The markup is a tall element (`long`) with a sticky stage in it, and the scenes in
// the stage; app.css moves everything from three variables: --lit on the headline, --in and --out on each scene.

import { clamp, mix } from './motion.ts'

// In screens, from where the stage has come up: the headline lights, holds, and then each scene takes WAY to appear
// and rests complete for REST.
const LIT = 1
const HOLD = 0.2
const WAY = 1.15
const REST = 0.15
/** How long the scroll waits before it finishes a change it was left halfway through, in milliseconds. */
const IDLE = 180

/** Where scene `k` starts to appear, in screens from the top of the stage. The headline (0) is there from the start. */
export const starts = (k: number) => LIT + HOLD + (k - 1) * (WAY + REST)
/** Where scene `k` is complete, and a few pixels more: the browser rounds where it scrolls. -1 is home, a screen above. */
export const done = (k: number) => (k > 0 ? starts(k) + WAY + 0.005 : k ? -1 : LIT + HOLD / 2)
/** The scene at `t`, and how far to the next one: 2.5 is halfway from the second to the third. */
export function sceneAt(t: number, scenes: number) {
  let pos = 0
  for (let k = 1; k < scenes; k++) if (t >= starts(k)) pos = k - 1 + clamp((t - starts(k)) / WAY)
  return pos
}

export type Hooks = {
  /** The scenes were measured again: the window's size changed, or the fonts arrived. */
  laidOut: () => void
  /** Called for each frame the page scrolled in; `t` is in screens from the top of the stage (-1 at home). */
  moved: (pos: number, t: number) => void
  /** Called on every frame it returned true for the last one, and whenever the page moved: what moves by itself. */
  live: (pos: number, time: number) => boolean
}

export function stageScroll(long: HTMLElement, hooks: Hooks) {
  const stage = long.firstElementChild as HTMLElement
  const scenes = [...stage.children] as HTMLElement[]
  const last = scenes.length - 1
  let height = 0
  let width = 0
  let top = 0
  let seen: number | undefined
  let frame = 0

  const screens = () => (window.scrollY - top) / height
  const jump = (t: number) => window.scrollTo({ top: top + t * height, behavior: 'instant' })
  /** -1 at home, else the scene that shows most. */
  const here = (t = screens()) => (t < -0.5 ? -1 : Math.round(sceneAt(t, scenes.length)))

  /** Sets a scene that is too tall for the window smaller, since nothing in it can scroll. */
  function fit(scene: HTMLElement) {
    // Questions are sized with the longest answer open, and keep that room, so the list stays where it is.
    const answers = [...scene.querySelectorAll('details')]
    const open = answers.filter((answer) => answer.open)
    const list = answers[0]?.parentElement
    if (list) {
      scene.classList.add('measuring')
      list.style.minHeight = ''
      answers.reduce((a, b) => (b.textContent.length > a.textContent.length ? b : a)).open = true
    }
    for (const pad of scene.querySelectorAll<HTMLElement>('.pad')) {
      let zoom = 1
      pad.style.setProperty('--zoom', '1')
      const limit = height - parseFloat(getComputedStyle(pad).paddingBottom) + 2
      while (zoom > 0.5 && [...pad.children].some((child) => child.getBoundingClientRect().bottom - stage.getBoundingClientRect().top > limit)) {
        zoom -= 0.03
        pad.style.setProperty('--zoom', zoom.toFixed(2))
      }
    }
    if (list) {
      list.style.minHeight = `${list.offsetHeight}px`
      for (const answer of answers) answer.open = open.includes(answer)
      requestAnimationFrame(() => scene.classList.remove('measuring'))
    }
  }

  function layout() {
    const t = height ? screens() : undefined
    width = stage.clientWidth
    height = stage.offsetHeight || window.innerHeight
    // A little more than the last scene needs: a phone's window grows as its address bar hides, and the page ends sooner.
    long.style.height = `${(done(last) + 0.25 + 1) * height}px`
    top = long.offsetTop
    scenes.slice(1).forEach(fit)
    hooks.laidOut()
    if (t !== undefined && t > -1 && Math.abs(screens() - t) > 0.001) jump(t)
    seen = undefined
    draw()
  }

  function draw(time = performance.now()) {
    cancelAnimationFrame(frame)
    frame = 0
    const t = screens()
    const pos = sceneAt(t, scenes.length)
    if (t !== seen) {
      seen = t
      const now = Math.round(pos)
      scenes[0].style.setProperty('--lit', clamp(t / LIT).toFixed(4))
      scenes.forEach((scene, k) => {
        const appeared = k ? clamp(pos - k + 1) : 1
        const gone = clamp(pos - k)
        const visible = appeared > 0 && gone < 1
        scene.style.visibility = visible ? 'visible' : 'hidden'
        scene.style.setProperty('--in', appeared.toFixed(4))
        scene.style.setProperty('--out', gone.toFixed(4))
        // Only the scene you're in takes clicks, Tab and a screen reader.
        scene.inert = k !== now
        // The clips are fetched while the headline comes up, and play only while they show.
        for (const clip of scene.querySelectorAll('video')) {
          if (t > -0.4 && clip.preload !== 'auto') clip.preload = 'auto'
          if (visible && clip.paused) void clip.play().catch(() => {})
          else if (!visible && !clip.paused) clip.pause()
        }
      })
      hooks.moved(pos, t)
    }
    if (hooks.live(pos, time)) frame = requestAnimationFrame(draw)
  }
  const redraw = () => {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  let ride = 0
  let riding = false
  let target: number | undefined
  function stop() {
    cancelAnimationFrame(ride)
    riding = false
    target = undefined
  }
  function glide(to: number, ms: number) {
    stop()
    const from = screens()
    const began = performance.now()
    riding = true
    const step = (time: number) => {
      const p = clamp((time - began) / ms)
      jump(mix(from, to, 1 - (1 - p) ** 2.2))
      if (p < 1) ride = requestAnimationFrame(step)
      else stop()
    }
    ride = requestAnimationFrame(step)
  }
  /** To a scene, or home (-1). A far one is cut to where it starts, so it still arrives by appearing. */
  function go(k: number, instant = false) {
    k = clamp(k, -1, last)
    if (instant) {
      stop()
      jump(done(k))
      draw()
      return
    }
    if (k > 0 && Math.abs(here() - k) > 1) jump(starts(k) + 0.01)
    glide(done(k), k > 0 ? 1500 : 1100)
    target = k
  }

  // Stopping halfway between two scenes finishes the one you were heading for. Home and the headline scroll freely.
  let idle: ReturnType<typeof setTimeout> | undefined
  let before = 0
  let way = 1
  let touching = false
  function settle() {
    if (touching || riding) return
    const t = screens()
    for (let k = 1; k <= last; k++) {
      if (t <= starts(k) + 0.01 || t >= done(k) - 0.005) continue
      const back = k > 1 ? done(k - 1) : starts(1) - 0.02
      glide(way > 0 ? done(k) : back, 350 + (1100 * (way > 0 ? done(k) - t : t - starts(k))) / WAY)
      return
    }
  }
  const later = () => {
    clearTimeout(idle)
    idle = setTimeout(settle, IDLE)
  }

  const listening = new AbortController()
  const on = <E extends Event>(name: string, listener: (event: E) => void, passive = true) =>
    window.addEventListener(name, listener as EventListener, { passive, signal: listening.signal })
  on('scroll', () => {
    redraw()
    if (!riding) {
      way = Math.sign(window.scrollY - before) || way
      later()
    }
    before = window.scrollY
  })
  on('wheel', () => {
    if (riding) stop()
    later()
  })
  on('touchstart', () => {
    touching = true
    stop()
  })
  for (const name of ['touchend', 'touchcancel']) {
    on(name, () => {
      touching = false
      later()
    })
  }
  on<KeyboardEvent>(
    'keydown',
    (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
      const control = (event.target as Element).closest?.('a, button, summary')
      const space = event.key === ' ' && !control ? (event.shiftKey ? -1 : 1) : 0
      const by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key] ?? space
      if (by) go((target ?? here()) + by)
      else if (event.key === 'Home') go(-1)
      else if (event.key === 'End') go(last)
      else return
      event.preventDefault()
    },
    false,
  )
  on('resize', () => {
    // A phone's address bar coming and going doesn't change the stage, which is as tall as the window at its smallest.
    if (stage.clientWidth !== width || stage.offsetHeight !== height) layout()
  })

  layout()
  return {
    go,
    here: () => here(),
    layout,
    /** Undoes what the browser scrolled by itself to bring something focused into view. */
    hold: () => {
      if (seen !== undefined && Math.abs(screens() - seen) * height > 1) jump(seen)
    },
    destroy() {
      listening.abort()
      stop()
      clearTimeout(idle)
      cancelAnimationFrame(frame)
    },
  }
}
