import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { media } from './setup.ts'

const { default: App } = await import('../src/App.svelte')
const { crypto, downloads, faq, links, montage, patches, sections, statement, steps, suites, wall } = await import('../src/content.ts')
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
}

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

  it('shows each patch with its clip, and the statement a line a sentence', () => {
    render(App)
    for (const patch of patches) {
      const figure = screen.getByText(patch.client, { selector: '.reel-client' }).closest('figure')!
      expect(figure.querySelector('video')!.getAttribute('src')).toBe(patch.clip.src)
      // Install and the download dialog link to a standalone patch's release; its card only has the tag.
      expect(figure.querySelector('a')).toBeNull()
      expect(figure.querySelector('.tag')?.textContent).toBe(patch.standalone && 'Standalone')
    }
    const sentences = statement.words.join(' ').split(/(?<=\.) /)
    expect(document.querySelectorAll('.words br')).toHaveLength(sentences.length - 1)
    expect(document.querySelector('.support footer')!.textContent).toContain('Not affiliated')
    expect(screen.getByText(/© 2026 Prometheus Reengineering/).textContent).toContain('AGPL-3.0-or-later')
    expect(screen.getByRole('link', { name: 'Source code' }).getAttribute('href')).toBe(links.source)
    expect(screen.getByRole('link', { name: 'Legal notices' }).getAttribute('href')).toBe(links.notices)
    expect(screen.getByRole('link', { name: 'Support us on Ko-fi' }).getAttribute('href')).toBe(links.kofi)
    for (const { coin, address } of crypto) expect(screen.getByText(coin).nextElementSibling!.textContent).toBe(address)
    for (const item of faq) expect(screen.getByText(item.q)).toBeTruthy()
  })

  it('plays the home clips one after another, and the dots pick one', async () => {
    observe()
    render(App)
    const videos = [...document.querySelectorAll<HTMLVideoElement>('.montage video')]
    // In a random order, each client once.
    const order = videos.map((v) => montage.find((m) => m.clip.src === v.getAttribute('src'))!)
    expect(new Set(order)).toEqual(new Set(montage))
    expect(order).toHaveLength(montage.length)
    const playing = () => document.querySelector('.now-playing .mono')!.textContent
    expect(playing()).toContain(order[0].client)
    await fireEvent(videos[0], new Event('ended'))
    expect(playing()).toContain(order[1].client)
    await fireEvent.click(screen.getByRole('button', { name: `Show ${order[2].client}` }))
    expect(playing()).toContain(order[2].client)
    expect(videos[2].classList.contains('current')).toBe(true)
  })

  /** Puts the element at `top` on the screen (jsdom lays nothing out), scrolls, and waits for the frame that moves it. */
  const place = async (element: Element, top: number) => {
    element.getBoundingClientRect = () => ({ top, height: 100 }) as DOMRect
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
  /** Puts a tall section just below the screen, so its elements wait for their own place on screen. */
  const below = (section: Element) => (section.getBoundingClientRect = () => ({ top: window.innerHeight, height: 2000 }) as DOMRect)
  const progress = (element: Element) => Number((element as HTMLElement).style.getPropertyValue('--p'))

  it('moves everything with the scroll, both ways: an element rises in as its section comes up, and the numbers count', async () => {
    observe()
    render(App)
    const tested = document.getElementById('tested')!
    const lead = tested.querySelector('.lead.reveal')!
    const num = tested.querySelector('.num')!
    const screen = window.innerHeight
    // A long page, so the section can scroll to the middle (jsdom's page has no height).
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 100 * screen })
    /** Scrolls the section's top to `top`, its lead and number a little below it. */
    const at = async (top: number, height = screen) => {
      tested.getBoundingClientRect = () => ({ top, height }) as DOMRect
      num.getBoundingClientRect = () => ({ top: top + 60, height: 100 }) as DOMRect
      await place(lead, top + 160)
    }
    await at(screen)
    expect(progress(lead)).toBe(0)
    expect(num.textContent).toBe('0')
    await at(screen * 0.6)
    expect(progress(lead)).toBeGreaterThan(0)
    expect(progress(lead)).toBeLessThan(1)
    // Done just as the section's bottom edge reaches the bottom of the screen.
    await at(screen / 2 + 40, screen / 2)
    expect(progress(lead)).toBeLessThan(1)
    await at(screen / 2, screen / 2)
    expect(progress(lead)).toBe(1)
    await at(0)
    expect(progress(lead)).toBe(1)
    expect(num.textContent).toBe(String(games))
    // Scrolling back up plays it backwards.
    await at(screen)
    expect(progress(lead)).toBe(0)
  })

  it('shows the home clips and the cards in a new order on each load', () => {
    const orders = () => {
      render(App)
      const found = ['.montage video', '.reel video'].map((all) => [...document.querySelectorAll(all)].map((v) => v.getAttribute('src')))
      cleanup()
      return found
    }
    const random = vi.spyOn(Math, 'random')
    try {
      random.mockReturnValue(0.999)
      const [home, cards] = orders()
      expect(home).toEqual(montage.map((m) => m.clip.src))
      expect(cards).toEqual(patches.map((p) => p.clip.src))
      random.mockReturnValue(0)
      const [otherHome, otherCards] = orders()
      expect(otherHome).not.toEqual(home)
      expect(otherCards).not.toEqual(cards)
      expect([...otherHome].sort()).toEqual([...home].sort())
      expect([...otherCards].sort()).toEqual([...cards].sort())
    } finally {
      random.mockRestore()
    }
  })

  it('brings every clip up in turn, the last one in full before the stage ends', async () => {
    observe()
    render(App)
    const section = document.getElementById('patches')!
    const reels = [...section.querySelectorAll<HTMLElement>('.reel')]
    const height = 10 * window.innerHeight
    const at = async (p: number) => {
      section.getBoundingClientRect = () => ({ top: -p * (height - window.innerHeight), height }) as DOMRect
      window.dispatchEvent(new Event('scroll'))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    await at(0)
    expect(reels.every((reel) => reel.style.visibility === 'hidden')).toBe(true)
    await at(1)
    expect(reels.every((reel) => reel.style.visibility === 'visible' && /\b0(\.00)?vh/.test(reel.style.translate))).toBe(true)
    expect(reels.at(-1)!.style.filter).toBe('brightness(1)')
    // Buried cards go dark, never below what CSS accepts.
    expect(reels[0].style.filter).toBe('brightness(0.1)')
    // The headline is gone, so it can't show past the shrunken cards at the back.
    expect(section.querySelector<HTMLElement>('.statement-inner')!.style.opacity).toBe('0')
    expect(section.querySelector<HTMLElement>('.aside')!.style.opacity).toMatch(/^1(\.000)?$/)
  })

  it('links Asset Viewer, and every cosmetic on the wall to its page there, in a new tab', () => {
    render(App)
    const section = document.getElementById('viewer')!
    const found = [...section.querySelectorAll('a')]
    expect(found.map((a) => a.getAttribute('href'))).toEqual([links.viewer, ...wall.flat().map((c) => c.href)])
    for (const a of found) {
      expect(a.getAttribute('target')).toBe('_blank')
      expect(a.getAttribute('rel')).toContain('noopener')
    }
    for (const { name, client, picture } of wall.flat()) {
      const tile = within(section).getByRole('link', { name: `${name} ${client}` })
      expect(tile.querySelector('img')!.getAttribute('src')).toBe(picture)
      expect(tile.querySelector('img')!.getAttribute('loading')).toBe('lazy')
    }
  })

  it('drifts the rows of the wall past each other, both ways, and goes on from where someone moved one', async () => {
    observe()
    render(App)
    const [first, second] = [...document.querySelectorAll<HTMLElement>('.wall-row')]
    const screen = window.innerHeight
    const third = window.innerWidth / 3
    for (const row of [first, second]) Object.defineProperties(row, { scrollWidth: { value: 5000 }, clientWidth: { value: 1000 } })
    const at = async (top: number) => {
      second.getBoundingClientRect = () => ({ top, height: 100 }) as DOMRect
      await place(first, top)
      return [first.scrollLeft, second.scrollLeft]
    }
    const near = (found: number[], wanted: number[]) => found.forEach((x, i) => expect(x).toBeCloseTo(wanted[i], 3))
    near(await at(screen), [0, third])
    near(await at((screen - 100) / 2), [third / 2, third / 2])
    near(await at(-100), [third, 0])
    near(await at(screen), [0, third])
    // Swiped 500px along, the row keeps that and drifts on.
    first.scrollLeft = 500
    near(await at(-100), [500 + third, 0])
  })

  it('points Badlion players to their own download from Install and the download dialog', () => {
    render(App)
    for (const place of [document.getElementById('install')!, document.querySelector('dialog')!]) {
      const link = [...place.querySelectorAll('a')].find((a) => a.textContent === 'its own download')!
      expect(link.getAttribute('href')).toBe(links.badlion)
      expect(link.getAttribute('target')).toBe('_blank')
    }
  })

  it('lights a headline word by word', async () => {
    observe()
    render(App)
    const headline = document.querySelector('#install h2')!
    const words = [...headline.querySelectorAll<HTMLElement>('.w')].map((w) => w.textContent)
    expect(words).toEqual(['Install', 'once.', "That's", 'it.'])
    expect(headline.textContent).toBe("Install once. That's it.")
    const install = headline.closest('.section')!
    below(install)
    await place(headline, window.innerHeight)
    expect(progress(headline)).toBe(0)
    // Once its section's bottom edge reaches the bottom of the screen it's lit, wherever the headline itself is.
    install.getBoundingClientRect = () => ({ top: window.innerHeight - 2000, height: 2000 }) as DOMRect
    await place(headline, window.innerHeight)
    expect(progress(headline)).toBe(1)
  })

  it('shows everything as it ends, final numbers included, when the user asked for less motion', () => {
    media.reduceMotion = true
    render(App)
    expect([...document.querySelectorAll('.reveal, .scrub-words')].every((e) => !(e as HTMLElement).style.getPropertyValue('--p'))).toBe(true)
    expect(document.querySelector('.num')!.textContent).toBe(String(games))
    expect([...document.querySelectorAll('.wall-row')].every((row) => row.scrollLeft === 0)).toBe(true)
    expect(document.querySelector('.count')!.textContent).toBe(downloads.toLocaleString('en-US'))
  })

  it('shows everything when the browser has no IntersectionObserver', () => {
    const saved = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
    try {
      render(App)
      expect(document.querySelector('.num')!.textContent).toBe(String(games))
      expect(document.querySelector('.reveal')!.getAttribute('style')).not.toContain('--p')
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
