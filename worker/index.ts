// The site is static files. This only answers the home page's address and those with no file (wrangler.jsonc): it sends
// www to the one address the site has, so search engines don't see it twice, and leaves the rest to the files.
const HOST = 'prometheusreengineer.ing'

export default {
  async fetch(request: Request, env: { ASSETS: { fetch: (request: Request) => Promise<Response> } }): Promise<Response> {
    const url = new URL(request.url)
    if (url.hostname === `www.${HOST}`) {
      url.hostname = HOST
      return Response.redirect(url.href, 301)
    }
    if (url.pathname === '/') return env.ASSETS.fetch(request)
    // 404.html, with the status it is about. Not to be kept: the file may be there after the next release.
    const { body, headers } = await env.ASSETS.fetch(new Request(new URL('/404', url)))
    const own = new Headers(headers)
    own.set('Cache-Control', 'no-store')
    own.delete('ETag')
    return new Response(body, { status: 404, headers: own })
  },
}
