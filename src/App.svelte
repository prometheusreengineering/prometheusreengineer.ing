<script lang="ts">
  import { onMount } from 'svelte'
  import { free, links, patches, tools } from './content.ts'
  import DownloadDialog from './lib/DownloadDialog.svelte'
  import Icon from './lib/Icon.svelte'

  let pages: HTMLElement
  let downloading = $state(false)
  let picked = $state(0)

  /** Arrow keys, Home and End move between the clients, as in any list of tabs. */
  function pickWithKeys(event: KeyboardEvent) {
    const last = patches.length - 1
    const next = { ArrowDown: picked + 1, ArrowRight: picked + 1, ArrowUp: picked - 1, ArrowLeft: picked - 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    picked = (next + patches.length) % patches.length
    document.getElementById(`patch-tab-${picked}`)?.focus()
  }

  /** The hero's download button shows how it works first; a middle or modified click still opens the release. */
  function download(event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    downloading = true
  }

  onMount(() => {
    // A section's contents animate in the first time it scrolls into view. Without motion, or without an
    // IntersectionObserver, every section shows from the start.
    const shown = (section: Element) => section.classList.add('in-view')
    const sectionElements = pages.querySelectorAll('.section')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      sectionElements.forEach(shown)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            shown(entry.target)
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.25 },
    )
    sectionElements.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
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

<main bind:this={pages}>
  <section class="section hero" id="home">
    <div class="inner center">
      <img class="logo reveal" style="--i: 0" src="/logo.png" alt="Prometheus Reengineering logo: a hooded figure with a scythe" width="280" height="280" />
      <h1 class="reveal" style="--i: 1">Fire, <span class="accent">taken back.</span></h1>
      <p class="lead reveal" style="--i: 2">
        Prometheus for Minecraft unlocks every cosmetic in Lunar Client, Essential Mod and Dawn Client, in your own game.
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
    <a class="scroll-cue" href="#patches" aria-label="Scroll to the patches"><Icon name="down" size={28} /></a>
  </section>

  <section class="section" id="patches">
    <div class="inner">
      <h2 class="display reveal" style="--i: 0">Patches</h2>
      <div class="picker">
        <div class="clients reveal" style="--i: 1">
          <div role="tablist" aria-label="Clients" aria-orientation="vertical">
            {#each patches as patch, i (patch.client)}
              <button
                class="client"
                type="button"
                role="tab"
                id="patch-tab-{i}"
                aria-selected={i === picked}
                aria-controls="patch-panel"
                tabindex={i === picked ? 0 : -1}
                onclick={() => (picked = i)}
                onkeydown={pickWithKeys}
              >
                {patch.client}
              </button>
            {/each}
          </div>
          <p class="note">The loader picks the right one for the client you play and supports multi-patches simultaneously.</p>
        </div>
        <div class="detail reveal" style="--i: 2" id="patch-panel" role="tabpanel" aria-labelledby="patch-tab-{picked}">
          {#key picked}
            <div class="detail-body">
              <ul class="unlocks" aria-label="What it unlocks">
                {#each patches[picked].unlocks as unlock (unlock.name)}
                  <li><Icon name={unlock.icon} size={28} /> {unlock.name}</li>
                {/each}
              </ul>
              <a class="button" href={patches[picked].href} target="_blank" rel="noopener">
                <Icon name="github" /> Source on GitHub <Icon name="external" size={14} />
              </a>
            </div>
          {/key}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="tools">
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

  <section class="section" id="support">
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
