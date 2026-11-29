<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';

  let { t }: { t: Translate } = $props();
  const items = ['severe.1', 'severe.2', 'severe.3', 'severe.4', 'severe.5'] as const;
</script>

<section class="severe" aria-labelledby="severe-title">
  <h2 id="severe-title">{t('severe.title')}</h2>
  <ol>
    {#each items as key (key)}<li>{t(key)}</li>{/each}
  </ol>
</section>

<style>
  .severe {
    margin: var(--s-5) 0;
    padding: var(--s-4) var(--s-5);
    border: 3px solid var(--ink);
    background: var(--warn-bg);
  }

  h2 {
    margin-top: 0;
    font-size: var(--fs-md);
  }

  ol {
    margin: 0;
    padding-left: var(--s-5);
  }

  li + li {
    margin-top: var(--s-2);
  }
</style>
