// The page's numbers, read live from GitHub: each repository's CI publishes shields badges ("64/64 passed") on its
// orphan badges branch, and the releases API counts downloads. Anything that fails keeps the number content.ts ships.

import { standaloneRepos, type Suite } from '../content.ts'

export type Stats = { suites: Suite[]; unitTests: number; downloads: number }

const org = 'prometheusreengineering'
const badge = (repo: string, name: string) => `https://raw.githubusercontent.com/${org}/${repo}/badges/${name}.json`
const releases = (repo: string) => `https://api.github.com/repos/${org}/${repo}/releases?per_page=100`

/** A badge message such as "63/64 passed", as [passed, total]. */
export function parseBadge(message: unknown): [number, number] | undefined {
  const match = typeof message === 'string' ? /^(\d+)\/(\d+)\b/.exec(message) : null
  return match ? [Number(match[1]), Number(match[2])] : undefined
}

async function json(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return response.json()
}

async function readBadge(repo: string, name: string) {
  const body = (await json(badge(repo, name))) as { message?: unknown }
  const counts = parseBadge(body.message)
  if (!counts) throw new Error(`${repo} ${name}: ${String(body.message)}`)
  return counts
}

async function readDownloads(repo: string) {
  const list = (await json(releases(repo))) as { assets?: { download_count?: number }[] }[]
  return list.flatMap((release) => release.assets ?? []).reduce((sum, asset) => sum + (asset.download_count ?? 0), 0)
}

// Renamed when the repositories change, so nobody sees the old list for an hour.
const cacheKey = 'stats-3'
const cacheMs = 60 * 60 * 1000

/** What was read in the last hour, so a reload doesn't spend GitHub's 60 unauthenticated API calls an hour. */
export function cached(): Stats | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem(cacheKey) ?? 'null') as { at: number; stats: Stats } | null
    return entry && Date.now() - entry.at < cacheMs ? entry.stats : undefined
  } catch {
    return undefined
  }
}

/** Reads every number again. Each one that can't be read keeps its value in `fallback`. */
export async function load(fallback: Stats): Promise<Stats> {
  const settled = <T>(results: PromiseSettledResult<T>[]) => results.map((r) => (r.status === 'fulfilled' ? r.value : undefined))
  const repos = [...fallback.suites.map((suite) => suite.repo), ...standaloneRepos]
  const [games, units, counts] = await Promise.all([
    Promise.allSettled(fallback.suites.map((suite) => readBadge(suite.repo, 'games'))).then(settled),
    Promise.allSettled(repos.map((repo) => readBadge(repo, 'unit-tests'))).then(settled),
    Promise.allSettled(repos.map(readDownloads)).then(settled),
  ])
  const stats: Stats = {
    suites: fallback.suites.map((suite, i) => {
      const read = games[i]
      return read ? { ...suite, passed: read[0], games: read[1] } : suite
    }),
    // A total is only shown when every repository answered; a partial sum would look like a drop.
    unitTests: units.every(Boolean) ? units.reduce((sum, read) => sum + read![1], 0) : fallback.unitTests,
    downloads: counts.every((n) => n !== undefined) ? counts.reduce((sum: number, n) => sum + n!, 0) : fallback.downloads,
  }
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), stats }))
  } catch {
    // Storage full or blocked: the next visit reads GitHub again.
  }
  return stats
}
