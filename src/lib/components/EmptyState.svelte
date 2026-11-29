<script lang="ts">
  import type { IconName } from '#lib/ui/icons.ts';
  import Icon from './Icon.svelte';

  let {
    icon,
    title,
    text,
    href,
    action
  }: { icon: IconName; title: string; text: string; href?: string; action?: string } = $props();
</script>

<section class="empty" aria-labelledby="empty-title">
  <span class="mark"><Icon name={icon} size={32} /></span>
  <div>
    <h2 id="empty-title">{title}</h2>
    <p>{text}</p>
    {#if href && action}<a class="button" {href}>{action}</a>{/if}
  </div>
</section>

<style>
  .empty {
    display: flex;
    gap: var(--s-4);
    align-items: flex-start;
    margin: var(--s-5) 0;
    padding: var(--s-5);
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }

  .mark {
    display: inline-flex;
    padding: var(--s-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    color: var(--accent);
    background: var(--accent-soft);
  }

  h2 {
    margin: 0 0 var(--s-2);
    font-size: var(--fs-md);
  }
</style>
