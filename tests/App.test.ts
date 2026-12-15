import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { media } from './setup.ts'

const { default: App } = await import('../src/App.svelte')
const { downloads, faq, links, montage, patches, sections, steps, suites, tools } = await import('../src/content.ts')
const games = suites.reduce((sum, suite) => sum + suite.games, 0)

/** An IntersectionObserver the test drives by hand; `all` keeps every one the page made. */
class FakeObserver {
  static all: FakeObserver[] = []
  observed: Element[] = []
  constructor(private callback: IntersectionObserverCallback) {
    FakeObserver.all.push(this)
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
  static watching(element: Element) {
    return FakeObserver.all.find((o) => o.observed.includes(element))!
  }
}

const sectionElements = () => [...document.querySelectorAll<HTMLElement>('.section')]
const observe = () => {
  FakeObserver.all = []
  vi.stubGlobal('IntersectionObserver', FakeObserver)
}

describe('App', () => {
  afterEach(cleanup)

  it('names Prometheus Reengineering in full at the top left', () => {
    render(App)
    const brand = within(screen.getByRole('banner')).getByRole('link', { name: 'Prometheus Reengineering' })
    expect(brand.getAttribute('href')).toBe('#home')
  })

  it('links every section from the bar, and GitHub and Discord in a new tab', () => {
    render(App)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const section of sections) {
      expect(within(nav).getByRole('link', { name: section.label }).getAttribute('href')).toBe(`#${section.anchor}`)
      expect(document.getElementById(section.anchor)).not.toBeNull()
    }
    for (const [name, href] of [
      ['GitHub (opens in a new tab)', links.github],
      ['Discord (opens in a new tab)', links.discord],
    ]) {
      const link = within(nav).getByRole('link', { name })
      expect(link.getAttribute('href')).toBe(href)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toContain('noopener')
    }
  })

  it('shows each patch with its clip and source, and every tool in the footer', () => {
    render(App)
    for (const patch of patches) {
      const figure = screen.getByText(patch.client, { selector: '.reel-client' }).closest('figure')!
      expect(figure.querySelector('video')!.getAttribute('src')).toBe(patch.clip.src)
      expect(within(figure).getByRole('link', { name: 'Source ↗' }).getAttribute('href')).toBe(patch.href)
    }
    const footer = within(document.querySelector<HTMLElement>('footer')!)
    for (const tool of tools) expect(footer.getByRole('link', { name: tool.name }).getAttribute('href')).toBe(tool.href)
    expect(screen.getByRole('link', { name: 'Support us on Ko-fi' }).getAttribute('href')).toBe(links.kofi)
    for (const item of faq) expect(screen.getByText(item.q)).toBeTruthy()
  })

  it('plays the home clips one after another, and the dots pick one', async () => {
    observe()
    render(App)
    const videos = [...document.querySelectorAll<HTMLVideoElement>('.montage video')]
    expect(videos.map((v) => v.getAttribute('src'))).toEqual(montage.map((m) => m.clip.src))
    const playing = () => document.querySelector('.now-playing .mono')!.textContent
    expect(playing()).toContain(montage[0].client)
    await fireEvent(videos[0], new Event('ended'))
    expect(playing()).toContain(montage[1].client)
    await fireEvent.click(screen.getByRole('button', { name: `Show ${montage[2].client}` }))
    expect(playing()).toContain(montage[2].client)
    expect(videos[2].classList.contains('current')).toBe(true)
  })

  it('shows a section and its elements each time they scroll into view, and counts its numbers up from 0', () => {
    observe()
    render(App)
    const tested = document.getElementById('tested')!
    const headline = tested.querySelector('.reveal')!
    const sectionsObserver = FakeObserver.watching(tested)
    expect(sectionsObserver.observed).toContain(headline)
    sectionsObserver.show(tested, false)
    expect(tested.classList.contains('in-view')).toBe(false)
    sectionsObserver.show(tested)
    sectionsObserver.show(headline)
    expect(tested.classList.contains('in-view')).toBe(true)
    expect(headline.classList.contains('in-view')).toBe(true)
    // Out of view it resets, so it plays again when it comes back.
    sectionsObserver.show(headline, false)
    expect(headline.classList.contains('in-view')).toBe(false)
    expect(tested.querySelector('.num')!.textContent).toBe('0')
  })

  it('shows everything at once, final numbers included, when the user asked for less motion', () => {
    media.reduceMotion = true
    render(App)
    expect(sectionElements().every((s) => s.classList.contains('in-view'))).toBe(true)
    expect(document.querySelector('.num')!.textContent).toBe(String(games))
    expect(document.querySelector('.count')!.textContent).toBe(downloads.toLocaleString('en-US'))
  })

  it('shows everything when the browser has no IntersectionObserver', () => {
    const saved = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
    try {
      render(App)
      expect(sectionElements().every((s) => s.classList.contains('in-view'))).toBe(true)
    } finally {
      if (saved) Object.defineProperty(window, 'IntersectionObserver', saved)
    }
  })

  describe('a download button', () => {
    const dialog = () => document.querySelector('dialog')!
    const open = async () => {
      observe()
      render(App)
      const button = screen.getAllByRole('link', { name: 'Download the loader' })[0]
      // Its own link stays the release, for a middle click or no JavaScript.
      expect(button.getAttribute('href')).toBe(links.loader)
      await fireEvent.click(button)
    }

    it('shows how it works, then links to the release in a new tab', async () => {
      await open()
      expect(dialog().open).toBe(true)
      const box = within(dialog())
      expect(box.getByRole('heading', { name: 'How it works' })).toBeTruthy()
      for (const step of steps) expect(box.getByRole('heading', { name: step.title })).toBeTruthy()
      const get = box.getByRole('link', { name: 'Download from GitHub' })
      expect(get.getAttribute('href')).toBe(links.loader)
      expect(get.getAttribute('target')).toBe('_blank')
      expect(get.getAttribute('rel')).toContain('noopener')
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
        cleanup()
      }
    })

    it('stays open when clicked inside', async () => {
      await open()
      await fireEvent.click(within(dialog()).getByRole('heading', { name: 'How it works' }))
      expect(dialog().open).toBe(true)
    })

    it('leaves a middle or modified click to the browser', () => {
      render(App)
      for (const button of screen.getAllByRole('link', { name: 'Download the loader' })) {
        for (const init of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) {
          const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
          button.dispatchEvent(event)
          expect(event.defaultPrevented).toBe(false)
        }
      }
      expect(dialog().open).toBe(false)
    })
  })
})
