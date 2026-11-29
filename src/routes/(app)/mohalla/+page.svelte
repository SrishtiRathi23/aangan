<script lang="ts">
  import { enhance } from '$app/forms';
  import CopyButton from '#lib/components/CopyButton.svelte';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { MOHALLA_ISSUES, TONES } from '#lib/schemas/api.ts';
  import { LANGS } from '#lib/schemas/home.ts';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
  const t = $derived(i18n.t);
  let busy = $state(false);
  const draft = $derived(form && 'draft' in form ? form.draft : null);
  const chosen = $derived(form && 'input' in form ? form.input : null);
</script>

<svelte:head><title>{t('nav.mohalla')} · {t('app.name')}</title></svelte:head>

<h1>{t('mohalla.title')}</h1>
<p class="muted no-print">{t('mohalla.intro')}</p>

<form
  method="POST"
  action="?/draft"
  class="no-print"
  use:enhance={() => {
    busy = true;
    return async ({ update }) => {
      await update({ reset: false });
      busy = false;
    };
  }}
>
  <fieldset>
    <legend>{t('mohalla.issue')}</legend>
    {#each MOHALLA_ISSUES as issue (issue)}
      <label class="choice">
        <input
          type="radio"
          name="issue"
          value={issue}
          checked={(chosen?.issue ?? 'leaf_burning') === issue}
        />
        {t(`issue.${issue}`)}
      </label>
    {/each}
  </fieldset>
  <div class="pair">
    <fieldset>
      <legend>{t('mohalla.tone')}</legend>
      {#each TONES as tone (tone)}
        <label class="choice">
          <input type="radio" name="tone" value={tone} checked={(chosen?.tone ?? 'polite') === tone} />{t(
            `tone.${tone}`
          )}
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>{t('mohalla.lang')}</legend>
      {#each LANGS as lang (lang)}
        <label class="choice">
          <input
            type="radio"
            name="lang"
            value={lang}
            checked={(chosen?.lang ?? data.defaultLang) === lang}
          />{t(`langName.${lang}`)}
        </label>
      {/each}
    </fieldset>
  </div>
  <button class="button" disabled={busy} aria-busy={busy}>
    {busy ? t('mohalla.drafting') : t('mohalla.draft')}
  </button>
</form>

<div aria-live="polite">
  {#if form && 'invalid' in form}
    <p class="note" role="alert">{t('common.error')}</p>
  {/if}
  {#if draft}
    <section class="no-print" aria-labelledby="wa-title">
      <h2 id="wa-title">{t('mohalla.whatsapp')}</h2>
      <label for="wa-text" class="visually-hidden">{t('mohalla.whatsapp')}</label>
      <textarea id="wa-text" readonly rows="8" lang={chosen?.lang}>{draft.whatsapp}</textarea>
      <p class="small muted">{t('mohalla.copyHint')}</p>
      <CopyButton text={draft.whatsapp} {t} />
    </section>

    <section class="notice" aria-labelledby="notice-title" lang={chosen?.lang}>
      <h2 class="no-print">{t('mohalla.notice')}</h2>
      <div class="board">
        <h3 id="notice-title">{draft.noticeTitle}</h3>
        <p>{draft.noticeBody}</p>
        <h4>{t('mohalla.checklist')}</h4>
        <ol>
          {#each draft.checklist as item, i (i)}<li>{item}</li>{/each}
        </ol>
      </div>
      <button class="button secondary no-print" type="button" onclick={() => window.print()}>
        {t('mohalla.printNotice')}
      </button>
    </section>
    <p class="small muted no-print">
      {draft.source === 'gemini' ? t('common.aiDraftNote') : t('common.fallbackNote')}
    </p>
  {/if}
</div>

<style>
  .pair {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--s-6);
  }

  textarea {
    resize: vertical;
  }

  .board {
    margin: var(--s-3) 0 var(--s-4);
    padding: var(--s-5);
    border: 2px solid var(--ink);
    background: var(--surface);
  }

  .board h3 {
    font-size: var(--fs-lg);
  }

  .board h4 {
    margin: var(--s-4) 0 var(--s-2);
  }
</style>
