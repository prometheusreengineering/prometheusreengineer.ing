// What search engines and links get: index.html, the HTML the build puts into it, and the Worker's answers.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { faq, links, patches, steps } from '../src/content.ts'
import worker from '../worker/index.ts'

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const html = read('index.html')
const site = 'https://prometheusreengineer.ing/'

describe('index.html', () => {
  const meta = (key: string) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1]

  it('says the same in the tab, to search engines and in link previews, and names every client', () => {
    expect(meta('og:title')).toBe(/<title>([^<]*)/.exec(html)![1])
    expect(meta('og:description')).toBe(meta('description'))
    for (const { client } of patches) expect(meta('description')).toContain(client)
    expect(meta('og:image')).toBe(`${site}og.png`)
    expect(meta('twitter:card')).toBe('summary_large_image')
  })

  it('has a picture of the size it says', () => {
    const png = readFileSync(new URL('../public/og.png', import.meta.url))
    expect([png.readUInt32BE(16), png.readUInt32BE(20)].map(String)).toEqual([meta('og:image:width'), meta('og:image:height')])
  })

  it('describes the project with the links the page has', () => {
    const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]) as { '@graph': Record<string, unknown>[] }
    const of = (type: string) => data['@graph'].find((x) => x['@type'] === type)!
    expect(of('Organization').sameAs).toEqual([links.github, links.discord, links.kofi])
    expect(of('SoftwareApplication').downloadUrl).toBe(links.loader)
  })
})

describe('the HTML the build writes', () => {
  it('has the text of the page, but no home clips to load before their order is known', async () => {
    const { page } = await import('../src/prerender.ts')
    const text = page().replace(/<!--.*?-->/g, '').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
    for (const patch of patches) expect(text).toContain(patch.text)
    for (const step of steps) expect(text).toContain(step.text)
    for (const { q, a } of faq) for (const part of [q, a]) expect(text).toContain(part)
    expect(text).toContain(`href="${links.viewer}"`)
    expect(text).not.toContain('class="montage')
  })
})

describe('the Worker', () => {
  const asked: string[] = []
  const env = { ASSETS: { fetch: (request: Request) => (asked.push(new URL(request.url).pathname), Promise.resolve(new Response('file', { headers: { ETag: '"1"', 'X-Frame-Options': 'DENY' } }))) } }
  const get = (url: string) => worker.fetch(new Request(url), env)

  it('sends www to the one address, path and all', async () => {
    const response = await get('https://www.prometheusreengineer.ing/?a=1')
    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe(`${site}?a=1`)
  })

  it('serves the page, on a preview too', async () => {
    for (const host of [site, 'https://x-prometheusreengineering.example.workers.dev/']) expect((await get(host)).status).toBe(200)
  })

  it('answers for what is not there with 404.html, never to be kept', async () => {
    const response = await get(`${site}assets/gone.js`)
    expect(asked.at(-1)).toBe('/404')
    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
  })
})
