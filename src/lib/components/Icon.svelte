<script lang="ts">
  import { ICONS, type IconName } from '#lib/ui/icons.ts';

  /** Decorative line icon; always paired with visible text, so it is hidden from assistive technology. */
  let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#each ICONS[name] as d (d)}<path {d} />{/each}
</svg>

<style>
  .icon {
    flex: none;
    vertical-align: -0.2em;
  }
</style>
