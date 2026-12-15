import { describe, expect, it } from 'vitest'
import { links, patches, sections, steps, tools } from '../src/content.ts'

const allLinks = [...Object.values(links), ...patches.map((p) => p.href), ...tools.map((t) => t.href)]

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

  it('has one patch for each client, each with its own repository', () => {
    expect(patches.map((p) => p.client)).toEqual(['Lunar Client', 'Essential Mod', 'Dawn Client'])
    expect(new Set(patches.map((p) => p.href)).size).toBe(patches.length)
  })

  it('names each section once, with an anchor fullPage.js accepts', () => {
    const anchors = sections.map((s) => s.anchor)
    expect(new Set(anchors).size).toBe(anchors.length)
    for (const anchor of anchors) expect(anchor).toMatch(/^[a-z][a-z0-9-]*$/)
  })

  it('has three steps', () => {
    expect(steps).toHaveLength(3)
  })
})
