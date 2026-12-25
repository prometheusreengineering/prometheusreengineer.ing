<script lang="ts">
  import { untrack } from 'svelte'
  import { links, patches, steps } from '../content.ts'
  import Icon from './Icon.svelte'

  /** Opens over the page from the hero's download button: the three steps, one after another, then the release link. */
  let { open = $bindable(false) }: { open?: boolean } = $props()
  let dialog: HTMLDialogElement
  // Counts the openings: the contents are rebuilt for each, so the steps play from the start, and stay while the
  // dialog fades out.
  let shown = $state(0)

  $effect(() => {
    if (open && !dialog.open) {
      untrack(() => shown++)
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  })
</script>

<!-- Escape closes a modal dialog by itself; the click is only for the backdrop around it. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="download"
  aria-labelledby="download-title"
  onclose={() => (open = false)}
  onclick={(event) => {
    if (event.target === dialog) open = false
  }}
>
  {#key shown}
    <div class="body">
      <div class="top">
        <h2 id="download-title">How it works</h2>
        <button class="close" type="button" aria-label="Close" onclick={() => (open = false)}><Icon name="close" /></button>
      </div>
      <ol>
        {#each steps as step, i (step.title)}
          <li style="--i: {i}">
            <span class="number">{i + 1}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        {/each}
      </ol>
      <a
        class="button primary get"
        style="--i: {steps.length}"
        href={links.loader}
        target="_blank"
        rel="noopener"
        onclick={() => (open = false)}
      >
        Download from GitHub <Icon name="external" size={14} />
      </a>
      {#each patches.filter((patch) => patch.standalone) as patch (patch.client)}
        <p class="own" style="--i: {steps.length}">
          On {patch.client}? It has <a href={patch.standalone} target="_blank" rel="noopener" onclick={() => (open = false)}>its own download</a>.
        </p>
      {/each}
    </div>
  {/key}
</dialog>

<style>
  /* Fades and rises in, and back out; the backdrop fades with it. */
  .download {
    opacity: 0;
    transform: translateY(16px) scale(0.98);
    transition:
      opacity 0.35s var(--ease),
      transform 0.35s var(--ease),
      overlay 0.35s allow-discrete,
      display 0.35s allow-discrete;
    width: min(560px, calc(100% - 40px));
    max-height: calc(100% - 40px);
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--raised);
    color: var(--white);
  }
  .download[open] {
    opacity: 1;
    transform: none;
  }
  @starting-style {
    .download[open] {
      opacity: 0;
      transform: translateY(16px) scale(0.98);
    }
  }
  .download::backdrop {
    background: rgb(0 0 0 / 0);
    backdrop-filter: blur(0);
    transition:
      background-color 0.35s var(--ease),
      backdrop-filter 0.35s var(--ease),
      overlay 0.35s allow-discrete,
      display 0.35s allow-discrete;
  }
  .download[open]::backdrop {
    background: rgb(0 0 0 / 0.72);
    backdrop-filter: blur(4px);
  }
  @starting-style {
    .download[open]::backdrop {
      background: rgb(0 0 0 / 0);
      backdrop-filter: blur(0);
    }
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding: 32px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  h2 {
    font-size: 28px;
  }
  .close {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--muted);
    cursor: pointer;
    transition: color 0.2s, background-color 0.2s, transform 0.15s;
  }
  .close:hover {
    color: var(--white);
    background: var(--slate);
  }
  .close:active {
    transform: scale(0.94);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  /* One step a second; the button waits a little longer after the last. Hidden until its turn, so it can't be
     clicked or reached with Tab before it shows. */
  li,
  .get,
  .own {
    animation: arrive 0.6s var(--ease) both;
    animation-delay: calc(var(--i) * 1s + 300ms);
  }
  .get {
    width: 100%;
    animation-delay: calc(var(--i) * 1s + 600ms);
  }
  li {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    gap: 16px;
  }
  .number {
    font-family: var(--display);
    font-size: 40px;
    line-height: 1;
    color: var(--frost);
  }
  h3 {
    font-size: 20px;
  }
  p {
    margin-top: 6px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--ice);
  }
  .own {
    margin-top: -12px;
    text-align: center;
    color: var(--muted);
    animation-delay: calc(var(--i) * 1s + 600ms);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(12px);
      visibility: hidden;
    }
    to {
      opacity: 1;
      transform: none;
      visibility: visible;
    }
  }
</style>
