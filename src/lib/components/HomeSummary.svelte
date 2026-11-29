<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { bandFor } from '#lib/model/bands.ts';
  import Icon from './Icon.svelte';
  import Impact from './Impact.svelte';

  /** The whole-home figure, set large: before → after with the % drop once fixes are ticked. */
  let {
    before,
    after,
    pct,
    count,
    t
  }: { before: number; after: number; pct: number; count: number; t: Translate } = $props();
  const band = $derived(bandFor(after));
</script>

<section class="summary" aria-labelledby="summary-title" aria-live="polite">
  <h2 id="summary-title" class="with-icon"><Icon name="home" />{t('home.summaryTitle')}</h2>
  <div class="row">
    {#if count > 0}
      <Impact {before} {after} size="lg" {t} />
      <span class="pct">{t('home.summaryPct', { pct, n: count })}</span>
    {:else}
      <span class="big num">{before}</span>
      <span class="unit">µg/m³</span>
    {/if}
    <span class="band"><span class="swatch band-{band}" aria-hidden="true"></span>{t(`band.${band}`)}</span>
  </div>
  <p class="hint-line">
    {count > 0
      ? t('home.total', { before, after, n: count })
      : `${t('home.summaryNow', { pm: before })}. ${t('home.summaryHint')}`}
  </p>
</section>

<style>
  .summary {
    margin: var(--s-4) 0;
    padding: var(--s-3) 0 var(--s-4);
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }

  h2 {
    margin: 0 0 var(--s-2);
    font-size: var(--fs-md);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--s-2) var(--s-4);
  }

  .big {
    font-size: var(--fs-xxl);
    font-weight: 700;
    line-height: 1.05;
  }

  .unit {
    color: var(--ink-2);
  }

  .pct {
    color: var(--ok);
    font-weight: 700;
  }

  .band {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    font-weight: 600;
  }

  .swatch {
    width: 16px;
    height: 16px;
    border: 1px solid var(--ink);
  }

  .hint-line {
    margin: var(--s-2) 0 0;
    color: var(--ink-2);
    font-size: var(--fs-sm);
  }
</style>
