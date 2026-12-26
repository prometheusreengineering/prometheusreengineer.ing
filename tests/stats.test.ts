import { describe, expect, it, vi } from 'vitest'
import { downloads, standaloneRepos, suites, unitTests } from '../src/content.ts'
import { cached, load, parseBadge } from '../src/lib/stats.ts'

const shipped = { suites, unitTests, downloads }

/** Answers like GitHub: every badge "n-1/n passed" for games, "10/10 passed" for unit tests, two assets of 5 downloads. */
function github(url: string) {
  const body = url.includes('/games.json')
    ? { message: '9/10 passed' }
    : url.includes('/unit-tests.json')
      ? { message: '10/10 passed' }
      : [{ assets: [{ download_count: 5 }] }, { assets: [{ download_count: 5 }] }]
  return Promise.resolve(new Response(JSON.stringify(body)))
}

describe('stats', () => {
  it('reads a badge message', () => {
    expect(parseBadge('63/64 passed')).toEqual([63, 64])
    expect(parseBadge('failing')).toBeUndefined()
    expect(parseBadge(undefined)).toBeUndefined()
  })

  it('reads every number from GitHub and caches it', async () => {
    vi.stubGlobal('fetch', vi.fn(github))
    const stats = await load(shipped)
    expect(stats.suites.map((suite) => [suite.passed, suite.games])).toEqual(suites.map(() => [9, 10]))
    expect(stats.unitTests).toBe(10 * (suites.length + standaloneRepos.length))
    // The standalone patches' unit tests and downloads count too, but they have no games to ask for.
    expect(stats.downloads).toBe(10 * (suites.length + standaloneRepos.length))
    const asked = vi.mocked(fetch).mock.calls.map(([url]) => String(url)).filter((url) => url.includes('minecraft-badlion'))
    expect(asked).toEqual([expect.stringContaining('/unit-tests.json'), expect.stringContaining('/releases')])
    expect(cached()).toEqual(stats)
  })

  it('keeps the shipped numbers for what GitHub does not answer', async () => {
    vi.stubGlobal('fetch', (url: string) => (url.includes('minecraft-dawn') ? Promise.resolve(new Response('', { status: 404 })) : github(url)))
    const stats = await load(shipped)
    expect(stats.suites.find((suite) => suite.repo === 'minecraft-dawn')).toEqual(suites[2])
    expect(stats.unitTests).toBe(unitTests)
    expect(stats.downloads).toBe(downloads)
  })
})
