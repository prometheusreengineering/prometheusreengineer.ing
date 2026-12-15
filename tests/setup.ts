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

afterEach(() => {
  media.reduceMotion = false
  vi.unstubAllGlobals()
})
