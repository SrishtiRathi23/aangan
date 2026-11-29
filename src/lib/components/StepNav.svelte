<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';

  let { step, t }: { step: number; t: Translate } = $props();
  const steps = ['setup.step1', 'setup.step2', 'setup.step3'] as const;
</script>

<ol class="steps" aria-label={t('setup.stepOf', { n: step })}>
  {#each steps as key, i (key)}
    <li aria-current={i + 1 === step ? 'step' : undefined}>
      <span class="n">{i + 1}</span>
      {t(key)}
    </li>
  {/each}
</ol>

<style>
  .steps {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2) var(--s-4);
    margin: 0 0 var(--s-5);
    padding: 0;
    list-style: none;
    color: var(--ink-2);
  }

  .n {
    font-variant-numeric: tabular-nums;
    margin-right: var(--s-1);
  }

  li[aria-current='step'] {
    color: var(--ink);
    font-weight: 700;
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 6px;
    text-decoration-color: var(--accent);
  }
</style>
