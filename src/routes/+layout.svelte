<script lang="ts">
  import '@fontsource/public-sans/latin-400.css';
  import '@fontsource/public-sans/latin-600.css';
  import '@fontsource/public-sans/latin-700.css';
  import '@fontsource/noto-sans-devanagari/devanagari-400.css';
  import '@fontsource/noto-sans-devanagari/devanagari-700.css';
  import '#lib/styles/tokens.css';
  import '#lib/styles/base.css';
  import '#lib/styles/print.css';
  import { onMount, type Snippet } from 'svelte';
  import LangSwitch from '#lib/components/LangSwitch.svelte';
  import SiteNav from '#lib/components/SiteNav.svelte';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store } from '#lib/stores/home.svelte.ts';

  let { children }: { children: Snippet } = $props();

  onMount(() => store.load());

  $effect(() => {
    document.documentElement.lang = i18n.lang;
  });
</script>

<a class="skip-link" href="#main">{i18n.t('app.skip')}</a>
<header class="site">
  <div class="container bar">
    <a class="wordmark" href="/">{i18n.t('app.name')}</a>
    <span class="tagline">{i18n.t('app.tagline')}</span>
    <LangSwitch />
  </div>
</header>
<SiteNav />
<main id="main" tabindex="-1" class="container">
  {@render children()}
</main>
<footer class="site">
  <div class="container">
    <p>{i18n.t('footer.note')}</p>
    <p>{i18n.t('footer.privacy')} <a href="/how-we-estimate">{i18n.t('nav.how')}</a></p>
  </div>
</footer>

<style>
  .skip-link {
    position: absolute;
    left: var(--s-2);
    top: -100px;
    z-index: 10;
    padding: var(--s-3) var(--s-4);
    background: var(--ink);
    color: var(--surface);
  }

  .skip-link:focus {
    top: var(--s-2);
  }

  header.site {
    background: var(--surface);
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-2) var(--s-4);
    min-height: 64px;
  }

  .wordmark {
    display: inline-flex;
    align-items: center;
    min-height: var(--target);
    color: var(--ink);
    font-size: 1.375rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    text-decoration: none;
  }

  .tagline {
    flex: 1;
    color: var(--ink-2);
    font-size: var(--fs-sm);
  }

  main {
    padding-top: var(--s-7);
    padding-bottom: var(--s-7);
  }

  main:focus {
    outline: none;
  }

  footer.site {
    border-top: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink-2);
    font-size: var(--fs-sm);
  }

  footer .container {
    padding-top: var(--s-5);
    padding-bottom: var(--s-5);
  }

  @media (max-width: 640px) {
    .tagline {
      display: none;
    }

    main {
      padding-top: var(--s-6);
    }
  }
</style>
