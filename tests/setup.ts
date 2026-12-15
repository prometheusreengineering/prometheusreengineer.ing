import { afterEach, vi } from 'vitest'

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
