<script lang="ts">
  import type { TodayAir } from '#lib/air/today.ts';
  import { hourLabel, type Translate } from '#lib/i18n/index.ts';
  import { rankFixes } from '#lib/fixes/rank.ts';
  import { listSwaps } from '#lib/fixes/swaps.ts';
  import { buildRoomStates } from '#lib/model/home.ts';
  import { roomName } from '#lib/plan/names.ts';
  import Impact from './Impact.svelte';
  import type { HomeProfile, Lang } from '#lib/schemas/home.ts';

  let { home, air, lang, t }: { home: HomeProfile; air: TodayAir; lang: Lang; t: Translate } = $props();

  /** Top two indoor fixes for this home today, plus the first swap that fits the family. */
  const picks = $derived.by(() => {
    const states = buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest });
    const ctx = {
      cleanest: air.cleanest,
      purifierCadr: home.habits.purifierRoomId === null ? null : home.habits.purifierCadr
    };
    const hour = air.cleanest ? hourLabel(air.cleanest.hour, lang) : '';
    const fixes = rankFixes(states, ctx, home.people)
      .slice(0, 2)
      .map((f) => ({
        key: f.id,
        href: '/home',
        title: t(`fix.${f.kind}`, { hour }),
        detail: roomName({ id: f.roomId, type: f.roomType }, home.rooms, t),
        impact: { before: f.before, after: f.after }
      }));
    const swap = listSwaps(home)[0];
    const swapPick = swap
      ? [
          {
            key: swap.id,
            href: '/swaps',
            title: t(`swap.${swap.id}`),
            impact: null,
            detail:
              swap.co2KgPerWeek === null
                ? t('swaps.co2None')
                : `${t('swaps.co2Value', { kg: swap.co2KgPerWeek })} CO2`
          }
        ]
      : [];
    return [...fixes, ...swapPick];
  });
</script>

<ol class="rows top">
  {#each picks as pick (pick.key)}
    <li>
      <a href={pick.href}>{pick.title}</a>
      <span class="detail">
        {#if pick.impact}<span class="muted">{pick.detail}</span>
          <Impact before={pick.impact.before} after={pick.impact.after} {t} />
        {:else}<strong class="num">{pick.detail}</strong>{/if}
      </span>
    </li>
  {/each}
</ol>

<style>
  .top {
    padding-left: 0;
    counter-reset: pick;
  }

  .top li {
    display: grid;
    gap: var(--s-1);
    counter-increment: pick;
  }

  .top li::before {
    content: counter(pick);
    font-weight: 700;
    color: var(--accent);
  }

  a {
    font-weight: 600;
  }
</style>
