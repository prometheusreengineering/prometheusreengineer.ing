<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { crypto, downloads, faq, links, montage, patches, sections, statement, suites, unitTests, wall } from './content.ts'
  import { endlessColumns } from './lib/columns.ts'
  import DownloadDialog from './lib/DownloadDialog.svelte'
  import { burn } from './lib/fire.ts'
  import Icon from './lib/Icon.svelte'
  import { drawLights, frameOfLights, type Frame } from './lib/lights.ts'
  import { clamp, dial, reducedMotion, smooth } from './lib/motion.ts'
  import { shuffled } from './lib/shuffle.ts'
  import { done, GONE, stageScroll } from './lib/stage.ts'
  import { cached, load, type Stats } from './lib/stats.ts'

  // Every visit shows the home clips in a new order, so no client is always first. Not before the script runs: the HTML
  // the build writes has no home clips (`ready`), which would start loading only to be swapped.
  let shots = $state.raw(montage)
  let ready = $state(false)

  let hero: HTMLElement
  let downloading = $state(false)

  // The bar lights the link of the section on screen, the logo for home and its headline.
  let current = $state('home')
  let bar: HTMLElement | undefined = $state()
  const navLinks: Record<string, HTMLAnchorElement> = $state({})
  // Bumped on resize, when the links move, so the pill is measured again.
  let layout = $state(0)
  const pill = $derived.by(() => {
    void layout
    const link = navLinks[current]
    if (!bar || !link) return null
    // Exact positions (offsetLeft rounds to whole pixels), from the bar's padding box, inside its 1px border.
    const box = link.getBoundingClientRect()
    return { x: box.left - bar.getBoundingClientRect().left - 1, width: box.width }
  })
  const remeasure = () => layout++
  /** Without the stage the sections scroll past: the bar follows the one in the middle of the screen. */
  function spy() {
    const middle = window.innerHeight / 2
    let at = 'home'
    for (const { anchor } of sections) {
      const box = document.getElementById(anchor)?.getBoundingClientRect()
      if (box && box.top <= middle) at = anchor
    }
    current = at
  }

  // The numbers ship with the page and are read again from GitHub (the badges and releases) when it opens.
  const shipped: Stats = { suites, unitTests, downloads }
  let stats: Stats = $state.raw(shipped)
  const games = $derived(stats.suites.reduce((sum, suite) => sum + suite.games, 0))
  // The game of each light, in a random order, so every suite fills along the whole frame. Each game keeps its chance, so
  // the numbers GitHub answers with don't mix the lights again.
  const chances: number[] = []
  const order = $derived(
    stats.suites
      .flatMap((suite, of) => Array.from({ length: suite.games }, (_, k) => ({ of, failed: k >= suite.passed })))
      .map((game, k) => ({ ...game, chance: (chances[k] ??= Math.random()) }))
      .sort((a, b) => a.chance - b.chance),
  )
  /** For each light, whether its game failed. */
  const failed = $derived(order.map((game) => game.failed))
  // How far the numbers have counted, 0 to 1, as their section appears: the games with the lights, one for each that is lit,
  // the downloads with the fire, as far as it is high.
  const counted = $state({ tested: 1, support: 1 })
  const lit = $derived(Math.round(counted.tested * games))
  /** What each suite's line says so far: how many of its lit games passed, and whether one failed. */
  const tally = $derived.by(() => {
    const lines = stats.suites.map((suite) => ({ ...suite, shown: 0, failing: false }))
    for (const { of, failed } of order.slice(0, lit)) {
      if (failed) lines[of].failing = true
      else lines[of].shown++
    }
    return lines
  })
  const digits = new Intl.NumberFormat('en-US')

  // The home montage: one clip plays at a time, then hands over to the next; the dots pick one.
  let playing = $state(0)
  let heroVisible = $state(true)
  const clips: HTMLVideoElement[] = $state([])
  /** The clip that plays, the next, and the last one, still fading out. A loaded clip holds some 50 MB of the graphics card's
      memory, so the others aren't, and none is while home is off the screen. */
  const near = (i: number) => heroVisible && [0, 1, shots.length - 1].includes((i - playing + shots.length) % shots.length)

  // After home the page holds still and the scroll goes from scene to scene (lib/stage.ts): the headline, then a scene
  // for each section. Only with motion: otherwise, and without JavaScript, the sections follow each other down the page.
  let staged = $state(false)
  /** The stage fills the window: home is gone. */
  let onStage = $state(false)
  let long: HTMLElement
  let wallElement: HTMLElement
  let lightsElement: HTMLElement
  let testedText: HTMLElement
  let fire: HTMLCanvasElement
  const scenes = ['statement', ...sections.map((section) => section.anchor as string)]
  const [viewerAt, testedAt, supportAt] = ['viewer', 'tested', 'support'].map((name) => scenes.indexOf(name))
  /** The question whose answer shows. */
  let asked = $state(0)
  const standalone = patches.filter((patch) => patch.standalone)
  const loaded = patches.filter((patch) => !patch.standalone)

  // The lights around the tested section's words, placed once they can be measured.
  let lights: Frame = { lights: [], size: 0 }
  let lightsCanvas: HTMLCanvasElement
  /** How much of the frame is lit, 0 to 1. */
  let traced = 1
  const showLights = () => drawLights(lightsCanvas, lights, failed, traced * games)
  function placeLights() {
    const text = { width: testedText.offsetWidth, height: testedText.offsetHeight }
    lights = frameOfLights(games, lightsElement.clientWidth, lightsElement.clientHeight, text, window.innerWidth > 900 ? 56 : 14)
    showLights()
  }
  function sizeFire() {
    fire.width = fire.clientWidth
    fire.height = fire.clientHeight
  }
  // GitHub may answer with another number of games, or failed ones.
  $effect(() => {
    void failed
    void tick().then(() => lightsElement && placeLights())
  })

  $effect(() => {
    const still = reducedMotion()
    clips.forEach((video, i) => {
      if (!near(i)) {
        // Without an address, load() lets go of the clip; the poster shows again.
        if (video.currentSrc) video.load()
        return
      }
      // The home clips play a fifth faster than recorded, to keep the montage moving.
      video.playbackRate = 1.2
      if (i === playing && heroVisible && !still) {
        void video.play().catch(() => {})
      } else {
        video.pause()
        if (i !== playing) video.currentTime = 0
      }
    })
  })

  /** The download buttons show how it works first; a middle or modified click still opens the release. */
  function download(event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    downloading = true
  }

  /** The stage, and everything that leads to a place on it. Returns what undoes it. */
  function setStage() {
    const columns = endlessColumns(wallElement)
    const aways = [hero, bar!].map((element) => dial(element, '--h'))
    let arriving: number | undefined
    const stage = stageScroll(long, {
      laidOut() {
        columns.measure()
        placeLights()
        sizeFire()
        remeasure()
      },
      moved(pos, t) {
        const away = clamp(window.scrollY / (window.innerHeight * 0.8))
        for (const each of aways) each.set(away)
        onStage = t >= 0
        const now = Math.round(pos)
        current = now ? scenes[now] : 'home'
        // First the unlit lights fade in, then the words; once those are there, halfway, the lights go on.
        counted.tested = clamp((pos - testedAt + 0.5) * 2.1)
        const trace = pos < testedAt + GONE ? counted.tested : 0
        if (trace !== traced) {
          traced = trace
          showLights()
        }
        counted.support = smooth(clamp((pos - supportAt + 1 - GONE) / (1 - GONE)))
        // Someone who came by the keyboard goes on from the section they asked for.
        if (arriving === now && pos === now && t >= 0) {
          arriving = undefined
          document.getElementById(scenes[now])!.focus({ preventScroll: true })
        }
      },
      live(pos, time) {
        const wallShows = pos > viewerAt - 1 + GONE && pos < viewerAt + GONE
        const fireShows = pos > supportAt - 1 + GONE
        if (wallShows) columns.move(pos, time)
        else columns.rest()
        if (fireShows) burn(fire, counted.support, time / 1000)
        return wallShows || fireShows
      },
    })

    // The links in the page go through the stage. Where each step of the browser's history was is kept apart from it, in
    // sessionStorage: the browser reports every change of the history as a page loading, and an ad blocker that adds its
    // style sheets on each (Super Ad Blocker, 1.3 MB) slowed the page to 10 fps when the scroll was saved there.
    const sceneOf = (hash: string) => (hash === '#home' ? -1 : scenes.includes(hash.slice(1)) ? scenes.indexOf(hash.slice(1)) : undefined)
    const stepOf = (state: unknown) => (state as { step?: number } | null)?.step ?? 0
    let step = stepOf(history.state)
    let places: Record<number, number> = {}
    // Only a reload or the browser's back button comes back to a place; a new visit starts at its address.
    if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type !== 'navigate') {
      try {
        places = JSON.parse(sessionStorage.getItem('places') ?? '{}')
      } catch {
        // Storage is blocked or holds something else: start at the address.
      }
    }
    const remember = () => {
      places[step] = stage.at()
      try {
        sessionStorage.setItem('places', JSON.stringify(places))
      } catch {
        // Storage is blocked or full: the steps are still remembered until the page closes.
      }
    }
    const listening = new AbortController()
    const { signal } = listening
    document.addEventListener(
      'click',
      (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        const hash = (event.target as Element).closest('a')?.getAttribute('href') ?? ''
        const scene = hash.startsWith('#') ? sceneOf(hash) : undefined
        if (scene === undefined) return
        event.preventDefault()
        if (hash !== location.hash) {
          remember()
          history.pushState({ step: ++step }, '', hash)
        }
        arriving = event.detail === 0 && scene > 0 ? scene : undefined
        stage.go(scene)
      },
      { signal },
    )
    window.addEventListener('pagehide', remember, { signal })
    window.addEventListener(
      'popstate',
      (event) => {
        remember()
        step = stepOf(event.state)
        stage.go(places[step] === undefined ? (sceneOf(location.hash) ?? -1) : stage.here(places[step]))
      },
      { signal },
    )
    // Tabbing to a cosmetic that is past the edge brings it in; the browser would have scrolled the page to it.
    wallElement.addEventListener(
      'focusin',
      (event) => {
        if (!(event.target as Element).matches(':focus-visible')) return
        stage.hold()
        columns.reveal(event.target as Element)
      },
      { signal },
    )
    history.scrollRestoration = 'manual'
    const linked = sceneOf(location.hash)
    const start = places[step] ?? (linked === undefined ? undefined : done(linked))
    if (start !== undefined) stage.place(start)
    void document.fonts?.ready.then(() => !signal.aborted && stage.layout())
    return () => {
      listening.abort()
      stage.destroy()
      columns.drop()
      for (const each of aways) each.drop()
      history.scrollRestoration = 'auto'
    }
  }

  onMount(() => {
    shots = shuffled(montage)
    ready = true
    const recent = cached()
    if (recent) stats = recent
    else void load(shipped).then((read) => (stats = read))

    if (reducedMotion()) {
      const settle = () => {
        spy()
        remeasure()
        placeLights()
        sizeFire()
        burn(fire, 1, 2)
      }
      settle()
      window.addEventListener('scroll', spy, { passive: true })
      window.addEventListener('resize', settle)
      void document.fonts?.ready.then(settle)
      return () => (window.removeEventListener('scroll', spy), window.removeEventListener('resize', settle))
    }

    const heroObserver = new IntersectionObserver(([entry]) => (heroVisible = entry.isIntersecting))
    heroObserver.observe(hero)
    let gone = false
    let strike = () => {}
    staged = true
    void tick().then(() => {
      if (!gone) strike = setStage()
    })
    return () => {
      gone = true
      heroObserver.disconnect()
      strike()
    }
  })
