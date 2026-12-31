import { describe, expect, it } from 'vitest'
import { links, montage, patches, sections, steps, wall } from '../src/content.ts'

const allLinks = Object.values(links)

describe('content', () => {
  it('links only over https, to our own places or the services we name', () => {
    for (const href of allLinks) {
      const url = new URL(href)
      expect(url.protocol, href).toBe('https:')
      expect(
        ['github.com', 'discord.gg', 'ko-fi.com'].includes(url.hostname) || url.hostname.endsWith('prometheusreengineer.ing'),
        href,
      ).toBe(true)
    }
  })

  it('links every GitHub page under the organization', () => {
    for (const href of allLinks.filter((h) => new URL(h).hostname === 'github.com')) {
      expect(new URL(href).pathname.split('/')[1], href).toBe('prometheusreengineering')
    }
  })

  it('has one patch for each client', () => {
    expect(patches.map((p) => p.client)).toEqual(['Lunar Client', 'Essential', 'Dawn Client', 'PolyPlus', 'Laby Client', 'Badlion Client'])
    expect(patches.filter((p) => p.standalone).map((p) => p.client)).toEqual(['Badlion Client'])
  })

  it('has a file for every clip and its poster', () => {
    for (const { clip } of [...montage, ...patches]) {
      expect(clip.src).toMatch(/\.mp4$/)
      expect(clip.poster).toMatch(/\.jpg$/)
    }
  })

  it('has a picture and its own page in Asset Viewer for every cosmetic on the wall', () => {
    const cosmetics = wall.flat()
    expect(new Set(cosmetics.map((c) => c.href)).size).toBe(cosmetics.length)
    for (const { name, client, href, picture } of cosmetics) {
      expect(href.startsWith(links.viewer), href).toBe(true)
      expect(new URL(href).pathname, name).toMatch(/^\/(lunar|dawn|polyplus|laby)\/[a-z]+\/[a-z0-9-]+$/)
      expect(picture, name).toContain(`${href.split('/').at(-1)}.webp`)
      expect(patches.map((p) => p.client)).toContain(client)
    }
  })

  it('names each section once, with a plain #anchor', () => {
    const anchors = sections.map((s) => s.anchor)
    expect(new Set(anchors).size).toBe(anchors.length)
    for (const anchor of anchors) expect(anchor).toMatch(/^[a-z][a-z0-9-]*$/)
  })

  it('has three steps', () => {
    expect(steps).toHaveLength(3)
  })
})
