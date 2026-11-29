<script lang="ts">
  import { hourLabel, type Translate } from '#lib/i18n/index.ts';
  import type { Lang } from '#lib/schemas/home.ts';
  import { bandFor } from '#lib/model/bands.ts';
  import type { CleanestHour, HourPm } from '#lib/model/hours.ts';

  let {
    hours,
    cleanest,
    lang,
    t
  }: { hours: HourPm[]; cleanest: CleanestHour | null; lang: Lang; t: Translate } = $props();

  const W = 480;
  const H = 96;
  const BASE = 70;
  const max = $derived(Math.max(1, ...hours.map((h) => h.pm25)));
  const min = $derived(hours.length ? Math.min(...hours.map((h) => h.pm25)) : 0);
  const slot = $derived(W / Math.max(hours.length, 1));
  const summary = $derived(
    t('meter.summary', { min, max, hour: cleanest ? hourLabel(cleanest.hour, lang) : '–' })
  );
</script>

<figure>
  <svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="meter-summary">
    {#each hours as h, i (h.hour)}
      {@const height = Math.max(3, (h.pm25 / max) * (BASE - 12))}
      <rect
        x={i * slot + 1}
        y={BASE - height}
        width={slot - 2}
        {height}
        class="band-{bandFor(h.pm25)}"
        stroke={cleanest?.hour === h.hour ? '#18211f' : '#8a948f'}
        stroke-width={cleanest?.hour === h.hour ? 2 : 0.5}
      />
      {#if h.hour % 6 === 0}
        <text x={i * slot + 2} y={BASE + 16} class="tick">{hourLabel(h.hour, lang)}</text>
      {/if}
    {/each}
    {#if cleanest}
      {@const i = hours.findIndex((h) => h.hour === cleanest.hour)}
      <text x={Math.min(i * slot, W - 70)} y={H - 2} class="mark">▲ {t('meter.cleanest')}</text>
    {/if}
  </svg>
  <figcaption id="meter-summary">{summary}</figcaption>
</figure>

<style>
  figure {
    margin: 0 0 var(--s-4);
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    background: var(--surface);
    border-bottom: 1px solid var(--line-strong);
  }

  .tick {
    font-size: 11px;
    fill: var(--ink-2);
  }

  .mark {
    font-size: 12px;
    font-weight: 700;
    fill: var(--ink);
  }

  figcaption {
    margin-top: var(--s-2);
    font-size: var(--fs-sm);
    color: var(--ink-2);
  }
</style>
