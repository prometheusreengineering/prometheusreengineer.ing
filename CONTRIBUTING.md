# Contributing

Want help contributing? Join the [Discord](https://discord.gg/BFDWmPfmXg)!

Please use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) in your pull request titles.

## Code Contributions

The site is Svelte 5 and Vite, with [fullPage.js](https://alvarotrigo.com/fullPage/) for the full-screen sections.
`src/content.ts` holds every fact and link the page shows; `src/App.svelte` lays it out; `src/lib/fullpage.ts` starts
fullPage.js; `src/app.css` has the colors (the logo's) and the animations.

### Building

Requires Node.js 22 (`.node-version`).

```sh
npm install
npm run dev      # dev server
npm run check    # type check (svelte-check)
npm run build    # type check + production build in dist/
```

fullPage.js needs a license key: open-source GPLv3 projects like this one can
[request one for free](https://alvarotrigo.com/fullPage/extensions/requestKey.html). The build reads it from
`FULLPAGE_LICENSE` (a `.env` file locally, never committed; a repository secret in CI). Without it fullPage.js still
works, with an error in the console.

### Testing

```sh
npm test                 # every test (Vitest, jsdom)
npm run test:watch       # rerun on change
npm run test:coverage    # code coverage report in coverage/
```

The tests check the links in `src/content.ts`, the options fullPage.js starts with, and the page itself with
fullPage.js left out (jsdom has no layout): the header, the GitHub and Discord links, each section, and the animations'
triggers, including the still page for people who ask for less motion.

CI (`.github/workflows/ci.yml`) runs the type check and every test with coverage on every push to a branch, on pull
requests from forks and on manual runs. The commit shows the results as the Tests and Coverage checks, with no
comments; the Coverage check marks the lines your branch changed that no test ran.

### Rules

- **Facts and links go in `src/content.ts`**, and only facts the projects' own READMEs state: no invented numbers.
- **Nothing from other sites at run time**: fonts and images are bundled. `public/_headers`' Content-Security-Policy
  blocks anything else; check a change with `npx wrangler@4 dev` after `npm run build`.
- **Keep the still page working**: anything that moves stops under `prefers-reduced-motion`.
- **Keep fullPage.js's credit** (`credits` in `src/lib/fullpage.ts`): the GPLv3 we use it under asks for it.

### Previews and releases

The site is a Cloudflare Worker with static assets (`wrangler.jsonc`), at
[prometheusreengineer.ing](https://prometheusreengineer.ing) and `www.prometheusreengineer.ing`. Every branch but
`main` gets a preview at `<branch>-prometheusreengineering.<subdomain>.workers.dev` once its tests pass (the link is in
the run summary). Previews never touch production, and pushes to `main` don't deploy.

To release, write the notes in `.github/release-notes/v<version>.md`, commit them to `main`, then push a tag like
`v1.2.0`:

```sh
git tag v1.2.0
git push --atomic origin main v1.2.0
```

The release workflow (`.github/workflows/release.yml`) checks that the tag is on `main`, runs the type check and every
test, deploys with `wrangler deploy`, and creates the GitHub release with those notes (GitHub's generated ones if the
file is missing). It needs the repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and
`FULLPAGE_LICENSE`.

### Moving the site

Until v1.0.0, the domain was served by GitHub Pages from this repository's `main`. Moving it to Cloudflare, once:

1. Add the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (the same values as assetviewer's),
   and `FULLPAGE_LICENSE`.
2. Turn GitHub Pages off for this repository (Settings › Pages), so it stops serving `main`.
3. In Cloudflare, delete the DNS records for `prometheusreengineer.ing` and `www` that point at GitHub Pages:
   `wrangler deploy` makes its own and refuses while others hold those names.
4. Merge the Svelte branch to `main` and push the `v1.0.0` tag. The site is down from step 2 until the release
   deploys, a few minutes.

### AI

The use of AI-generated code is allowed so long as
 - It is used alongside human-generated code (fully vibe-coded PRs are not allowed)
 - You are the one creating and discussing the PR. We do not want to talk to your agent.
 - You are able to explain the code your agent has written as if you wrote it.
