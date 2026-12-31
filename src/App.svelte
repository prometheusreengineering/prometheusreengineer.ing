<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { crypto, downloads, faq, links, montage, patches, sections, statement, steps, suites, unitTests, wall } from './content.ts'
  import DownloadDialog from './lib/DownloadDialog.svelte'
  import Icon from './lib/Icon.svelte'
  import { bySection, countUp, drift, playInView, reducedMotion, scrub, track, wordByWord } from './lib/motion.ts'
  import { shuffled } from './lib/shuffle.ts'
  import { cached, load, type Stats } from './lib/stats.ts'

  // Every visit shows the clients in a new order, so none is always first: the home clips and the cards, each their own.
  // Not before the script runs: the HTML the build writes has the cards in their own order, and no home clips (`ready`),
  // which would start loading only to be swapped.
  let shots = $state.raw(montage)
  let reels = $state.raw(patches)
  let ready = $state(false)

  let pages: HTMLElement
  let hero: HTMLElement
  let downloading = $state(false)

  // The bar lights the link of the section in the middle of the screen, the logo for the home screen.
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
  function spy() {
    const middle = window.innerHeight / 2
    let at = 'home'
    for (const { anchor } of sections) {
      const box = document.getElementById(anchor)?.getBoundingClientRect()
      if (box && box.top <= middle) at = anchor
    }
    current = at
  }
  const relayout = () => (layout++, spy())

  // The numbers ship with the page and are read again from GitHub (the badges and releases) when it opens.
  const shipped: Stats = { suites, unitTests, downloads }
  let stats: Stats = $state.raw(shipped)
  const games = $derived(stats.suites.reduce((sum, suite) => sum + suite.games, 0))
  const failing = $derived(stats.suites.reduce((sum, suite) => sum + suite.games - suite.passed, 0))

  // The home montage: one clip plays at a time, then hands over to the next; the dots pick one.
  let playing = $state(0)
  let heroVisible = $state(true)
  const clips: HTMLVideoElement[] = $state([])
  const progress: number[] = $state(patches.map(() => 0))

  // The statement's stage: words, then the clips one by one, then the aside, as you scroll through it.
  let staged = $state(false)
  let stageSection: HTMLElement
  let statementInner: HTMLElement
  let statementWords: HTMLElement
  let aside: HTMLElement
  const reelElements: HTMLElement[] = $state([])
  const standalone = patches.filter((patch) => patch.standalone)
  // The stage's timings, in hundredths of the screen's height scrolled: the words light up, then a card starts rising
  // every `every`, and the aside shows after the last. The section is as tall as all of it plus the screen it ends on.
  const words = 100
  const first = 130
  const every = 55
  const rising = 45
  const lastUp = first + every * (patches.length - 1) + rising
  const travel = lastUp + 70
  const part = (at: number, from: number, to: number) => Math.min(1, Math.max(0, (at - from) / (to - from)))
  function stage(p: number) {
    const at = p * travel
    statementWords.style.setProperty('--p', part(at, 0, words).toFixed(3))
    // Card k rises from below the screen to the middle; each later one pushes the ones under it back a little.
    const cards = reelElements.map((_, k) => part(at, first + every * k, first + every * k + rising))
    // Gone by the second card: the cards at the back shrink, and it would show past their corners.
    statementInner.style.opacity = String((1 - 0.8 * cards[0]) * (1 - cards[1]))
    statementInner.style.scale = String(1 - 0.06 * cards[0])
    reelElements.forEach((reel, k) => {
      const behind = cards.slice(k + 1).reduce((sum, q) => sum + q, 0)
      const rise = 1 - Math.pow(1 - cards[k], 3)
      reel.style.translate = `-50% calc(-50% + ${((1 - rise) * 110).toFixed(2)}vh + ${(k - (patches.length - 1) / 2) * 28}px)`
      reel.style.scale = String(1 - 0.05 * behind)
      reel.style.filter = `brightness(${Math.max(0.1, 1 - 0.4 * behind).toFixed(3)})`
      reel.style.visibility = cards[k] > 0 ? 'visible' : 'hidden'
    })
    aside.style.opacity = part(at, lastUp + 10, lastUp + 40).toFixed(3)
  }

  $effect(() => {
    const still = reducedMotion()
    clips.forEach((video, i) => {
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

  onMount(() => {
    shots = shuffled(montage)
    reels = shuffled(patches)
    ready = true
    const recent = cached()
    if (recent) stats = recent
    else void load(shipped).then((read) => (stats = read))
    spy()
    window.addEventListener('scroll', spy, { passive: true })
    window.addEventListener('resize', relayout)
    void document.fonts?.ready.then(relayout)
    const unspy = () => (window.removeEventListener('scroll', spy), window.removeEventListener('resize', relayout))
    // Everything moves with the scroll: each revealed element rises in as it enters the screen (one after another
    // when side by side, by --i), and is in place once all of its section is on screen, and the home screen recedes as you scroll away from it
    // (--h, on the root so the top bar darkens with it).
    const stops = [...pages.querySelectorAll<HTMLElement>('.reveal')].map((element) =>
      track(element, bySection(element, Number(element.style.getPropertyValue('--i') || 0) * 0.06)),
    )
    if (!reducedMotion()) {
      staged = true
      stops.push(track(stageSection, (top, height, screen) => -top / Math.max(1, height - screen), stage))
    }
    stops.push(track(hero, (top, _height, screen) => -top / (screen * 0.8), (p) => document.documentElement.style.setProperty('--h', p.toFixed(3))))
    // A link to a section: the stage has just made the page longer, so where the browser went is no longer it.
    if (location.hash) void tick().then(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }))
    if (reducedMotion()) return unspy
    const heroObserver = new IntersectionObserver(([entry]) => (heroVisible = entry.isIntersecting))
    heroObserver.observe(hero)
    return () => (stops.forEach((stop) => stop()), heroObserver.disconnect(), unspy())
  })
</script>

{#snippet downloadButton()}
  <a class="button primary" href={links.loader} onclick={download}>Download the loader</a>
{/snippet}

<header class="bar enter" style="--d: 500ms" bind:this={bar}>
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

<main bind:this={pages}>
  <section class="section hero" id="home" bind:this={hero}>
    {#if ready}
      <div class="montage enter" aria-hidden="true">
        {#each shots as shot, i (shot.client)}
          <video
            bind:this={clips[i]}
            class:current={i === playing}
            src={shot.clip.src}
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
        Laby Client and Badlion Client, client-side. Free, open source, and kept up to date for you.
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
    <a class="scroll-cue mono enter" style="--d: 900ms" href="#patches">Scroll <Icon name="arrow-down" size={14} /></a>
  </section>

  <!-- The statement and the clips share one long section whose inside stays on screen: scrolling through it lights the
       statement word by word, then brings each client's clip out over it, one after another (stage() below). -->
  <section class="section statement" id="patches" class:staged style:--travel="{travel}vh" bind:this={stageSection}>
    <div class="stage">
      <div class="inner statement-inner" bind:this={statementInner}>
        <h2 class="words" use:wordByWord={{ manual: true }} bind:this={statementWords}>
          {#each statement.words as word, i (i)}
            <span class:accent-word={i >= statement.accentFrom}>{word}</span>{#if word.endsWith('.') && i < statement.words.length - 1}<br />{:else}{' '}{/if}
          {/each}
        </h2>
      </div>
      <div class="reels">
        {#each reels as patch, i (patch.client)}
          <figure class="reel" bind:this={reelElements[i]}>
            <div class="frame">
              <video
                use:playInView
                src={patch.clip.src}
                poster={patch.clip.poster}
                muted
                loop
                playsinline
                preload="metadata"
                aria-label="{patch.client}'s wardrobe with every cosmetic unlocked"
                ontimeupdate={(event) => {
                  const video = event.currentTarget
                  progress[i] = video.duration ? video.currentTime / video.duration : 0
                }}
              ></video>
              <div class="track" aria-hidden="true"><div class="fill" style="transform: scaleX({progress[i]})"></div></div>
            </div>
            <figcaption>
              <span class="reel-client">{patch.client}</span>
              {#if patch.standalone}<span class="tag">Standalone</span>{/if}
              <p>{patch.text}</p>
            </figcaption>
          </figure>
        {/each}
      </div>
      <p class="aside" bind:this={aside}>Client-side only: other players do not see them.</p>
    </div>
  </section>

  <!-- Two rows of cosmetics that drift past each other with the scroll; each opens in Asset Viewer. -->
  <section class="section viewer" id="viewer">
    <div class="inner">
      <h2 class="headline" use:wordByWord>Look before <span class="accent">you load.</span></h2>
      <div class="viewer-row">
        <p class="lead reveal" style="--i: 1">
          Thousands of cosmetics in 3D, from all six clients. Turn them, try them on your own skin, build an outfit.
        </p>
        <a class="button primary reveal" style="--i: 2" href={links.viewer} target="_blank" rel="noopener">Open Asset Viewer</a>
      </div>
    </div>
    <div class="wall">
      {#each wall as row, i (i)}
        <ul class="wall-row" use:drift={{ back: i % 2 === 1 }}>
          {#each row as item (item.href)}
            <li>
              <a class="tile" href={item.href} target="_blank" rel="noopener">
                <img src={item.picture} alt="" width="372" height="356" loading="lazy" />
                <span class="tile-name">{item.name}</span>
                <span class="tile-client">{item.client}</span>
              </a>
            </li>
          {/each}
        </ul>
      {/each}
    </div>
  </section>

  <section class="section tested" id="tested">
    <div class="inner">
      <p class="mono status" class:failing><span class="led"></span>{failing ? `${failing} failing this morning` : 'All passing this morning'}</p>
      <h2 class="headline" use:wordByWord>Tested by <span class="num" use:countUp={{ to: games }}>{games}</span> games,<br /><span class="accent">every single day.</span></h2>
      <p class="lead reveal" style="--i: 1">
        Every Minecraft version the loader's clients ship, on Forge, NeoForge, Fabric and Ornithe, on Windows and Linux.
        Each one starts with the patch and checks it really unlocked everything. If one fails, we know that morning.
        {#each standalone as patch (patch.client)}{patch.client}, on its own, has unit tests, and its game is checked by hand.{/each}
      </p>
      <div class="suites reveal" style="--i: 2">
        {#each stats.suites as suite (suite.name)}
          <div class="suite">
            <span class="suite-name">{suite.name}</span>
            <div class="cells" aria-hidden="true" use:scrub style="--n: {suite.games}">
              {#each { length: suite.games }, k (k)}
                <span class="cell" class:fail={k >= suite.passed} style="--k: {k}"></span>
              {/each}
            </div>
            <span class="mono suite-count">{suite.passed}/{suite.games} passed</span>
          </div>
        {/each}
      </div>
      <p class="small reveal" style="--i: 3">Plus {stats.unitTests} unit tests on Windows and Linux.</p>
    </div>
  </section>

  <section class="section install" id="install">
    <div class="inner">
      <h2 class="headline" use:wordByWord>Install once. <span class="accent">That's it.</span></h2>
      <ol class="steps">
        {#each steps as step, i (step.title)}
          <li class="reveal" style="--i: {i + 1}">
            <span class="step-number">{i + 1}</span>
            <span class="step-title">{step.title}</span>
            <span class="step-text">{step.text}</span>
          </li>
        {/each}
      </ol>
      <div class="actions start reveal" style="--i: 4">
        {@render downloadButton()}
        <span class="small">Forge, NeoForge, Fabric and Ornithe, on Windows, macOS and Linux</span>
      </div>
      {#each standalone as patch (patch.client)}
        <p class="small reveal" style="--i: 5">On {patch.client}? It has <a href={patch.standalone} target="_blank" rel="noopener">its own download</a>.</p>
      {/each}
    </div>
  </section>

  <section class="section questions" id="questions">
    <div class="inner faq-layout">
      <div class="faq-intro">
        <h2 class="headline" use:wordByWord>Straight <span class="accent">answers.</span></h2>
        <p class="lead reveal" style="--i: 1">Anything else? Ask on <a href={links.discord} target="_blank" rel="noopener">Discord</a>.</p>
      </div>
      <div class="faq reveal" style="--i: 2">
        {#each faq as item, i (item.q)}
          <details name="faq" open={i === 0}>
            <summary>{item.q}<span class="plus"><Icon name="plus" size={24} /></span></summary>
            <p>{item.a}{#if item.link}{' '}<a href={item.link.href} target="_blank" rel="noopener">{item.link.text}</a>{/if}</p>
          </details>
        {/each}
      </div>
    </div>
  </section>

  <section class="section support" id="support">
    <div class="inner">
      <p class="count" use:countUp={{ to: stats.downloads }}>{stats.downloads.toLocaleString('en-US')}</p>
      <p class="count-line" use:wordByWord>downloads. <span class="accent">Nobody paid a thing.</span></p>
      <div class="support-row">
        <div class="support-text">
          <p class="lead reveal" style="--i: 0">
            Prometheus took fire from the gods and gave it to people. We think knowledge should be just as free. If you
            can, help keep the fire burning.
          </p>
          <dl class="crypto reveal" style="--i: 1">
            {#each crypto as { coin, address } (coin)}
              <dt>{coin}</dt>
              <dd>{address}</dd>
            {/each}
          </dl>
        </div>
        <div class="actions start reveal" style="--i: 2">
          <a class="button primary" href={links.kofi} target="_blank" rel="noopener">Support us on Ko-fi</a>
          <a class="button" href={links.discord} target="_blank" rel="noopener"><Icon name="discord" /> Join the Discord</a>
          <a class="button" href={links.github} target="_blank" rel="noopener"><Icon name="github" /> Star us on GitHub</a>
        </div>
      </div>
      <footer class="legal">
        <p>
          For educational purposes only. Not affiliated with or endorsed by Mojang, Microsoft, Lunar Client, Essential,
          Dawn Client, PolyPlus, OneClient, LabyMod, Badlion Client or their developers. Using a patch may go against a client's terms of service: you use it at your own
          risk.
        </p>
        <p>
          © 2026 Prometheus Reengineering<br />
          AGPL-3.0-or-later · <a href={links.source} target="_blank" rel="noopener">Source code</a> · <a href={links.notices} target="_blank" rel="noopener">Legal notices</a>
        </p>
      </footer>
    </div>
  </section>
</main>

<DownloadDialog bind:open={downloading} />
