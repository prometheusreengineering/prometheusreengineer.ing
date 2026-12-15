<script lang="ts">
  import { onMount } from 'svelte'
  import { free, links, patches, sections, steps, tools } from './content.ts'
  import DownloadDialog from './lib/DownloadDialog.svelte'
  import Icon from './lib/Icon.svelte'
  import { startScroller, type Scroller } from './lib/fullpage.ts'

  let pages: HTMLElement
  let reducedMotion = $state(false)
  let downloading = $state(false)
  let scroller: Scroller | null = null

  // The page stays still behind the download dialog.
  $effect(() => {
    const paused = downloading // read first: with no scroller the call below would skip it, and never rerun
    scroller?.pause(paused)
  })

  /** The hero's download button shows how it works first; a middle or modified click still opens the release. */
  function download(event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    downloading = true
  }

  onMount(() => {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A section's contents animate in the first time it shows: from fullPage.js's callbacks with snap scrolling, and
    // from an IntersectionObserver with plain scrolling (phones). Without motion every section is shown from the start.
    const shown = (section: Element) => section.classList.add('in-view')
    scroller = startScroller(pages, {
      anchors: sections.map((s) => s.anchor),
      tooltips: sections.map((s) => s.label),
      licenseKey: import.meta.env.FULLPAGE_LICENSE ?? '',
      reducedMotion,
      onShow: shown,
    })

    let observer: IntersectionObserver | undefined
    // fullPage.js answers the #anchor links itself; without it they need ids (which fullPage.js refuses to share).
    if (!scroller) pages.querySelectorAll<HTMLElement>('[data-anchor]').forEach((s) => (s.id = s.dataset.anchor!))
    if (reducedMotion || !('IntersectionObserver' in window)) {
      pages.querySelectorAll('.section').forEach(shown)
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              shown(entry.target)
              observer?.unobserve(entry.target)
            }
          }
        },
        { threshold: 0.25 },
      )
      pages.querySelectorAll('.section').forEach((section) => observer!.observe(section))
    }

    return () => {
      observer?.disconnect()
      scroller?.destroy()
    }
  })
</script>

<header class="bar">
  <a class="brand" href="#home">
    <img src="/logo.png" alt="" width="40" height="40" />
    <span>Prometheus Reengineering</span>
  </a>
  <nav aria-label="Main">
    <a href="#patches">Patches</a>
    <a href="#tools">Tools</a>
    <a class="external" href={links.github} target="_blank" rel="noopener" aria-label="GitHub (opens in a new tab)">
      <Icon name="github" />
      <span>GitHub</span>
      <Icon name="external" size={13} />
    </a>
    <a class="external" href={links.discord} target="_blank" rel="noopener" aria-label="Discord (opens in a new tab)">
      <Icon name="discord" />
      <span>Discord</span>
      <Icon name="external" size={13} />
    </a>
  </nav>
</header>

<main bind:this={pages} class:still={reducedMotion}>
  <section class="section hero" data-anchor="home">
    <div class="inner center">
      <img class="logo reveal" style="--i: 0" src="/logo.png" alt="Prometheus Reengineering logo: a hooded figure with a scythe" width="280" height="280" />
      <h1 class="reveal" style="--i: 1">Fire, <span class="accent">taken back.</span></h1>
      <p class="lead reveal" style="--i: 2">
        Prometheus Reengineering unlocks every cosmetic in Lunar Client, Essential Mod and Dawn Client, in your own game.
        Free, open source, and kept up to date for you.
      </p>
      <div class="actions reveal" style="--i: 3">
        <a class="button primary" href={links.loader} onclick={download}>Download the loader</a>
        <a class="button" href={links.discord} target="_blank" rel="noopener">
          <Icon name="discord" /> Join the Discord
        </a>
      </div>
      <p class="small reveal" style="--i: 4">Forge, NeoForge and Fabric · Windows, macOS and Linux</p>
    </div>
    <a class="scroll-cue" href="#how" aria-label="Scroll to how it works"><Icon name="down" size={28} /></a>
  </section>

  <section class="section" data-anchor="how">
    <div class="inner">
      <h2 class="display reveal" style="--i: 0">One jar. Every patch.<br /><span class="dim">Nothing else to install.</span></h2>
      <ol class="steps">
        {#each steps as step, i (step.title)}
          <li class="reveal" style="--i: {i + 1}">
            <span class="number">{i + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        {/each}
      </ol>
      <div class="actions start reveal" style="--i: 4">
        <a class="button primary" href={links.loader}>Get the loader <Icon name="down" /></a>
      </div>
    </div>
  </section>

  <section class="section" data-anchor="patches">
    <div class="inner">
      <h2 class="visually-hidden">Patches</h2>
      <div class="patches">
        {#each patches as patch, i (patch.client)}
          <a class="patch reveal" style="--i: {i}" href={patch.href}>
            <span class="wordmark" aria-hidden="true">{patch.wordmark}</span>
            <span class="about">
              <span class="visually-hidden">{patch.client}: </span>
              <strong>{patch.title}</strong>
              <span>{patch.text}</span>
            </span>
          </a>
        {/each}
      </div>
    </div>
  </section>

  <section class="section" data-anchor="tools">
    <div class="inner">
      <h2 class="display big reveal" style="--i: 0">Tools</h2>
      <p class="lead left reveal" style="--i: 1">What we built to make the patches, open for anyone.</p>
      <div class="cards">
        {#each tools as tool, i (tool.name)}
          <a class="card reveal" style="--i: {i + 2}" href={tool.href}>
            <Icon name={tool.icon} size={48} />
            <h3>{tool.name}</h3>
            <p>{tool.text}</p>
            <span class="go">{tool.action} →</span>
          </a>
        {/each}
      </div>
    </div>
  </section>

  <section class="section" data-anchor="support">
    <div class="inner split">
      <div class="pitch">
        <h2 class="display reveal" style="--i: 0">Support us</h2>
        <p class="quote reveal" style="--i: 1">
          Prometheus took fire from the gods and gave it to people.
          <span class="accent">We think knowledge should be just as free.</span>
        </p>
        <p class="reveal" style="--i: 2">Everything we make is free. If you can, help keep the fire burning.</p>
      </div>
      <div class="price reveal" style="--i: 3">
        <p class="small">What you pay for all of it</p>
        <p class="nothing">Nothing</p>
        <ul>
          {#each free as thing (thing)}
            <li><Icon name="check" /> {thing}</li>
          {/each}
        </ul>
        <a class="button primary wide" href={links.kofi} target="_blank" rel="noopener">Support us on Ko-fi</a>
        <a class="button wide" href={links.github} target="_blank" rel="noopener"><Icon name="github" /> Star us on GitHub</a>
      </div>
    </div>
    <footer class="inner footer">
      <p>
        For educational purposes only. Not affiliated with or endorsed by Mojang, Microsoft, Lunar Client, Essential Mod,
        Dawn Client or their developers. Using a patch may go against a client's terms of service: you use it at your own
        risk.
      </p>
      <p>AGPL-3.0-or-later © Prometheus Reengineering</p>
    </footer>
  </section>
</main>

<DownloadDialog bind:open={downloading} />
