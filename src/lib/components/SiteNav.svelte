<script lang="ts">
  import { page } from '$app/state';
  import type { MessageKey } from '#lib/i18n/index.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';

  type Item = { path: string; label: MessageKey };

  const tabs: Item[] = [
    { path: '/today', label: 'nav.today' },
    { path: '/home', label: 'nav.home' },
    { path: '/swaps', label: 'nav.swaps' },
    { path: '/mohalla', label: 'nav.mohalla' },
    { path: '/poocho', label: 'nav.poocho' }
  ];
  const quiet: Item[] = [
    { path: '/setup', label: 'nav.setup' },
    { path: '/how-we-estimate', label: 'nav.how' }
  ];

  const hrefFor = (path: string) => (path === '/today' ? todayHref(store.home) : path);
  const isCurrent = (path: string) => page.url.pathname === path;
</script>

<nav aria-label={i18n.t('nav.label')} class="no-print">
  <div class="container row">
    <ul class="tabs">
      {#each tabs as item (item.path)}
        <li>
          <a href={hrefFor(item.path)} aria-current={isCurrent(item.path) ? 'page' : undefined}>
            {i18n.t(item.label)}
          </a>
        </li>
      {/each}
    </ul>
    <ul class="quiet">
      {#each quiet as item (item.path)}
        <li>
          <a href={item.path} aria-current={isCurrent(item.path) ? 'page' : undefined}>
            {i18n.t(item.label)}
          </a>
        </li>
      {/each}
    </ul>
  </div>
</nav>

<style>
  nav {
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }

  .row {
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    gap: var(--s-5);
    overflow-x: auto;
    scrollbar-width: none;
  }

  ul {
    display: flex;
    flex: none;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tabs {
    gap: var(--s-1);
  }

  a {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    padding: 0 var(--s-3);
    border-bottom: 2px solid transparent;
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
  }

  .tabs li:first-child a {
    padding-left: 0;
  }

  a:hover {
    border-bottom-color: var(--line-strong);
  }

  a[aria-current='page'] {
    border-bottom-color: var(--accent);
    color: var(--ink);
  }

  .quiet a {
    color: var(--ink-2);
    font-weight: 400;
    font-size: var(--fs-sm);
  }

  .quiet a[aria-current='page'] {
    color: var(--ink);
  }

  @media (max-width: 640px) {
    a {
      min-height: 44px;
      padding: 0 var(--s-2);
      font-size: var(--fs-sm);
    }
  }
</style>
