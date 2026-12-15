import fullpage from 'fullpage.js'

/** Below this width the page scrolls normally: the sections are taller than a phone's screen. */
export const RESPONSIVE_WIDTH = 900

export interface Scroller {
  /** Holds the page still (wheel, touch and keys) while something sits over it, like the download dialog. */
  pause(paused: boolean): void
  destroy(): void
}

export interface ScrollerOptions {
  anchors: readonly string[]
  tooltips: readonly string[]
  licenseKey: string
  /** The user asked for less motion: no snap scrolling at all. */
  reducedMotion: boolean
  /** A section starts to show: the first one on load, then each one as the page moves to it. */
  onShow(section: HTMLElement): void
}

/** The options fullPage.js starts with. Exported so the tests can check them without a browser layout. */
export function fullpageOptions(options: ScrollerOptions): fullpage.Options {
  return {
    licenseKey: options.licenseKey,
    // fullPage.js shows "Made with fullPage.js" in the last section; the GPLv3 it is under asks for that notice.
    credits: { enabled: true, position: 'right' },
    anchors: [...options.anchors],
    navigation: true,
    navigationPosition: 'right',
    navigationTooltips: [...options.tooltips],
    scrollingSpeed: 800,
    easingcss3: 'cubic-bezier(0.65, 0, 0.35, 1)',
    responsiveWidth: RESPONSIVE_WIDTH,
    // A section taller than the window (a short laptop screen) scrolls inside itself before moving on.
    scrollOverflow: true,
    fitToSection: true,
    keyboardScrolling: true,
    recordHistory: false,
    afterRender: () => {
      const active = document.querySelector<HTMLElement>('.fp-section.active')
      if (active) options.onShow(active)
    },
    // On leaving, not after arriving: the next section's contents rise while it slides in.
    onLeave: (_origin, destination) => {
      options.onShow(destination.item)
    },
  }
}

/**
 * Starts fullPage.js on the element holding the sections, or nothing when the user asked for less motion: the page
 * then scrolls normally and every section shows at once (the caller marks them all active).
 */
export function startScroller(element: HTMLElement, options: ScrollerOptions): Scroller | null {
  if (options.reducedMotion) return null
  const instance = new fullpage(element, fullpageOptions(options))
  return {
    pause: (paused) => {
      instance.setAllowScrolling(!paused)
      instance.setKeyboardScrolling(!paused)
    },
    destroy: () => instance.destroy('all'),
  }
}
