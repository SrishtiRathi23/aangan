<script lang="ts">
  import EmptyState from '#lib/components/EmptyState.svelte';
  import SwapChallenge from '#lib/components/SwapChallenge.svelte';
  import { CHALLENGE_SWAPS, listSwaps, type SwapId } from '#lib/fixes/swaps.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store } from '#lib/stores/home.svelte.ts';

  const t = $derived(i18n.t);
  const swaps = $derived(store.home ? listSwaps(store.home) : []);
  let picked = $state<SwapId[]>([]);

  function pick(id: SwapId, on: boolean) {
    picked = on ? [...picked, id].slice(0, CHALLENGE_SWAPS) : picked.filter((p) => p !== id);
  }

  function start() {
    store.startChallenge(picked, new Date().toISOString().slice(0, 10));
    picked = [];
  }
</script>

<svelte:head><title>{t('nav.swaps')} · {t('app.name')}</title></svelte:head>

<h1>{t('swaps.title')}</h1>
<p class="muted">{t('swaps.intro')}</p>

{#if store.ready && !store.home}
  <EmptyState
    icon="swap"
    title={t('empty.swaps.title')}
    text={t('empty.swaps.text')}
    href="/setup"
    action={t('today.setupLink')}
  />
{:else if store.challenge}
  <SwapChallenge challenge={store.challenge} {swaps} {t} />
{:else}
  <table>
    <caption>{t('swaps.tableCaption')}</caption>
    <thead>
      <tr>
        <th scope="col">{t('swaps.colSwap')}</th>
        <th scope="col">{t('swaps.colChange')}</th>
        <th scope="col">{t('swaps.colCo2')}</th>
        <th scope="col">{t('swaps.colEffort')}</th>
      </tr>
    </thead>
    <tbody>
      {#each swaps as swap (swap.id)}
        {@const checked = picked.includes(swap.id)}
        <tr class:chosen={checked}>
          <th scope="row">
            <label class="choice">
              <input
                type="checkbox"
                {checked}
                disabled={!checked && picked.length >= CHALLENGE_SWAPS}
                aria-label={t('swaps.pick', { swap: t(`swap.${swap.id}`) })}
                onchange={(e) => pick(swap.id, e.currentTarget.checked)}
              />
              <span>{t(`swap.${swap.id}`)}</span>
            </label>
          </th>
          <td>{t(`swap.${swap.id}.change`)}</td>
          <td class="num co2" class:none={swap.co2KgPerWeek === null}>
            {swap.co2KgPerWeek === null ? t('swaps.co2None') : t('swaps.co2Value', { kg: swap.co2KgPerWeek })}
          </td>
          <td>{t(`effort.${swap.effort}`)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="actions">
    <span aria-live="polite" class="num">{t('swaps.pickCount', { n: picked.length })}</span>
    <button class="button" disabled={picked.length === 0} onclick={start}>{t('swaps.start')}</button>
  </p>
  <p class="small"><a href="/how-we-estimate">{t('common.howLink')}</a></p>
{/if}

<style>
  .co2 {
    font-size: var(--fs-md);
    font-weight: 700;
    color: var(--ok);
    white-space: nowrap;
  }

  .co2.none {
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--ink-2);
    white-space: normal;
  }

  tr.chosen {
    background: var(--accent-soft);
  }

  th[scope='row'] {
    color: var(--ink);
    font-size: var(--fs-body);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-4);
    margin-top: var(--s-4);
  }

  @media (max-width: 640px) {
    table,
    tbody,
    tr,
    th,
    td {
      display: block;
    }

    thead {
      display: none;
    }

    caption {
      display: block;
      width: 100%;
    }

    td {
      border: 0;
      padding-top: 0;
    }

    tr {
      border-bottom: 1px solid var(--line);
      padding: var(--s-2) 0;
    }
  }
</style>
