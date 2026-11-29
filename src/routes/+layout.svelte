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
<div class="shell">
  <header class="site">
    <a class="wordmark" href="/">{i18n.t('app.name')}</a>
    <span class="tagline muted">{i18n.t('app.tagline')}</span>
    <LangSwitch />
  </header>
  <SiteNav />
  <main id="main" tabindex="-1">
    {@render children()}
  </main>
  <footer class="site small muted">
    <p>{i18n.t('footer.note')}</p>
    <p>{i18n.t('footer.privacy')} <a href="/how-we-estimate">{i18n.t('nav.how')}</a></p>
  </footer>
</div>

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

  .shell {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'header' 'main' 'footer';
    min-height: 100vh;
    padding-bottom: 72px;
  }

  header.site {
    grid-area: header;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-2) var(--s-4);
    padding: var(--s-3) var(--s-4);
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }

  .wordmark {
    color: var(--ink);
    font-size: var(--fs-md);
    font-weight: 700;
    text-decoration: none;
    min-height: var(--target);
    display: inline-flex;
    align-items: center;
  }

  .tagline {
    flex: 1;
    font-size: var(--fs-sm);
  }

  main {
    grid-area: main;
    min-width: 0;
    width: 100%;
    max-width: var(--content);
    padding: var(--s-5) var(--s-4) var(--s-6);
  }

  main:focus {
    outline: none;
  }

  footer.site {
    grid-area: footer;
    padding: var(--s-4);
    border-top: 1px solid var(--line);
  }

  @media (min-width: 960px) {
    .shell {
      grid-template-columns: var(--rail) minmax(0, 1fr);
      grid-template-areas: 'header header' 'nav main' 'nav footer';
      padding-bottom: 0;
    }

    main {
      padding: var(--s-6) var(--s-6) var(--s-7);
    }

    footer.site {
      padding: var(--s-4) var(--s-6);
    }
  }
</style>
