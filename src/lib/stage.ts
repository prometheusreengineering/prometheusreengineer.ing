// The page after home doesn't scroll: it holds still, and the scroll takes it from scene to scene. The first scene is
// the headline, which comes up from below like any section and lights word by word; then each one appears where it
// stands as the one before it fades. The markup is a tall element (`long`) with a sticky stage in it, and the scenes in
// the stage; app.css moves everything from three variables: --lit on the headline, --in and --out on each scene.
// Only the scroll moves them: it stops where the reader stops, and goes back the way it came. What shows glides after the
// scroll (CHASE), as a wheel moves it a notch at a time.

import { clamp, mix } from './motion.ts'

// In screens, from where the stage has come up: the headline lights, holds, and then each scene takes WAY to appear
// and rests complete for REST.
const LIT = 1
const HOLD = 0.2
const WAY = 1.7
const REST = 0.4
/** What shows gets two thirds of the way to where the scroll is in this many milliseconds. */
const CHASE = 90

/** A scene is out of sight when the next has come this far (its opacity in app.css), and stops: nothing unseen may cost a frame.
    The next one shows only from there, so two are never on screen together. */
export const GONE = 0.25
/** The headline stays for longer: the patches are dealt over it, and it fades under them (app.css). */
const COVERED = 0.75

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
  // What moves in each scene, set one by one: on the scene, every element in it would be styled again on each frame.
  const parts = scenes.map((scene) => [...scene.querySelectorAll<HTMLElement>('.a')])
  // The clips, each with the part of its scene's way in from which its tile shows.
  const clips = scenes.map((scene) => [...scene.querySelectorAll('video')].map((clip) => ({ clip, from: parseFloat(clip.closest<HTMLElement>('.a')?.style.getPropertyValue('--d') || '0') })))
  /** What each scene was last set to: [in, out, inert]. */
  const was = scenes.map((): [number?, number?, boolean?] => [])
  let height = 0
  let width = 0
  let top = 0
  let seen: number | undefined
  /** What shows now, in screens, when that was, and where the page was scrolled to then. */
  let at = 0
  let then = 0
  let scrolled = 0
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
    snap()
  }
  /** Shows where the scroll is at once. */
  function snap() {
    seen = undefined
    at = screens()
    draw()
  }

  function draw(time = performance.now()) {
    cancelAnimationFrame(frame)
    frame = 0
    const now = performance.now()
    scrolled = screens()
    at += (scrolled - at) * (1 - Math.exp(-Math.max(0, now - then) / CHASE))
    then = now
    if (Math.abs(scrolled - at) * height < 0.5) at = scrolled
    const t = at
    const pos = sceneAt(t, scenes.length)
    if (t !== seen) {
      seen = t
      const current = Math.round(pos)
      scenes[0].style.setProperty('--lit', clamp(t / LIT).toFixed(4))
      scenes.forEach((scene, k) => {
        const appeared = k ? clamp(pos - k + 1) : 1
        const gone = clamp(pos - k)
        const visible = appeared > (k > 1 ? GONE : 0) && gone < (k ? GONE : COVERED)
        const inert = k !== current
        // The clips are fetched while the headline comes up, and play only while they show.
        for (const { clip, from } of clips[k]) {
          if (t > -0.4 && clip.preload !== 'auto') clip.preload = 'auto'
          // Still while they fade away: six moving pictures under a fade are a lot to draw.
          const shows = visible && appeared > from && gone === 0
          if (shows && clip.paused) void clip.play().catch(() => {})
          else if (!shows && !clip.paused) clip.pause()
        }
        const [wasIn, wasOut, wasInert] = was[k]
        was[k] = [appeared, gone, inert]
        // Only the scene you're in takes clicks, Tab and a screen reader.
        if (inert !== wasInert) scene.inert = inert
        if (appeared === wasIn && gone === wasOut) return
        scene.style.visibility = visible ? 'visible' : 'hidden'
        scene.style.setProperty('--out', gone.toFixed(4))
        if (appeared !== wasIn) for (const part of parts[k]) part.style.setProperty('--in', appeared.toFixed(4))
      })
      hooks.moved(pos, t)
    }
    if (hooks.live(pos, time) || at !== scrolled) frame = requestAnimationFrame(draw)
  }
  const redraw = () => {
    if (frame) return
    then = performance.now()
    frame = requestAnimationFrame(draw)
  }

  let ride = 0
  const stop = () => cancelAnimationFrame(ride)
  function glide(to: number, ms: number) {
    stop()
    const from = screens()
    const began = performance.now()
    const step = () => {
      const p = clamp((performance.now() - began) / ms)
      jump(mix(from, to, 1 - (1 - p) ** 2.2))
      if (p < 1) ride = requestAnimationFrame(step)
    }
    ride = requestAnimationFrame(step)
  }
  /** To a scene, or home (-1). A far one is cut to where it starts, so it still arrives by appearing. */
  function go(k: number) {
    k = clamp(k, -1, last)
    if (k > 0 && Math.abs(here() - k) > 1) {
      jump(starts(k) + 0.01)
      snap()
    }
    glide(done(k), k > 0 ? 1500 : 1100)
  }

  const listening = new AbortController()
  const on = (name: string, listener: () => void) => window.addEventListener(name, listener, { passive: true, signal: listening.signal })
  on('scroll', redraw)
  // The scroll is the reader's: whatever they do ends a glide that a link started, where it is.
  for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown']) on(name, stop)
  on('resize', () => {
    // A phone's address bar coming and going doesn't change the stage, which is as tall as the window at its smallest.
    if (stage.clientWidth !== width || stage.offsetHeight !== height) layout()
  })

  layout()
  return {
    go,
    /** To `t` at once, in screens from the top of the stage. */
    place(t: number) {
      stop()
      jump(t)
      snap()
    },
    here,
    at: screens,
    layout,
    /** Undoes what the browser scrolled by itself to bring something focused into view. */
    hold: () => {
      if (Math.abs(screens() - scrolled) * height > 1) jump(scrolled)
    },
    destroy() {
      listening.abort()
      stop()
      cancelAnimationFrame(frame)
    },
  }
}
