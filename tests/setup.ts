import { afterEach, beforeEach, vi } from 'vitest'

// jsdom has no matchMedia; tests choose the answer with `reduceMotion`.
export const media = { reduceMotion: false }

Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  value: (query: string) => ({
    matches: query.includes('prefers-reduced-motion') && media.reduceMotion,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }),
})

// jsdom has <dialog> but not its modal methods: open and close it the way a browser does, close event included.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

afterEach(() => {
  media.reduceMotion = false
  vi.unstubAllGlobals()
})

// jsdom has <video> but doesn't play media: play and pause do nothing, as a browser that has nothing to play yet.
HTMLMediaElement.prototype.play = () => Promise.resolve()
HTMLMediaElement.prototype.pause = () => {}
HTMLMediaElement.prototype.load = () => {}

// jsdom has no scrolling and no canvas: scrollTo sets where the page is, and there's nothing to draw on.
window.scrollTo = ((to: ScrollToOptions) => {
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: to.top ?? 0 })
  window.dispatchEvent(new Event('scroll'))
}) as typeof window.scrollTo
HTMLCanvasElement.prototype.getContext = () => null

// No network in tests: GitHub doesn't answer, so the page keeps the numbers it ships. A test that wants live numbers
// stubs fetch itself. Nothing read in one test is cached for the next.
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 })
  history.replaceState(null, '', '/')
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))
})
