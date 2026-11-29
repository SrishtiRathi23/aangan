<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';

  /** First visit goes straight to setup; returning visits open Today. */
  onMount(() => {
    if (!store.ready) store.load();
    goto(store.home ? todayHref(store.home) : '/setup', { replaceState: true });
  });
</script>

<svelte:head><title>{i18n.t('app.name')}: {i18n.t('app.tagline')}</title></svelte:head>

<h1>{i18n.t('app.name')}</h1>
<p>{i18n.t('app.tagline')}.</p>
<ul class="rows">
  <li><a href="/setup">{i18n.t('setup.title')}</a></li>
  <li><a href="/today?lat=28.67&lon=77.45&place=Ghaziabad">{i18n.t('nav.today')}: Ghaziabad</a></li>
  <li><a href="/mohalla">{i18n.t('mohalla.title')}</a></li>
</ul>