</script>

{#snippet downloadButton()}
  <a class="button primary" href={links.loader} onclick={download}>Download the loader</a>
{/snippet}

{#snippet row(item: (typeof faq)[number])}<span>{item.q}</span> <b>{item.short}</b>{/snippet}
{#snippet answer(item: (typeof faq)[number])}{item.a}{#if item.link}{' '}<a href={item.link.href} target="_blank" rel="noopener">{item.link.text}</a>{/if}{/snippet}

<header class="bar enter" class:still={onStage} style="--d: 500ms" bind:this={bar}>
  <!-- A lit pill under the logo or link of the section you're in, sliding to the next one as you scroll. -->
  <span class="pill" class:shown={pill} aria-hidden="true" style:translate={pill ? `${pill.x}px 0` : null} style:width={pill ? `${pill.width}px` : null}></span>
  <a
    class="brand"
    class:current={current === 'home'}
    aria-current={current === 'home' ? 'location' : undefined}
    href="#home"
    aria-label="Prometheus Reengineering"
    bind:this={navLinks.home}>
    <img src="/logo.png" alt="" width="26" height="26" />
  </a>
  <nav aria-label="Main">
    {#each sections as section (section.anchor)}
      <a
        class="inside"
        class:current={current === section.anchor}
        aria-current={current === section.anchor ? 'location' : undefined}
        href="#{section.anchor}"
        bind:this={navLinks[section.anchor]}>{section.label}</a
      >
    {/each}
    <span class="divider" aria-hidden="true"></span>
    <a class="external" href={links.github} target="_blank" rel="noopener" aria-label="GitHub (opens in a new tab)"><Icon name="github" /></a>
    <a class="external" href={links.discord} target="_blank" rel="noopener" aria-label="Discord (opens in a new tab)"><Icon name="discord" /></a>
  </nav>
  <a class="button primary small" href={links.loader} onclick={download}>Download</a>
</header>

<main>
  <section class="section hero" id="home" bind:this={hero}>
    {#if ready}
      <div class="montage enter" aria-hidden="true">
        {#each shots as shot, i (shot.client)}
          <video
            bind:this={clips[i]}
            class:current={i === playing}
            src={near(i) ? shot.clip.src : undefined}
            poster={shot.clip.poster}
            muted
            playsinline
            preload={i === 0 ? 'auto' : 'metadata'}
            onended={() => (playing = (i + 1) % shots.length)}
          ></video>
        {/each}
      </div>
    {/if}
    <div class="shade" aria-hidden="true"></div>
    <div class="hero-text">
      <h1 class="enter" style="--d: 300ms">Fire, <span class="accent">taken back.</span></h1>
      <p class="lead enter" style="--d: 450ms">
        Prometheus unlocks every cosmetic in Lunar Client, Essential, Dawn Client, PolyPlus,
        LabyClient and Badlion Client, client-side. Free, open source, and kept up to date for you.
      </p>
      <div class="actions enter" style="--d: 600ms">
        {@render downloadButton()}
        <a class="button glass" href={links.discord} target="_blank" rel="noopener">
          <Icon name="discord" /> Join the Discord
        </a>
      </div>
    </div>
    {#if ready}
      <div class="now-playing enter" style="--d: 750ms">
        <p class="mono" aria-live="polite">Now playing: {#key playing}<span class="swap">{shots[playing].client}</span>{/key}</p>
        <div class="dots">
          {#each shots as shot, i (shot.client)}
            <button type="button" class="dot" class:current={i === playing} aria-label="Show {shot.client}" aria-pressed={i === playing} onclick={() => (playing = i)}></button>
          {/each}
        </div>
      </div>
    {/if}
    <a class="scroll-cue mono enter" style="--d: 900ms" href="#statement">Scroll <Icon name="arrow-down" size={14} /></a>
  </section>

  <!-- One tall element whose inside stays on screen: scrolling through it goes from scene to scene (lib/stage.ts). -->
  <div class="long" class:staged bind:this={long}>
    <div class="stage">
      <section class="section scene statement" id="statement" tabindex="-1">
        <div class="inner">
          <h2 class="words">
            {#each statement.words as word, i (i)}
              <span class="w" class:accent={i >= statement.accentFrom} style="--w: {i}; --n: {statement.words.length}">{word}</span>{#if word.endsWith('.') && i < statement.words.length - 1}<br />{:else}{' '}{/if}
            {/each}
          </h2>
        </div>
      </section>

      <section class="section scene patches" id="patches" tabindex="-1" aria-label="Patches">
        <div class="pad">
          <div class="block">
            {#each patches as patch, i (patch.client)}
              <figure class="patch a" style="--i: {i}; --d: {(0.22 + i * 0.1).toFixed(2)}; --t: 0.28">
                <video
                  src={patch.clip.src}
                  poster={patch.clip.poster}
                  style:object-position="{patch.menuAt} 50%"
                  muted
                  loop
                  playsinline
                  preload="none"
                  aria-label="{patch.client}'s wardrobe with every cosmetic unlocked"
                ></video>
                <figcaption>
                  <h3>{patch.client}</h3>
                  <p>{patch.text}{#if patch.standalone}{' '}<a href={patch.standalone} target="_blank" rel="noopener">Its own download</a>{/if}</p>
                </figcaption>
              </figure>
            {/each}
          </div>
        </div>
      </section>

      <!-- Four columns of cosmetics that never end (lib/columns.ts); each opens in Asset Viewer. -->
      <section class="section scene viewer" id="viewer" tabindex="-1">
        <div class="pad">
          <div class="text">
            <h2 class="headline a fade" style="--d: 0.25; --t: 0.3">Look before <span class="accent">you load.</span></h2>
            <p class="lead a fade" style="--d: 0.4; --t: 0.3">
              Thousands of cosmetics in 3D, from all six clients. Turn them, try them on your own skin, build an outfit.
            </p>
            <div class="a fade" style="--d: 0.55; --t: 0.3">
              <a class="button primary" href={links.viewer} target="_blank" rel="noopener">Open Asset Viewer</a>
            </div>
          </div>
          <div class="wall a" style="--d: 0.25; --t: 0.7" bind:this={wallElement}>
            {#each wall as column, i (i)}
              <ul class="column">
                {#each staged ? [false, true] : [false] as copy (copy)}
                  {#each column as item (item.href)}
                    <li aria-hidden={copy || undefined}>
                      <a class="item" href={item.href} target="_blank" rel="noopener" draggable="false" tabindex={copy ? -1 : undefined}>
                        <img src={item.picture} alt="" width="372" height="356" loading="lazy" draggable="false" />
                        <span>{item.name}</span>
                      </a>
                    </li>
                  {/each}
                {/each}
              </ul>
            {/each}
          </div>
        </div>
      </section>

      <!-- A light for each game, around the words (lib/lights.ts). -->
      <section class="section scene tested" id="tested" tabindex="-1">
        <div class="lights a fade" style="--d: 0.25; --t: 0.1" aria-hidden="true" bind:this={lightsElement}><canvas bind:this={lightsCanvas}></canvas></div>
        <div class="centre a fade" style="--d: 0.35; --t: 0.15" bind:this={testedText}>
          <h2 class="headline">Tested by <br /><span class="num">{digits.format(lit)}</span> games, <span class="accent">every single day.</span></h2>
          <p class="lead">
            Each one starts with the patch and checks it really unlocked everything. If one fails, we know that morning.
            Plus {stats.unitTests} unit tests.
            {#each standalone as patch (patch.client)}{patch.client}'s game is checked by hand.{/each}
          </p>
          <ul class="tally">
            {#each tally as suite (suite.name)}
              <li><b class="num" class:fail={suite.failing} data-full="{suite.games}/{suite.games}">{suite.shown}/{suite.games}</b> {suite.name}</li>
            {/each}
          </ul>
        </div>
      </section>

      <section class="section scene install" id="install" tabindex="-1">
        <div class="pad">
          <div class="text">
            <h2 class="headline a fade" style="--d: 0.25; --t: 0.3">One mod. <span class="accent">That's it.</span></h2>
            <div class="a fade" style="--d: 0.35; --t: 0.3">{@render downloadButton()}</div>
          </div>
          <!-- The loader, and a line to every client it has a patch for. -->
          <div class="tree">
            <img class="jar a" style="--d: 0.25; --t: 0.25" src="/logo.png" alt="The loader" width="112" height="112" />
            <svg class="a" style="--d: 0.4; --t: 0.4" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {#each loaded as patch, i (patch.client)}
                {@const y = ((i + 0.5) / loaded.length) * 100}
                <path d="M0 50C50 50 50 {y} 100 {y}" />
              {/each}
            </svg>
            <ul>
              {#each loaded as patch, i (patch.client)}
                <li class="a fade" style="--d: {(0.58 + i * 0.05).toFixed(2)}; --t: 0.2">{patch.client}</li>
              {/each}
            </ul>
          </div>
          <p class="small a fade" style="--d: 0.7; --t: 0.25">
            Forge, NeoForge, Fabric and Ornithe, on Windows, macOS and Linux.
            {#each standalone as patch (patch.client)}On {patch.client}? It has <a href={patch.standalone} target="_blank" rel="noopener">its own download</a>.{/each}
          </p>
        </div>
      </section>

      <section class="section scene questions" id="questions" tabindex="-1">
        <div class="pad">
          <div class="text">
            <h2 class="headline a fade" style="--d: 0.25; --t: 0.3">Straight <span class="accent">answers.</span></h2>
            <!-- On the stage the picked question's answer is here; they all take the same room, so nothing moves. On the still
                 page each is under its question. -->
            {#if staged}
              <div class="answers a fade" style="--d: 0.45; --t: 0.3" id="answer" aria-live="polite">
                {#each faq as item, i (item.q)}<p class="lead" class:on={i === asked}>{@render answer(item)}</p>{/each}
              </div>
            {/if}
            <!-- A row like the questions', in line with the last of them. -->
            <div class="else a fade" style="--d: 0.7; --t: 0.25">
              <a class="row" href={links.discord} target="_blank" rel="noopener"><span>Anything else?</span> <b>Discord.</b></a>
            </div>
          </div>
          <ul class="board">
            {#each faq as item, i (item.q)}
              <li class="a fade" style="--d: {(0.28 + i * 0.06).toFixed(2)}; --t: 0.25">
                {#if staged}
                  <button class="row" class:on={i === asked} aria-expanded={i === asked} aria-controls="answer" onclick={() => (asked = i)}>{@render row(item)}</button>
                {:else}
                  <h3 class="row on">{@render row(item)}</h3>
                  <p>{@render answer(item)}</p>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      </section>

      <section class="section scene support" id="support" tabindex="-1">
        <canvas class="fire a fade" style="--d: 0.25; --t: 0.3" aria-hidden="true" bind:this={fire}></canvas>
        <div class="pad">
          <p class="count num a fade" style="--d: 0.25">{digits.format(Math.round(stats.downloads * counted.support))}</p>
          <h2 class="count-line a fade" style="--d: 0.32">downloads. <span class="accent">Nobody paid a thing.</span></h2>
          <p class="lead a fade" style="--d: 0.4">If you can, help keep the fire burning.</p>
          <div class="actions a fade" style="--d: 0.46">
            <a class="button primary" href={links.kofi} target="_blank" rel="noopener">Support us on Ko-fi</a>
            <a class="button" href={links.discord} target="_blank" rel="noopener"><Icon name="discord" /> Join the Discord</a>
            <a class="button" href={links.github} target="_blank" rel="noopener"><Icon name="github" /> Star us on GitHub</a>
          </div>
          <dl class="crypto a fade" style="--d: 0.52">
            {#each crypto as { coin, address } (coin)}
              <dt>{coin}</dt>
              <dd>{address}</dd>
            {/each}
          </dl>
          <footer class="legal a fade" style="--d: 0.56">
            <p>
              For educational purposes only. Not affiliated with or endorsed by Mojang, Microsoft, Lunar Client, Essential,
              Dawn Client, PolyPlus, OneClient, LabyMod, Badlion Client or their developers. Using a patch may go against a
              client's terms of service: you use it at your own risk.
            </p>
            <p>
              © 2026 Prometheus Reengineering · AGPL-3.0-or-later · <a href={links.source} target="_blank" rel="noopener">Source code</a> ·
              <a href={links.notices} target="_blank" rel="noopener">Legal notices</a>
            </p>
          </footer>
        </div>
      </section>
    </div>
  </div>
</main>

<DownloadDialog bind:open={downloading} />
