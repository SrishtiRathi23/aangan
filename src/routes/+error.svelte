<script lang="ts">
  import { page } from '$app/state';
  import { i18n } from '#lib/i18n/current.svelte.ts';

  const t = $derived(i18n.t);
</script>

<svelte:head><title>{t('error.title')} · {t('app.name')}</title></svelte:head>

<h1>{page.status === 404 ? t('error.notFound') : t('error.title')}</h1>
<p><a class="button" href="/today">{t('error.back')}</a></p>
