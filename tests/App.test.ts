import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { done, starts } from '../src/lib/stage.ts'
import { media } from './setup.ts'

const { default: App } = await import('../src/App.svelte')
const { crypto, downloads, faq, links, montage, patches, sections, statement, steps, suites, unitTests, wall } = await import('../src/content.ts')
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
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    history.replaceState(null, '', '/')
  })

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
      const figure = screen.getByText(patch.client, { selector: '.patch h3' }).closest('figure')!
      expect(figure.querySelector('video')!.getAttribute('src')).toBe(patch.clip.src)
      expect(figure.textContent).toContain(patch.text)
      expect(figure.querySelector('a')?.getAttribute('href')).toBe(patch.standalone)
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
    const order = videos.map((v) => montage.find((m) => m.clip.poster === v.getAttribute('poster'))!)
    expect(new Set(order)).toEqual(new Set(montage))
    expect(order).toHaveLength(montage.length)
    const playing = () => document.querySelector('.now-playing .mono')!.textContent
    expect(playing()).toContain(order[0].client)
    await fireEvent(videos[0], new Event('ended'))
    expect(playing()).toContain(order[1].client)
    await fireEvent.click(screen.getByRole('button', { name: `Show ${order[2].client}` }))
    expect(playing()).toContain(order[2].client)
    expect(videos[2].classList.contains('current')).toBe(true)
    // Only the clip that plays and the ones next to it are loaded, and none once home is off the screen.
    const loaded = () => videos.flatMap((v, i) => (v.hasAttribute('src') ? [i] : []))
    expect(loaded()).toEqual([1, 2, 3])
    const home = document.getElementById('home')!
    const observer = FakeObserver.all.find((o) => o.observed.includes(home))!
    observer.show(home, false)
    await waitFor(() => expect(loaded()).toEqual([]))
    observer.show(home)
    await waitFor(() => expect(loaded()).toEqual([1, 2, 3]))
  })

  /** Renders the page with its stage set, and a way to scroll it: `t` is in screens from the top of the stage. */
  const staged = async () => {
    observe()
    render(App)
    const scene = (id: string) => document.getElementById(id)!
    await waitFor(() => expect(scene('patches').style.visibility).toBe('hidden'))
    const clock = performance.now.bind(performance)
    let skipped = 0
    vi.spyOn(performance, 'now').mockImplementation(() => clock() + skipped)
    const to = async (t: number) => {
      // jsdom lays nothing out, so the stage is at the top of the page.
      window.scrollTo({ top: t * window.innerHeight })
      // What shows glides after the scroll: a second later it's there.
      skipped += 1000
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    const showing = () => [...document.querySelectorAll<HTMLElement>('.scene')].filter((s) => s.style.visibility === 'visible').map((s) => s.id)
    return { scene, to, showing }
  }

  it('lights the headline with the scroll, both ways, then goes from scene to scene while the page holds still', async () => {
    const { scene, to, showing } = await staged()
    const lit = () => Number(scene('statement').style.getPropertyValue('--lit'))
    expect([lit(), showing()]).toEqual([0, ['statement']])
    await to(0.5)
    expect(lit()).toBe(0.5)
    await to(0.25)
    expect(lit()).toBe(0.25)
    for (const [i, { anchor }] of sections.entries()) {
      const before = i ? sections[i - 1].anchor : 'statement'
      await to((starts(i + 1) + done(i + 1)) / 2)
      // The one before is gone by now, and stopped; only the headline still fades, under the patches dealt over it.
      expect(showing()).toEqual(i ? [anchor] : [before, anchor])
      for (const part of scene(anchor).querySelectorAll<HTMLElement>('.a')) expect(Number(part.style.getPropertyValue('--in'))).toBeCloseTo(0.5, 2)
      // After the patches, two are never on screen together: the one before fades out, and only then this one starts.
      const way = done(i + 1) - starts(i + 1)
      await to(starts(i + 1) + way * 0.2)
      expect(showing()).toEqual(i ? [before] : [before, anchor])
      await to(starts(i + 1) + way * (i ? 0.27 : 0.77))
      expect(showing()).toEqual([anchor])
      await to(done(i + 1) + 0.01)
      expect(showing()).toEqual([anchor])
      // Only the scene on screen takes clicks and Tab.
      expect([...document.querySelectorAll<HTMLElement>('.scene')].filter((s) => !s.inert).map((s) => s.id)).toEqual([anchor])
      expect(document.querySelector('.bar [aria-current]')!.getAttribute('href')).toBe(`#${anchor}`)
    }
    await to(0)
    expect(showing()).toEqual(['statement'])
    expect(document.querySelector('.bar [aria-current]')!.getAttribute('href')).toBe('#home')
  })

  it('counts the games and the downloads as their scenes appear', async () => {
    const { to } = await staged()
    const number = (section: string) => document.querySelector(`#${section} .num`)!.textContent
    for (const [section, all] of [['tested', games], ['support', downloads]] as const) {
      const k = sections.findIndex((s) => s.anchor === section) + 1
      await to(starts(k))
      expect(number(section)).toBe('0')
      await to(starts(k) + (done(k) - starts(k)) * 0.7)
      expect(Number(number(section)!.replace(',', ''))).toBeGreaterThan(0)
      expect(Number(number(section)!.replace(',', ''))).toBeLessThan(all)
      await to(done(k) + 0.01)
      expect(number(section)).toBe(all.toLocaleString('en-US'))
    }
  })

  it('counts a game for each light, every suite filling at once', async () => {
    const { to } = await staged()
    const k = sections.findIndex((s) => s.anchor === 'tested') + 1
    const shown = () => [...document.querySelectorAll('.tally b')].map((b) => b.textContent!.split('/').map(Number))
    for (const part of [0, 0.45, 0.55, 0.65, 0.8, 1]) {
      await to(starts(k) + (done(k) - starts(k)) * part + (part === 1 ? 0.01 : 0))
      const all = Number(document.querySelector('#tested .num')!.textContent)
      const suite = shown()
      // The words are all there before the first light goes on.
      if (part < 0.5) expect(all).toBe(0)
      else expect(all).toBeGreaterThan(0)
      expect(suite.map(([, of]) => of)).toEqual(suites.map((s) => s.games))
      expect(suite.reduce((sum, [n]) => sum + n, 0)).toBe(all)
      // Their lights are mixed: partway, the large ones have all begun and none is full.
      if (part === 0.65) for (const [n, of] of suite.filter(([, of]) => of > 50)) expect(n > 0 && n < of).toBe(true)
    }
    expect(shown()).toEqual(suites.map((s) => [s.passed, s.games]))
  })

  const at = () => window.scrollY / window.innerHeight

  it('plays a wardrobe only while its tile shows', async () => {
    const playing = new Set<HTMLMediaElement>()
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      playing.add(this)
      return Promise.resolve()
    })
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      playing.delete(this)
    })
    const paused = vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
      return !playing.has(this)
    })
    try {
      const { to } = await staged()
      const count = () => [...playing].filter((video) => video.closest('.patch')).length
      for (const [t, clips] of [[1, 0], [(starts(1) + done(1)) / 2, 3], [starts(1) + (done(1) - starts(1)) * 0.6, 4], [done(1), 6], [starts(2) - 0.1, 6], [starts(2) + 0.2, 0], [done(4), 0]]) {
        await to(t)
        expect(count(), `at ${t}`).toBe(clips)
      }
    } finally {
      for (const mock of [play, pause, paused]) mock.mockRestore()
    }
  })

  it('goes to a section from its link and back with the browser', async () => {
    const { showing } = await staged()
    const arrives = (id: string) => waitFor(() => expect(showing()).toEqual([id]), { timeout: 3000 })
    await fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Tested' }))
    await arrives('tested')
    expect(location.hash).toBe('#tested')
    // A click that came from the keyboard takes the focus along.
    await waitFor(() => expect(document.activeElement!.id).toBe('tested'), { timeout: 3000 })
    // The step before was the headline, where the link was clicked.
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
    await arrives('statement')
  }, 15_000)

  it('leaves the history alone while it scrolls: an ad blocker adds its style sheets again on every change', async () => {
    const { to } = await staged()
    const [replace, push] = [vi.spyOn(history, 'replaceState'), vi.spyOn(history, 'pushState')]
    for (const t of [done(1), done(2), starts(3) + 0.5]) {
      await to(t)
      await new Promise((resolve) => setTimeout(resolve, 300))
    }
    expect(replace).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  it('stays where the scroll stops, halfway through a change too', async () => {
    const { to, showing } = await staged()
    for (const t of [starts(2) + 0.5, starts(2) + 1.2, starts(1) + 0.9]) {
      await to(t)
      const shown = showing()
      await new Promise((resolve) => setTimeout(resolve, 500))
      expect(at()).toBeCloseTo(t, 5)
      expect(showing()).toEqual(shown)
    }
  })

  it('glides after the scroll instead of jumping with each notch', async () => {
    const { scene, to } = await staged()
    await to(0.2)
    window.scrollTo({ top: 0.6 * window.innerHeight })
    const lit: number[] = []
    await waitFor(() => {
      lit.push(Number(scene('statement').style.getPropertyValue('--lit')))
      expect(lit.at(-1)).toBe(0.6)
    }, { timeout: 2000, interval: 15 })
    expect(new Set(lit).size).toBeGreaterThan(5)
    expect(lit).toEqual([...lit].sort((a, b) => a - b))
  })

  it('leaves the keys to the browser, and any input ends a glide', async () => {
    await staged()
    for (const key of ['ArrowDown', 'PageDown', ' ', 'End']) expect(await fireEvent.keyDown(document.body, { key })).toBe(true)
    await fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Viewer' }))
    await new Promise((resolve) => setTimeout(resolve, 200))
    await fireEvent.wheel(window)
    const stopped = at()
    expect(stopped).toBeLessThan(done(2))
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(at()).toBe(stopped)
  })

  it('comes back to where it was on a reload, between two scenes too', async () => {
    const { to } = await staged()
    await to(starts(4) + 0.6)
    window.dispatchEvent(new Event('pagehide'))
    cleanup()
    await to(0)
    await staged()
    expect(at()).toBeCloseTo(starts(4) + 0.6, 5)
  })

  it('opens on the section the address names', async () => {
    history.replaceState(null, '', '#support')
    const { showing } = await staged()
    expect(showing()).toEqual(['support'])
  })

  it('shows the home clips in a new order on each load, and the patches always in theirs', () => {
    const orders = () => {
      render(App)
      const found = ['.montage video', '.patch video'].map((all) => [...document.querySelectorAll(all)].map((v) => v.getAttribute('poster')))
      cleanup()
      return found
    }
    const random = vi.spyOn(Math, 'random')
    try {
      random.mockReturnValue(0.999)
      const [home, cards] = orders()
      expect(home).toEqual(montage.map((m) => m.clip.poster))
      expect(cards).toEqual(patches.map((p) => p.clip.poster))
      random.mockReturnValue(0)
      const [otherHome, otherCards] = orders()
      expect(otherHome).not.toEqual(home)
      expect(otherCards).toEqual(cards)
      expect([...otherHome].sort()).toEqual([...home].sort())
    } finally {
      random.mockRestore()
    }
  })

  it('links Asset Viewer, and every cosmetic on the wall to its page there, in a new tab', () => {
    render(App)
    const section = document.getElementById('viewer')!
    // Each column has its list twice, to go on without an end; the second is for the eyes only.
    const found = [...section.querySelectorAll('a')].filter((a) => !a.closest('[aria-hidden]'))
    expect(found.map((a) => a.getAttribute('href'))).toEqual([links.viewer, ...wall.flat().map((c) => c.href)])
    for (const a of found) {
      expect(a.getAttribute('target')).toBe('_blank')
      expect(a.getAttribute('rel')).toContain('noopener')
    }
    for (const { name, picture } of wall.flat()) {
      const tile = within(section).getByRole('link', { name })
      expect(tile.querySelector('img')!.getAttribute('src')).toBe(picture)
      expect(tile.querySelector('img')!.getAttribute('loading')).toBe('lazy')
    }
  })

  it('says how many games of each suite passed, in red where one failed', async () => {
    media.reduceMotion = true
    localStorage.setItem('stats-4', JSON.stringify({ at: Date.now(), stats: { suites: suites.map((s, i) => (i ? s : { ...s, passed: s.games - 2 })), unitTests, downloads } }))
    render(App)
    await waitFor(() => expect([...document.querySelectorAll('.tally b.fail')].map((b) => b.textContent)).toEqual([`${suites[0].games - 2}/${suites[0].games}`]))
    expect(document.querySelectorAll('.tally li')).toHaveLength(suites.length)
  })

  it('answers every question in short, and the picked one in full', async () => {
    const { scene } = await staged()
    const rows = [...scene('questions').querySelectorAll<HTMLElement>('button.row')]
    expect(rows.map((row) => row.querySelector('b')!.textContent)).toEqual(faq.map((item) => item.short))
    const shown = () => [...document.querySelectorAll('#answer .on')].map((p) => p.textContent)
    expect(shown()).toEqual([expect.stringContaining(faq[0].a)])
    await fireEvent.click(rows[4])
    expect(shown()).toEqual([expect.stringContaining(faq[4].a)])
    expect(rows.map((row) => row.getAttribute('aria-expanded'))).toEqual(faq.map((_, k) => String(k === 4)))
  })

  it('draws a line from the loader to every client it has a patch for', () => {
    render(App)
    const loaded = patches.filter((p) => !p.standalone).map((p) => p.client)
    expect([...document.querySelectorAll('.tree li')].map((li) => li.textContent)).toEqual(loaded)
    expect(document.querySelectorAll('.tree path')).toHaveLength(loaded.length)
  })

  it('points Badlion players to their own download from Install and the download dialog', () => {
    render(App)
    for (const place of [document.getElementById('install')!, document.querySelector('dialog')!]) {
      const link = [...place.querySelectorAll('a')].find((a) => a.textContent === 'its own download')!
      expect(link.getAttribute('href')).toBe(links.badlion)
      expect(link.getAttribute('target')).toBe('_blank')
    }
  })

  /** An ordinary page: nothing hidden, moved or cut off, and the links are the browser's own. */
  const still = () => {
    expect(document.querySelector('.staged')).toBeNull()
    for (const scene of document.querySelectorAll<HTMLElement>('.scene')) {
      expect(scene.style.cssText).toBe('')
      expect(scene.inert).toBeFalsy()
    }
    expect(document.querySelector('#tested .num')!.textContent).toBe(String(games))
    expect(document.querySelector('.count')!.textContent).toBe(downloads.toLocaleString('en-US'))
    expect(document.querySelectorAll('.item')).toHaveLength(wall.flat().length)
    expect([...document.querySelectorAll('.board p')].map((p) => p.textContent)).toEqual(faq.map((item) => expect.stringContaining(item.a)))
  }

  it('shows every section as it ends, one under the other, when the user asked for less motion', async () => {
    media.reduceMotion = true
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    render(App)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    still()
    expect(play).not.toHaveBeenCalled()
    play.mockRestore()
  })

  it('does the same when the browser has no IntersectionObserver', () => {
    const saved = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver')
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
    try {
      render(App)
      still()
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
