// fullPage.js 4 names types/index.d.ts in its package.json but doesn't ship it: the part of its API this site uses.
declare module 'fullpage.js' {
  namespace fullpage {
    interface Options {
      licenseKey: string
      credits?: { enabled?: boolean; label?: string; position?: 'left' | 'right' }
      anchors?: string[]
      navigation?: boolean
      navigationPosition?: 'left' | 'right'
      navigationTooltips?: string[]
      scrollingSpeed?: number
      easingcss3?: string
      responsiveWidth?: number
      scrollOverflow?: boolean
      fitToSection?: boolean
      keyboardScrolling?: boolean
      recordHistory?: boolean
      afterRender?: () => void
      onLeave?: (origin: Section, destination: Section, direction: 'up' | 'down') => boolean | void
    }
    interface Section {
      anchor: string
      index: number
      item: HTMLElement
    }
  }
  class fullpage {
    constructor(element: string | HTMLElement, options: fullpage.Options)
    destroy(all?: 'all'): void
    setAllowScrolling(allow: boolean): void
    setKeyboardScrolling(allow: boolean): void
  }
  export default fullpage
}
