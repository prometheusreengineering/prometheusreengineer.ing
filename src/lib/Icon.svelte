<script lang="ts">
  import { icons, stroked, type IconName } from './icons.ts'

  let { name, size = 18 }: { name: IconName; size?: number } = $props()
  const outline = $derived(stroked.has(name))

</script>

<!-- Decorative: the link around it carries the label. -->
<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  aria-hidden="true"
  fill={outline ? 'none' : 'currentColor'}
  stroke={outline ? 'currentColor' : 'none'}
  stroke-width={outline ? 2 : 0}
  stroke-linecap="round"
  stroke-linejoin="round"
  data-icon={name}
>{#each [icons[name]].flat() as d (d)}<path {d} />{/each}</svg>

<style>
  .icon {
    flex: none;
    display: block;
  }
</style>
