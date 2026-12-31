# CLAUDE.md

The website at prometheusreengineer.ing: Svelte 5 + Vite, one page that moves with the scroll, deployed as a
Cloudflare Worker with static assets like assetviewer. Read [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing,
the rules and releasing.

## Layout

- `src/content.ts`: every fact and link on the page (links, the bar's sections and their anchors, the home montage
  and each patch's clips, the statement's words, the suites with their shipped numbers, steps and questions). Change
  copy here, not in the markup. Only facts the projects' READMEs state.
- `src/App.svelte`, top to bottom:
  - The bar: a floating capsule (logo, section links, GitHub and Discord marks, Download). `current` is the last
    section whose top is at or above the middle of the screen (`home` above them all), and the `.pill` slides under
    its link, measured with `getBoundingClientRect` (offsets round to whole pixels) and again on resize and when the
    fonts load.
  - `#home`: a clip per client, one after another at 1.2× (`onended` hands over, the dots pick one); it animates in on load,
    the only timed animation on the page.
  - `#patches`: the statement and a clip per patch in one tall section (as tall as `travel`, from the number of patches) with a sticky `.stage` (only with motion).
    `stage(p)` lights the words one by one, then raises each clip as a card over them. Without motion they're a zigzag. A patch with
    `standalone` (Badlion Client: the loader doesn't install it) shows a tag here, and its own release link in
    `#install` and in the download dialog.
  - `#viewer`: the way to Asset Viewer: two rows of cosmetics (`wall` in `content.ts`), each a link to its page there. The rows
    are real scrollers, moved by `drift`, so they can be swiped and tabbed through; under reduced motion they wrap.
  - `#tested` (a square per game, red when it failed), `#install`, `#questions` (`<details name="faq">`), `#support` (Ko-fi, Discord, GitHub, and the crypto addresses from `content.ts`; the organization profile's Donate image links here).
- `src/lib/motion.ts`: the page moves with the scroll, both ways, not on timers. `track(node, range, apply)` keeps an
  element's progress (0 to 1) from its position, all on one scroll listener, once per frame. `bySection` is
  the usual range: it starts as the element comes onto the screen and is done when its section's bottom edge reaches
  the bottom of the window (for the last section, where the page stops). `wordByWord` splits a headline into `.w`
  spans (`--w`, `--n`, `--p`; `manual` leaves `--p` to the caller), `countUp` counts with the scroll, `drift` scrolls
  a row sideways, `playInView` plays a clip only while it's on screen. CSS reads `var(--p, 1)`, so under reduced motion (nothing is tracked) or
  without JavaScript everything shows as it ends.
- `src/lib/shuffle.ts`: `App.svelte` puts the home clips and the patches' cards each in a random order on every load;
  the order in `content.ts` only sets the order elsewhere.
- `src/lib/stats.ts`: on load, reads each suite repository's badges (`games.json`, `unit-tests.json` on its `badges`
  branch, shields format such as "64/64 passed") from raw.githubusercontent.com and its release download counts from
  api.github.com (also `standaloneRepos`, which have unit tests but no games), cached for an hour in localStorage (GitHub allows 60 unauthenticated API calls an hour). Anything it
  can't read keeps the number `content.ts` ships. `public/_headers`' CSP allows exactly those two hosts.
- `src/lib/DownloadDialog.svelte`: every download button opens it (a plain left click; a middle or modified click, or
  no JavaScript, follows the link to the release). A modal `<dialog>` that shows the three steps a second apart, then
  "Download from GitHub" (the release, in a new tab).
- `src/lib/icons.ts`, `Icon.svelte`: Lucide paths (`stroked`) and the GitHub and Discord marks (Simple Icons, CC0).
  No symbols typed as characters.
- `src/clips/`: 1920 wide H.264 (`-preset slower`, CRF 24 for the home clips and 25 for the wardrobes, encoded from CRF 19
  ones; faststart, no audio), each with a `.jpg` poster of its first frame. `content.ts` imports them, so their
  addresses are hashed and cached for a year.
  `lunar-home` is 1600 wide at CRF 23: its full-size recording was lost. No account name may show in a clip.
- `src/cosmetics/`: the wall's pictures, WebP, 372×356, taken from Asset Viewer's cards on its black background; each is named
  after the last part of the cosmetic's address there. Loaded lazily and never inlined.
- Colors: the logo's, in `app.css` `:root`. The page's black is `#000` because the logo's background is exactly that.
  Spacing keeps to a 4px grid, and corners nest (outer radius = inner radius + padding).

## Legal notices

`NOTICE.md` has the terms added to the AGPL. The copyright line stands in the page's footer, in `index.html` and `404.html`,
and at the top of every built script (`banner` in `vite.config.ts`): keep all of them.

## Search engines and link previews

- `index.html` has the title, texts, picture and structured data; `tests/search.test.ts` compares them with `content.ts`.
- `npm run build` ends with `scripts/prerender.mjs`: it renders `App` to HTML (`src/prerender.ts`) into `dist/index.html`,
  and `main.ts` hydrates it. So `App.svelte`'s first render must be the same everywhere: anything random, stored or
  measured waits for `onMount` (the shuffled order, the last hour's numbers, the home clips behind `ready`).
- The script also adds `?v=<hash>` to `/og.png`: Discord keeps a picture for its address.
- `worker/index.ts` runs only for `/` and for what has no file: `www` goes to the main address, and missing pages get
  `404.html` (a second Vite page, `src/404.css`) with status 404 and `no-store`. `"404-page"` in `wrangler.jsonc` would
  let a missing `/assets/` file be cached for a year.

## Building / checking

- `npm run check` (svelte-check, fails on warnings), `npm test` (Vitest, jsdom), `npm run build` (both checks, then
  the bundle). TypeScript stays on 6: svelte-check 4 doesn't accept TypeScript 7.0.
- Tests: `tests/setup.ts` stubs `matchMedia` (`media.reduceMotion`), the dialog's modal methods, media playback and
  `fetch` (GitHub never answers, so the shipped numbers show). jsdom has no layout, so a scroll test sets
  `getBoundingClientRect` on the element and its section, and the document's `scrollHeight` (jsdom reports 0), then
  dispatches `scroll` and waits a frame.
- To see it: `npm run build`, `npx vite preview`, then drive Edge over the DevTools protocol against
  `http://localhost:4173/` (Vite listens on `localhost`, IPv6, not `127.0.0.1`). Set the size with
  `Emulation.setDeviceMetricsOverride`, scroll with `scrollTo({ top, behavior: 'instant' })` and wait two frames
  before a capture; `captureScreenshot`'s clip is in page coordinates, not the window's.

## CI

`ci.yml` (workflow "CI"), `release.yml` and `pr-report.yml` follow assetviewer's: tests and coverage on every branch
push (doc-only changes skipped), a skip when the same git tree already passed, previews on workers.dev for branches
(skipped without the Cloudflare secrets; the link goes once in a comment on the branch's open pull request), deploy and GitHub release on a `v*.*.*` tag on main, with notes from
`.github/release-notes/<tag>.md`. `pr_report.py`, `coverage_report.py` and `lcov_jacoco.py` (the `ci` action) and what `pr-report.yml`
does (`report.yml`) come from [prometheusreengineering/.github](https://github.com/prometheusreengineering/.github): change them there, never here. Every CI run is one embed in Discord's CI channel (`pr_report.py discord`, with the org secret `DISCORD_CI_WEBHOOK`). No daily run: the live numbers update in the browser.
