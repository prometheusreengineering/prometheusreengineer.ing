import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { media } from './setup.ts'

const started: { options: { anchors: string[]; onShow(section: HTMLElement): void } }[] = []
const destroyed = vi.fn()
const paused = vi.fn()
vi.mock('../src/lib/fullpage.ts', () => ({
  startScroller: (_element: HTMLElement, options: { reducedMotion: boolean; anchors: string[]; onShow(s: HTMLElement): void }) => {
    if (options.reducedMotion) return null
    started.push({ options })
    return { destroy: destroyed, pause: paused }
  },
}))

const { default: App } = await import('../src/App.svelte')
const { free, links, patches, sections, steps, tools } = await import('../src/content.ts')

/** An IntersectionObserver the test drives by hand. */
class FakeObserver {
  static last: FakeObserver
  observed: Element[] = []
  constructor(private callback: IntersectionObserverCallback) {
    FakeObserver.last = this
  }
  observe(element: Element) {
    this.observed.push(element)
  }
  unobserve(element: Element) {
    this.observed = this.observed.filter((e) => e !== element)
  }
  disconnect() {
    this.observed = []
  }
  show(element: Element, isIntersecting = true) {
    this.callback([{ target: element, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }
}

const sectionElements = () => [...document.querySelectorAll<HTMLElement>('.section')]

describe('App', () => {
  beforeEach(() => {
    started.length = 0
    destroyed.mockClear()
    paused.mockClear()
  })
  afterEach(cleanup)

  it('names Prometheus Reengineering in full at the top left', () => {
    render(App)
    const brand = within(screen.getByRole('banner')).getByRole('link', { name: 'Prometheus Reengineering' })
    expect(brand.getAttribute('href')).toBe('#home')
  })

  it('opens GitHub and Discord in a new tab, each with its mark and the external-link icon', () => {
    render(App)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const [name, href, mark] of [
      ['GitHub (opens in a new tab)', links.github, 'github'],
      ['Discord (opens in a new tab)', links.discord, 'discord'],
    ]) {
      const link = within(nav).getByRole('link', { name })
      expect(link.getAttribute('href')).toBe(href)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toContain('noopener')
      expect(link.querySelector(`[data-icon="${mark}"]`)).not.toBeNull()
      expect(link.querySelector('[data-icon="external"]')).not.toBeNull()
    }
  })

  it('has one section per anchor, in order, and every patch and tool', () => {
    render(App)
    expect(sectionElements().map((s) => s.dataset.anchor)).toEqual(sections.map((s) => s.anchor))
    for (const patch of patches) expect(screen.getByText(patch.title).closest('a')!.getAttribute('href')).toBe(patch.href)
    for (const tool of tools) expect(screen.getByRole('heading', { name: tool.name }).closest('a')!.getAttribute('href')).toBe(tool.href)
    expect(screen.getByRole('link', { name: 'Download the loader' }).getAttribute('href')).toBe(links.loader)
    expect(screen.getByRole('link', { name: 'Get the loader' }).getAttribute('href')).toBe(links.loader)
  })

  it('lists what is free next to the Ko-fi link', () => {
    render(App)
    const support = within(document.querySelector<HTMLElement>('[data-anchor="support"]')!)
    for (const thing of free) expect(support.getByText(thing)).toBeTruthy()
    expect(support.getByRole('link', { name: 'Support us on Ko-fi' }).getAttribute('href')).toBe(links.kofi)
  })

  it('starts fullPage.js with the anchors, shows what it lands on, and stops it on unmount', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { unmount } = render(App)
    expect(started).toHaveLength(1)
    expect(started[0].options.anchors).toEqual(sections.map((s) => s.anchor))
    const [home, how] = sectionElements()
    expect(home.classList.contains('in-view')).toBe(false)
    started[0].options.onShow(how)
    expect(how.classList.contains('in-view')).toBe(true)
    // fullPage.js answers the anchor links itself, so the sections have no ids.
    expect(home.id).toBe('')
    unmount()
    expect(destroyed).toHaveBeenCalled()
  })

  it('shows a section the first time it scrolls into view', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    render(App)
    const observer = FakeObserver.last
    const [, , patchesSection] = sectionElements()
    observer.show(patchesSection, false)
    expect(patchesSection.classList.contains('in-view')).toBe(false)
    observer.show(patchesSection)
    expect(patchesSection.classList.contains('in-view')).toBe(true)
    expect(observer.observed).not.toContain(patchesSection)
  })

  it('shows everything at once, without fullPage.js, when the user asked for less motion', () => {
    media.reduceMotion = true
    render(App)
    expect(started).toHaveLength(0)
    expect(sectionElements().every((s) => s.classList.contains('in-view'))).toBe(true)
    // The #anchor links then need ids to land on.
    expect(sectionElements().map((s) => s.id)).toEqual(sections.map((s) => s.anchor))
    expect(document.querySelector('main')!.classList.contains('still')).toBe(true)
  })

  it('shows everything when the browser has no IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    // `'IntersectionObserver' in window` is still true for an undefined stub: remove it for this test.
    const saved = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
    try {
      render(App)
      expect(sectionElements().every((s) => s.classList.contains('in-view'))).toBe(true)
    } finally {
      if (saved) Object.defineProperty(window, 'IntersectionObserver', saved)
    }
  })

  describe('the download button', () => {
    const dialog = () => document.querySelector('dialog')!
    const open = async () => {
      vi.stubGlobal('IntersectionObserver', FakeObserver)
      render(App)
      const button = screen.getByRole('link', { name: 'Download the loader' })
      // Its own link stays the release, for a middle click or no JavaScript.
      expect(button.getAttribute('href')).toBe(links.loader)
      await fireEvent.click(button)
    }

    it('shows how it works, then links to the release in a new tab, and holds the page still', async () => {
      await open()
      expect(dialog().open).toBe(true)
      const box = within(dialog())
      expect(box.getByRole('heading', { name: 'How it works' })).toBeTruthy()
      for (const step of steps) expect(box.getByRole('heading', { name: step.title })).toBeTruthy()
      const get = box.getByRole('link', { name: 'Download from GitHub' })
      expect(get.getAttribute('href')).toBe(links.loader)
      expect(get.getAttribute('target')).toBe('_blank')
      expect(get.getAttribute('rel')).toContain('noopener')
      expect(paused).toHaveBeenLastCalledWith(true)
    })

    it('closes from its button, the backdrop, Escape and the download link', async () => {
      for (const close of [
        () => fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' })),
        () => fireEvent.click(dialog()),
        () => dialog().close(),
        () => fireEvent.click(within(dialog()).getByRole('link', { name: 'Download from GitHub' })),
      ]) {
        await open()
        await close()
        expect(dialog().open).toBe(false)
        expect(paused).toHaveBeenLastCalledWith(false)
        cleanup()
      }
    })

    it('stays open when clicked inside', async () => {
      await open()
      await fireEvent.click(within(dialog()).getByRole('heading', { name: 'How it works' }))
      expect(dialog().open).toBe(true)
    })

    it('leaves a middle or modified click to the browser', async () => {
      render(App)
      const button = screen.getByRole('link', { name: 'Download the loader' })
      for (const init of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
        button.dispatchEvent(event)
        expect(event.defaultPrevented).toBe(false)
      }
      expect(dialog().open).toBe(false)
    })
  })
})
