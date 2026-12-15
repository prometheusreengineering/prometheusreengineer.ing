# CLAUDE.md

The website at prometheusreengineer.ing: Svelte 5 + Vite, one page of full-screen sections (fullPage.js), deployed as
a Cloudflare Worker with static assets like assetviewer. Read [CONTRIBUTING.md](CONTRIBUTING.md) for building,
testing, the rules and releasing.

## Layout

- `src/content.ts`: every fact and link on the page (links, sections and their anchors, steps, patches with their wordmarks, tools with their icons, and what the support section lists as free). Change
  copy here, not in the markup. Only facts the projects' READMEs state.
- `src/App.svelte`: the fixed bar (logo, "Prometheus Reengineering", Patches, Tools, GitHub and Discord with their
  marks and an external-link icon; on phones only the marks) and the five sections (`.section`, `data-anchor`).
- `src/lib/DownloadDialog.svelte`: the hero's "Download the loader" opens it (a plain left click; a middle or modified
  click, or no JavaScript, follows the link to the release). A modal `<dialog>` that shows the three steps a second
  apart, then "Download from GitHub" (the release, in a new tab). The page is paused behind it (`Scroller.pause`).
- `src/lib/fullpage.ts`: `fullpageOptions` (license key, anchors, dots, `responsiveWidth` 900: below it the page
  scrolls normally, `scrollOverflow` for sections taller than the window, credits on) and `startScroller`, which
  starts nothing under `prefers-reduced-motion`. `src/fullpage.d.ts` declares the part of fullPage.js's API we use: its
  package names a types file it doesn't ship.
- Animations: a section gets `in-view` the first time it shows (fullPage.js's `afterRender`/`onLeave`, plus an
  IntersectionObserver for plain scrolling); `.reveal` children rise in with a stagger from `--i`. Under reduced motion
  every section is `in-view` from the start, the sections get ids (fullPage.js answers `#anchor` links itself and
  refuses ids equal to anchors), and `app.css` stops all animation.
- `src/lib/icons.ts`, `Icon.svelte`: 24×24 paths; GitHub and Discord are their own marks (Simple Icons, CC0).
- Colors: the logo's, in `app.css` `:root`. The page's black is `#000` because the logo's background is exactly that.

## Building / checking

- `npm run check` (svelte-check, fails on warnings), `npm test` (Vitest, jsdom; fullPage.js is mocked: jsdom has no
  layout), `npm run build`. TypeScript stays on 6: svelte-check 4 doesn't accept TypeScript 7.0.
- To see it: `npm run build`, `npx vite preview`, then assetviewer's `scripts/_cdp.mjs` against `http://localhost:4173/`
  (Vite listens on `localhost`, IPv6, not `127.0.0.1`). `window.fullpage_api.moveTo(n)` moves to section n (from 1).
- `FULLPAGE_LICENSE` comes from the environment (Vite `envPrefix`); without it fullPage.js logs an error and shows its
  credit, which it shows anyway.

## CI

`ci.yml` (workflow "CI"), `release.yml` and `pr-report.yml` follow assetviewer's: tests and coverage on every branch
push (doc-only changes skipped), a skip when the same git tree already passed, previews on workers.dev for branches
(skipped without the Cloudflare secrets), deploy and GitHub release on a `v*.*.*` tag on main. `pr-report.yml`,
`pr_report.py`, `coverage_report.py` and `lcov_jacoco.py` are the same files as assetviewer's: change them there too.
No daily run: nothing here changes on its own.
