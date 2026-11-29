<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Glance from '#lib/components/Glance.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Meter from '#lib/components/Meter.svelte';
  import SevereNotice from '#lib/components/SevereNotice.svelte';
  import TopThree from '#lib/components/TopThree.svelte';
  import { hourLabel, shortDate } from '#lib/i18n/index.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  /** With JavaScript, a saved home fills in the place when the URL has none. */
  onMount(() => {
    if (!store.ready) store.load();
    if (!data.place && store.home) goto(todayHref(store.home), { replaceState: true });
  });
  const t = $derived(i18n.t);
  const lang = $derived(i18n.lang);
  const air = $derived(data.air);
  const fetched = $derived(air ? new Date(air.fetchedAt) : null);
  const windows = $derived.by(() => {
    const c = air?.cleanest;
    if (!c?.worthAiring) return t('windows.shut');
    return t('windows.air', { from: hourLabel(c.hour, lang), to: hourLabel((c.hour + 1) % 24, lang) });
  });
</script>

<svelte:head><title>{t('today.title')} · {t('app.name')}</title></svelte:head>

{#if !data.place}
  <h1>{t('today.title')}</h1>
  <EmptyState
    icon="today"
    title={t('empty.today.title')}
    text={t('today.noPlace')}
    href="/setup"
    action={t('today.setupLink')}
  />
{:else if !air}
  <h1>{t('today.title')}: {data.place}</h1>
  <p class="note" role="alert">{t('today.error')}</p>
  <p>
    <a class="button secondary" href={page.url.pathname + page.url.search} data-sveltekit-reload>
      {t('common.retry')}
    </a>
  </p>
{:else}
  <h1 class="headline">
    {t('today.headline', {
      place: data.place,
      date: shortDate(fetched ?? new Date(), lang),
      band: t(`band.${air.band}`)
    })}
  </h1>
  <Glance {air} {lang} {t} />
  <p class="figures">{t('today.cig', { n: air.cigarettes })}</p>
  <details class="small">
    <summary>{t('today.cigWhy')}</summary>
    <p>{t('today.cigNote')}</p>
  </details>
  {#if air.pm10 !== null && air.no2 !== null}
    <p class="small muted num">{t('today.extra', { pm10: air.pm10, no2: air.no2 })}</p>
  {/if}

  {#if air.severe}<SevereNotice {t} />{/if}

  <h2 class="with-icon"><Icon name="wind" />{t('today.why')}</h2>
  <p>
    {t(`stuck.${air.stuck}`, {
      wind: air.weather.windKmh,
      temp: air.weather.tempC,
      hum: air.weather.humidityPct
    })}
  </p>

  <h2 class="with-icon"><Icon name="window" />{t('today.windows')}</h2>
  <p class="decisive">{windows}</p>
  <Meter hours={air.hourly} cleanest={air.cleanest} {lang} {t} />

  <h2 class="with-icon"><Icon name="leaf" />{t('today.top')}</h2>
  {#if store.home}
    <TopThree home={store.home} {air} {lang} {t} />
  {:else}
    <p class="muted">{t('today.topNeedsHome')} <a href="/setup">{t('today.setupLink')}</a></p>
  {/if}

  <p class="small muted source">
    {t('today.source', {
      time:
        fetched?.toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
          hour: 'numeric',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata'
        }) ?? ''
    })}
    <a href="/how-we-estimate">{t('common.howLink')}</a>
  </p>
{/if}

<style>
  .headline {
    font-size: var(--fs-xl);
  }

  .figures {
    color: var(--ink-2);
  }

  .decisive {
    font-size: var(--fs-md);
    font-weight: 700;
  }

  details {
    margin-bottom: var(--s-4);
  }

  summary {
    cursor: pointer;
    min-height: var(--target);
    display: flex;
    align-items: center;
    color: var(--ink-2);
  }

  .source {
    margin-top: var(--s-6);
  }
</style>
