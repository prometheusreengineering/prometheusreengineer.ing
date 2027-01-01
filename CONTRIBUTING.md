# Contributing

Want help contributing? Join the [Discord](https://discord.gg/BFDWmPfmXg)!

Please use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) in your pull request titles.

## Code Contributions

The site is Svelte 5 and Vite, with no other framework. `src/content.ts` holds every fact and link the page shows;
`src/App.svelte` lays it out; `src/lib/stage.ts` goes from section to section with the scroll; `src/lib/stats.ts` reads the live
numbers from GitHub; `src/app.css` has the colors (the logo's), the spacing (a 4px grid) and the animations. The clips
are in `src/clips/`, each with a poster frame, and the pictures of the cosmetics on the wall in `src/cosmetics/`.

### Building

Requires Node.js 22 (`.node-version`).

```sh
npm install
npm run dev      # dev server
npm run check    # type check (svelte-check)
npm run build    # type check + production build in dist/
```

### Testing

```sh
npm test                 # every test (Vitest, jsdom)
npm run test:watch       # rerun on change
npm run test:coverage    # code coverage report in coverage/
```

The tests check the links in `src/content.ts`, reading the live numbers (with GitHub stubbed: tests never reach the
network), and the page itself: the bar, each section, the home clips, the download dialog, and the scroll from section to
section (jsdom has no layout, so a screen is as tall as its window), including the still page for people who ask for less
motion.

CI (`.github/workflows/ci.yml`) runs the type check and every test with coverage on every push to a branch, on pull
requests from forks and on manual runs. The commit shows the results as the Tests and Coverage checks, with no
comments; the Coverage check marks the lines your branch changed that no test ran.

### Rules

- **Facts and links go in `src/content.ts`**, and only facts the projects' own READMEs state: no invented numbers.
- **Nothing from other sites at run time**, but the live numbers and the Web Analytics script Cloudflare adds: fonts, images and clips are bundled, and the page
  only reads GitHub's badges and releases. `public/_headers`' Content-Security-Policy blocks anything else; check a
  change with `npx wrangler@4 dev` after `npm run build`.
- **Keep the still page working**: anything that moves stops under `prefers-reduced-motion`, and shows as it ends.
- **Icons are drawn**, from `src/lib/icons.ts` (Lucide, and the GitHub and Discord marks): no arrows or other symbols
  typed as characters.
- **Clips show only the patched client**, never an account name: record with nametags and the HUD hidden.

### The link preview picture

`public/og.png` (1200x630) is a picture of `scripts/og.html`. After changing that page, draw it again with Chrome or Edge,
from the repository's folder:

```sh
chrome --headless --allow-file-access-from-files --hide-scrollbars --window-size=1200,630 --screenshot=public/og.png "file:///<full path>/scripts/og.html"
```

### Previews and releases

The site is a Cloudflare Worker with static assets (`wrangler.jsonc`), at
[prometheusreengineer.ing](https://prometheusreengineer.ing) and `www.prometheusreengineer.ing`. Every branch but
`main` gets a preview at `<branch>-prometheusreengineering.<subdomain>.workers.dev` once its tests pass (the link is in
the run summary, and in one comment on the branch's pull request). Previews never touch production, and pushes to `main` don't deploy.

To release, write the notes in `.github/release-notes/v<version>.md` (in [the pattern every release follows](https://github.com/prometheusreengineering/.github/blob/main/RELEASE_NOTES.md)), commit them to `main`, then push a tag like
`v1.2.0`:

```sh
git tag v1.2.0
git push --atomic origin main v1.2.0
```

The release workflow (`.github/workflows/release.yml`) checks that the tag is on `main`, runs the type check and every
test, deploys with `wrangler deploy`, and creates the GitHub release with those notes (GitHub's generated ones if the
file is missing). It needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

### AI

The use of AI-generated code is allowed so long as
 - It is used alongside human-generated code (fully vibe-coded PRs are not allowed)
 - You are the one creating and discussing the PR. We do not want to talk to your agent.
 - You are able to explain the code your agent has written as if you wrote it.
