<script lang="ts">
  import { page } from '$app/state';
  import { i18n } from '#lib/i18n/current.svelte.ts';

  /** A plain link (works without JavaScript): `?lang=` sets the language cookie on the server. */
  const other = $derived(i18n.lang === 'en' ? 'hi' : 'en');
  const href = $derived.by(() => {
    const kept = [...page.url.searchParams.entries()].filter(([key]) => key !== 'lang');
    const pairs: Array<[string, string]> = [...kept, ['lang', other]];
    const query = pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
    return `${page.url.pathname}?${query.join('&')}`;
  });
</script>

<a class="switch" {href} hreflang={other} lang={other} aria-label={i18n.t('lang.switchLabel')}>
  {i18n.t('lang.switch')}
</a>

<style>
  .switch {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    min-height: var(--target);
    padding: 0 var(--s-3);
    border: 1px solid var(--line-strong);
    color: var(--ink);
    font-size: var(--fs-sm);
    border-radius: var(--radius);
    font-weight: 600;
    text-decoration: none;
  }
</style>
