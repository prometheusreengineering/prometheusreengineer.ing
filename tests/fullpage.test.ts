import { beforeEach, describe, expect, it, vi } from 'vitest'

type Mock = ReturnType<typeof vi.fn>
const created: { element: HTMLElement; options: Record<string, unknown>; destroy: Mock; scrolling: Mock; keys: Mock }[] = []
vi.mock('fullpage.js', () => ({
  default: class {
    destroy = vi.fn()
    setAllowScrolling = vi.fn()
    setKeyboardScrolling = vi.fn()
    constructor(element: HTMLElement, options: Record<string, unknown>) {
      created.push({ element, options, destroy: this.destroy, scrolling: this.setAllowScrolling, keys: this.setKeyboardScrolling })
    }
  },
}))

const { fullpageOptions, startScroller, RESPONSIVE_WIDTH } = await import('../src/lib/fullpage.ts')

const base = { anchors: ['home', 'patches'], tooltips: ['Home', 'Patches'], licenseKey: 'key', reducedMotion: false }

describe('fullpage', () => {
  beforeEach(() => {
    created.length = 0
    document.body.innerHTML = ''
  })

  it('passes the anchors, tooltips, license key and credit', () => {
    const options = fullpageOptions({ ...base, onShow: () => {} })
    expect(options).toMatchObject({
      licenseKey: 'key',
      anchors: ['home', 'patches'],
      navigationTooltips: ['Home', 'Patches'],
      navigation: true,
      credits: { enabled: true },
      responsiveWidth: RESPONSIVE_WIDTH,
      scrollOverflow: true,
    })
  })

  it('shows the section it lands on first, then each one it moves to', () => {
    const onShow = vi.fn()
    const options = fullpageOptions({ ...base, onShow })
    document.body.innerHTML = '<div class="fp-section">a</div><div class="fp-section active" id="b">b</div>'
    options.afterRender!()
    expect(onShow).toHaveBeenCalledWith(document.getElementById('b'))

    const next = document.createElement('section')
    options.onLeave!({ anchor: 'home', index: 0, item: document.body }, { anchor: 'patches', index: 1, item: next }, 'down')
    expect(onShow).toHaveBeenLastCalledWith(next)
  })

  it('shows nothing after rendering when no section is active', () => {
    const onShow = vi.fn()
    fullpageOptions({ ...base, onShow }).afterRender!()
    expect(onShow).not.toHaveBeenCalled()
  })

  it('starts fullPage.js on the element and destroys all of it', () => {
    const element = document.createElement('main')
    const scroller = startScroller(element, { ...base, onShow: () => {} })
    expect(created).toHaveLength(1)
    expect(created[0].element).toBe(element)
    scroller!.pause(true)
    expect(created[0].scrolling).toHaveBeenLastCalledWith(false)
    expect(created[0].keys).toHaveBeenLastCalledWith(false)
    scroller!.pause(false)
    expect(created[0].scrolling).toHaveBeenLastCalledWith(true)
    expect(created[0].keys).toHaveBeenLastCalledWith(true)
    scroller!.destroy()
    expect(created[0].destroy).toHaveBeenCalledWith('all')
  })

  it("doesn't start when the user asked for less motion", () => {
    expect(startScroller(document.createElement('main'), { ...base, reducedMotion: true, onShow: () => {} })).toBeNull()
    expect(created).toHaveLength(0)
  })
})
