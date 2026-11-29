<script lang="ts">
  import { page } from '$app/state';
  import type { MessageKey } from '#lib/i18n/index.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';

  type Item = { path: string; label: MessageKey; sub?: MessageKey };

  const items: Item[] = [
    { path: '/today', label: 'nav.today' },
    { path: '/home', label: 'nav.home', sub: 'nav.homeSub' },
    { path: '/swaps', label: 'nav.swaps', sub: 'nav.swapsSub' },
    { path: '/mohalla', label: 'nav.mohalla', sub: 'nav.mohallaSub' },
    { path: '/poocho', label: 'nav.poocho', sub: 'nav.poochoSub' }
  ];

  const hrefFor = (path: string) => (path === '/today' ? todayHref(store.home) : path);
  const isCurrent = (path: string) => page.url.pathname === path;
</script>

<nav aria-label={i18n.t('nav.label')} class="no-print">
  <ul>
    {#each items as item (item.path)}
      <li>
        <a href={hrefFor(item.path)} aria-current={isCurrent(item.path) ? 'page' : undefined}>
          <span class="label">{i18n.t(item.label)}</span>
          {#if item.sub}<span class="sub">{i18n.t(item.sub)}</span>{/if}
        </a>
      </li>
    {/each}
  </ul>
  <ul class="secondary">
    <li>
      <a href="/setup" aria-current={isCurrent('/setup') ? 'page' : undefined}>{i18n.t('nav.setup')}</a>
    </li>
    <li>
      <a href="/how-we-estimate" aria-current={isCurrent('/how-we-estimate') ? 'page' : undefined}>
        {i18n.t('nav.how')}
      </a>
    </li>
  </ul>
</nav>

<style>
  nav {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 5;
    background: var(--surface);
    border-top: 1px solid var(--line);
  }

  ul {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    flex: 1;
    min-width: 0;
  }

  a {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 56px;
    padding: var(--s-2) 2px;
    overflow-wrap: anywhere;
    color: var(--ink);
    text-align: center;
    text-decoration: none;
    font-size: var(--fs-sm);
    font-weight: 600;
  }

  a[aria-current='page'] {
    color: var(--accent);
    box-shadow: inset 0 3px 0 var(--accent);
    background: var(--accent-soft);
  }

  .sub,
  .secondary {
    display: none;
  }

  @media (min-width: 960px) {
    nav {
      position: static;
      grid-area: nav;
      border-top: 0;
      border-right: 1px solid var(--line);
      padding: var(--s-5) 0;
    }

    ul {
      flex-direction: column;
    }

    .secondary {
      display: flex;
      margin-top: var(--s-5);
      border-top: 1px solid var(--line);
      padding-top: var(--s-3);
    }

    a {
      align-items: flex-start;
      text-align: left;
      padding: var(--s-3) var(--s-4);
      font-size: var(--fs-body);
    }

    a[aria-current='page'] {
      box-shadow: inset 4px 0 0 var(--accent);
    }

    .sub {
      display: block;
      font-size: var(--fs-sm);
      font-weight: 400;
      color: var(--ink-2);
    }
  }
</style>
