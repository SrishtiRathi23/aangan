<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import type { RankedFix } from '#lib/fixes/rank.ts';
  import type { RoomDelta } from '#lib/model/impact.ts';
  import Impact from './Impact.svelte';

  let {
    name,
    result,
    fixes,
    ticked,
    hour,
    explanation,
    ontoggle,
    onclose,
    t
  }: {
    name: string;
    result: RoomDelta;
    fixes: RankedFix[];
    ticked: readonly string[];
    hour: string;
    explanation: string | null;
    ontoggle: (id: string, on: boolean) => void;
    onclose: () => void;
    t: Translate;
  } = $props();

  let heading: HTMLHeadingElement | undefined = $state();
  $effect(() => {
    heading?.focus();
  });
</script>

<section id="room-sheet" class="sheet" aria-labelledby="sheet-title">
  <h2 id="sheet-title" tabindex="-1" bind:this={heading}>{name}</h2>
  <p class="now num">{t('sheet.now', { pm: result.before })}</p>
  {#if result.after < result.before}
    <p class="after num">↓ {t('sheet.after', { pm: result.after })}</p>
  {/if}

  <h3>{t('sheet.fixes')}</h3>
  {#if fixes.length === 0}
    <p class="muted">{t('sheet.noFixes')}</p>
  {:else}
    <ul class="rows">
      {#each fixes as fix (fix.id)}
        <li>
          <label class="choice">
            <input
              type="checkbox"
              checked={ticked.includes(fix.id)}
              onchange={(e) => ontoggle(fix.id, e.currentTarget.checked)}
            />
            <span>{t(`fix.${fix.kind}`, { hour })}</span>
          </label>
          <span class="effect">
            <Impact before={fix.before} after={fix.after} {t} />
            <span class="cost">{t(`cost.${fix.cost}`)}</span>
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  {#if explanation}<p class="explain">{explanation}</p>{/if}
  <p class="small"><a href="/how-we-estimate">{t('common.howLink')}</a></p>
  <button type="button" class="button secondary" onclick={onclose}>{t('common.close')}</button>
</section>

<style>
  .sheet {
    padding: var(--s-4) var(--s-5);
    border: 1px solid var(--line);

    background: var(--surface);
  }

  h2 {
    margin-top: 0;
  }

  h2:focus {
    outline: none;
  }

  .now {
    font-size: var(--fs-md);
    font-weight: 700;
    margin-bottom: var(--s-1);
  }

  .after {
    color: var(--ink);
    font-weight: 700;
  }

  .cost {
    margin-left: var(--s-3);
    padding: 0 var(--s-2);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius);
    font-size: var(--fs-sm);
    color: var(--ink-2);
    white-space: nowrap;
  }

  .effect {
    display: block;
    padding-left: calc(22px + var(--s-3));
    color: var(--ink-2);
    font-size: var(--fs-sm);
  }

  .explain {
    padding: var(--s-3);
    border-left: 2px solid var(--line-strong);
    padding-left: var(--s-4);
  }
</style>
