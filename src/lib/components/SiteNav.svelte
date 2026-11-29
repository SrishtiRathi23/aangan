<script lang="ts">
  import { page } from '$app/state';
  import type { MessageKey } from '#lib/i18n/index.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';
  import type { IconName } from '#lib/ui/icons.ts';
  import Icon from './Icon.svelte';

  type Item = { path: string; icon: IconName; label: MessageKey; sub?: MessageKey };

  const items: Item[] = [
    { path: '/today', icon: 'today', label: 'nav.today' },
    { path: '/home', icon: 'home', label: 'nav.home', sub: 'nav.homeSub' },
    { path: '/swaps', icon: 'swap', label: 'nav.swaps', sub: 'nav.swapsSub' },
    { path: '/mohalla', icon: 'people', label: 'nav.mohalla', sub: 'nav.mohallaSub' },
    { path: '/poocho', icon: 'ask', label: 'nav.poocho', sub: 'nav.poochoSub' }
  ];
  const secondary: Item[] = [
    { path: '/setup', icon: 'edit', label: 'nav.setup' },
    { path: '/how-we-estimate', icon: 'info', label: 'nav.how' }
  ];

  const hrefFor = (path: string) => (path === '/today' ? todayHref(store.home) : path);
  const isCurrent = (path: string) => page.url.pathname === path;
</script>

{#snippet link(item: Item)}
  <a href={hrefFor(item.path)} aria-current={isCurrent(item.path) ? 'page' : undefined}>
    <Icon name={item.icon} size={22} />
    <span class="label">{i18n.t(item.label)}</span>
    {#if item.sub}<span class="sub">{i18n.t(item.sub)}</span>{/if}
  </a>
{/snippet}

<nav aria-label={i18n.t('nav.label')} class="no-print">
  <ul>
    {#each items as item (item.path)}<li>{@render link(item)}</li>{/each}
  </ul>
  <ul class="secondary">
    {#each secondary as item (item.path)}<li>{@render link(item)}</li>{/each}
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
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 60px;
    padding: var(--s-2) 2px;
    overflow-wrap: anywhere;
    color: var(--ink-2);
    text-align: center;
    text-decoration: none;
    font-size: 0.8125rem;
    font-weight: 600;
  }

  a :global(.icon) {
    color: var(--ink-2);
  }

  a[aria-current='page'],
  a[aria-current='page'] :global(.icon) {
    color: var(--accent);
  }

  a[aria-current='page'] {
    box-shadow: inset 0 3px 0 var(--accent);
    background: var(--accent-soft);
  }

  .label {
    color: inherit;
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
      display: grid;
      grid-template-columns: 22px 1fr;
      column-gap: var(--s-3);
      align-items: start;
      justify-items: start;
      text-align: left;
      padding: var(--s-3) var(--s-4);
      font-size: var(--fs-body);
      color: var(--ink);
    }

    a :global(.icon) {
      grid-row: span 2;
      margin-top: 1px;
    }

    a[aria-current='page'] {
      box-shadow: inset 4px 0 0 var(--accent);
    }

    .sub {
      display: block;
      grid-column: 2;
      font-size: var(--fs-sm);
      font-weight: 400;
      color: var(--ink-2);
    }
  }
</style>
