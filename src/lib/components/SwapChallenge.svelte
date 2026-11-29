<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { CHALLENGE_DAYS, challengeCo2, challengeStreak, type Swap } from '#lib/fixes/swaps.ts';
  import { store, type Challenge } from '#lib/stores/home.svelte.ts';

  let { challenge, swaps, t }: { challenge: Challenge; swaps: Swap[]; t: Translate } = $props();

  const rows = $derived(
    challenge.swapIds.map(
      (id) =>
        swaps.find((s) => s.id === id) ?? {
          id,
          effort: 'easy' as const,
          co2KgPerWeek: null,
          indoorGain: true
        }
    )
  );
  const days = Array.from({ length: CHALLENGE_DAYS }, (_, i) => i);
  const co2 = $derived(challengeCo2(rows, challenge.ticks));
  const streak = $derived(challengeStreak(challenge.ticks));
</script>

<h2>{t('swaps.challenge')}</h2>
<div class="scroll">
  <table class="grid">
    <thead>
      <tr>
        <th scope="col">{t('swaps.colSwap')}</th>
        {#each days as d (d)}<th scope="col" class="num">{t('swaps.day', { n: d + 1 })}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as swap, row (swap.id)}
        <tr>
          <th scope="row">{t(`swap.${swap.id}`)}</th>
          {#each days as d (d)}
            <td>
              <input
                type="checkbox"
                checked={challenge.ticks[row]?.[d] ?? false}
                aria-label={t('swaps.tick', { swap: t(`swap.${swap.id}`), day: d + 1 })}
                onchange={(e) => store.tick(row, d, e.currentTarget.checked)}
              />
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<p class="num" aria-live="polite">
  <strong>{t('swaps.co2So', { kg: co2 })}</strong> · {t('swaps.streak', { n: streak })}
</p>
<button class="button secondary" onclick={() => store.endChallenge()}>{t('swaps.end')}</button>

<style>
  .scroll {
    overflow-x: auto;
  }

  .grid td {
    text-align: center;
  }

  .grid td input {
    width: 28px;
    height: 28px;
  }

  .grid th[scope='row'] {
    min-width: 12rem;
    color: var(--ink);
    font-size: var(--fs-sm);
  }
</style>
