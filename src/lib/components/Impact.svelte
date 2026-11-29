<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';

  /**
   * The one impact style used everywhere: big tabular "before → after" numbers,
   * the unit, and the drop in the "improved" green.
   */
  let {
    before,
    after,
    unit = 'µg/m³',
    size = 'md',
    t
  }: { before: number; after: number; unit?: string; size?: 'md' | 'lg'; t: Translate } = $props();
  const drop = $derived(before - after);
</script>

<span class="impact {size}">
  <span class="from">{before}</span>
  <span class="arrow" aria-hidden="true">→</span>
  <span class="visually-hidden">{t('impact.to')}</span>
  <strong class="to">{after}</strong>
  <span class="unit">{unit}</span>
  {#if drop > 0}<span class="drop">−{drop}</span>{/if}
</span>

<style>
  .impact {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--s-2);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .from {
    color: var(--ink-2);
    text-decoration: line-through;
    text-decoration-thickness: 1px;
    font-size: 1.05em;
  }

  .to {
    font-size: 1.35em;
    font-weight: 700;
    color: var(--ink);
  }

  .unit {
    color: var(--ink-2);
    font-size: 0.85em;
  }

  .drop {
    color: var(--ok);
    font-weight: 700;
  }

  .lg {
    font-size: var(--fs-lg);
  }

  .lg .to {
    font-size: 1.6em;
  }
</style>
