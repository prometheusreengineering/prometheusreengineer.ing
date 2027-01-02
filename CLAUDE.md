# CLAUDE.md

The website at prometheusreengineer.ing: Svelte 5 + Vite, one page whose scroll goes from scene to scene, deployed as a
Cloudflare Worker with static assets like assetviewer. Read [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing,
the rules and releasing.

## Layout

- `src/content.ts`: every fact and link on the page (links, the bar's sections and their anchors, the home montage
  and each patch's clips, the headline's words, the wall's columns, the suites with their shipped numbers, the download
  dialog's steps, the questions). Change copy here, not in the markup. Only facts the projects' READMEs state.
- `src/App.svelte`, top to bottom:
  - The bar: a floating capsule (logo, section links, GitHub and Discord marks, Download). `current` is the scene on
    screen (`home` for home and its headline; on the still page, the section in the middle of the screen), and the `.pill`
    slides under its link, measured with `getBoundingClientRect` (offsets round to whole pixels) and again when the stage is.
  - `#home`: a clip per client, one after another at 1.2× (`onended` hands over, the dots pick one), loaded only near its turn and while home shows (each holds 50 MB of graphics memory); it animates in on load.
  - `.long` > `.stage`: everything after home. The stage is sticky and holds still; its sections are scenes on top of
    each other, and the scroll goes from one to the next. `setStage()` connects it to the bar, the links, the browser's
    history, the wall, the lights and the fire.
    - `#statement`: the headline, lit word by word. It comes up from below home like any section.
    - `#patches`: six wardrobe clips in one block, in the order of `content.ts`, dealt from the bottom of a deck that comes up over the headline (so none changes its depth). Whole clips on a wide window; on a narrow one they fill the tiles, and `menuAt` in `content.ts` is the part of each clip
      that stays in view when it's cut. Badlion Client has `standalone` (the loader doesn't install it): its own
      release link is here, in `#install` and in the download dialog.
    - `#viewer`: the way to Asset Viewer: four endless columns of cosmetics, each a link to its page there.
    - `#tested`: a light per game around the words, red when it failed, traced clockwise with a front that is always straight
      across the frame. The unlit lights fade in, then the words, and only then do they go on. The numbers (all games, and each suite's) count the lights that are lit; which game a light is for is random, so the suites fill together.
    - `#install`: the loader and a line to each client it has a patch for. `#questions`: each with its `short` answer, large; the picked
      one's whole answer is under the headline (on the still page, every answer is under its question). The left is as high as the list, and its `.else` row (Discord) lines up with the list's last; on a narrow window it is the last.
    - `#support`: the downloads, counted as far as the fire is high, the fire, Ko-fi, Discord, GitHub and the crypto addresses (the organization profile's
      Donate image links here), and the legal notices.
- `src/lib/stage.ts`: the scroll. `starts(k)` and `done(k)` say where scene k appears and is complete, in screens.
  It sets `--lit` on the headline, `--out` on the scenes and `--in` on each `.a` (registered as not inherited, so a frame
  styles only what moves). A scene stops, clips too, once the next has come `GONE` far, and only then does the next one show: two are never on screen together (so no `--d` under 0.25). Except the patches, which are dealt over the headline while it fades (`COVERED`). Measure a change to what moves with a
  slowed CPU (`Emulation.setCPUThrottlingRate`, 6): a busy browser is that slow; an `.a` element in `app.css` takes its own part of
  `--in` (`--d` from, `--t` for) as `--s`. Only the scroll moves the scenes, which glide after it (`CHASE`), as a wheel goes in notches: never finish or play a change by itself when it
  stops halfway, and leave the keys to the browser. Links glide to a scene until any input. Never touch `history` while it
  scrolls (places are kept in sessionStorage): each change counts as a page loading, and an ad blocker may add its style sheets again. Only the
  scene on screen isn't `inert`, and only its clips play. A `.pad` too tall for the window is set smaller (`--zoom`):
  nothing in a scene can scroll, so check a change at 1280×600 and 360×640 too.
- `src/lib/columns.ts` (the wall: moves by itself, faster with the scroll, waits under the pointer or the focus),
  `lights.ts` (finds the even frame of that many lights around the words and draws them on a canvas: 576 elements were too slow), `fire.ts` (draws the fire on a canvas).
- `src/lib/motion.ts`: `dial`, `reducedMotion` and the easing. Whatever changes from frame to frame is set with `dial` (a paused
  animation), never in the `style` attribute: with an ad blocker's `[style*=…]` rules each such change checks everything inside the
  element again (Super Ad Blocker: 13 ms a frame on the wall). Its variables are registered in `app.css`. Under reduced motion or without JavaScript there is no stage
  (`.staged` is missing): the sections follow each other down the page as they end, which is what `--in`, `--out` and
  `--lit` default to, and no clip plays.
- `src/lib/shuffle.ts`: `App.svelte` puts the home clips in a random order on every load. The patches keep theirs.
- `src/lib/stats.ts`: on load, reads each suite repository's badges (`games.json`, `unit-tests.json` on its `badges`
  branch, shields format such as "64/64 passed") from raw.githubusercontent.com and its release download counts from
  api.github.com (also `standaloneRepos`, which have unit tests but no games), cached for an hour in localStorage (GitHub allows 60 unauthenticated API calls an hour). Anything it
  can't read keeps the number `content.ts` ships. `public/_headers`' CSP allows exactly those two hosts.
- `src/lib/DownloadDialog.svelte`: every download button opens it (a plain left click; a middle or modified click, or
  no JavaScript, follows the link to the release). A modal `<dialog>` that shows the three steps a second apart, then
  "Download from GitHub" (the release, in a new tab).
- `src/lib/icons.ts`, `Icon.svelte`: Lucide paths (`stroked`) and the GitHub and Discord marks (Simple Icons, CC0).
  No symbols typed as characters.
- `src/clips/`: H.264 (`-preset slower`, faststart, no audio), each with a `.jpg` poster of its first frame: the home clips
  1920 wide at CRF 24, the wardrobes 960 wide at CRF 21 (six play at once, in tiles of up to 480px). `content.ts`
  imports them, so their addresses are hashed and cached for a year.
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
  `fetch` (GitHub never answers, so the shipped numbers show). jsdom has no layout: the
  stage is at the top of the page and a screen is `innerHeight`, so a scroll test sets where the page is, in screens, with
  `starts` and `done`, and waits a frame. What is measured (the fit, the columns, the lights' place) needs a real browser.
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
