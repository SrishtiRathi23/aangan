<script lang="ts">
  import EmptyState from '#lib/components/EmptyState.svelte';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { askPoocho } from '#lib/poocho/client.ts';
  import { store } from '#lib/stores/home.svelte.ts';

  type Entry = { question: string; answer: string; at: string };

  const t = $derived(i18n.t);
  const suggestions = ['poocho.q1', 'poocho.q2', 'poocho.q3', 'poocho.q4'] as const;

  let question = $state('');
  let streaming = $state('');
  let finished = $state('');
  let busy = $state(false);
  let error = $state('');
  let history = $state<Entry[]>([]);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3) {
      error = t('poocho.tooShort');
      return;
    }
    busy = true;
    error = '';
    streaming = '';
    finished = '';
    const result = await askPoocho(
      { question: q, home: store.home, fixIds: store.fixIds, lang: i18n.lang },
      (chunk) => (streaming += chunk)
    );
    busy = false;
    if (!result.ok) {
      error = result.retryAfterS ? t('common.rateLimited', { s: result.retryAfterS }) : t('common.error');
      return;
    }
    // Announce once, when the whole answer is in (not per token).
    finished = streaming;
    history = [
      {
        question: q,
        answer: streaming,
        at: new Date().toLocaleTimeString(i18n.lang === 'hi' ? 'hi-IN' : 'en-IN', {
          hour: 'numeric',
          minute: '2-digit'
        })
      },
      ...history
    ];
    question = '';
  }
</script>

<svelte:head><title>{t('nav.poocho')} · {t('app.name')}</title></svelte:head>

<h1>{t('poocho.title')}</h1>
{#if store.ready && !store.home}<p class="note">
    {t('poocho.noHome')} <a href="/setup">{t('today.setupLink')}</a>
  </p>{/if}

<form
  onsubmit={(e) => {
    e.preventDefault();
    ask(question);
  }}
>
  <label for="question">{t('poocho.label')}</label>
  <span class="hint" id="question-hint">{t('poocho.hint')}</span>
  <textarea
    id="question"
    rows="3"
    maxlength="400"
    bind:value={question}
    aria-describedby={error ? 'question-hint question-count question-error' : 'question-hint question-count'}
    aria-invalid={error ? true : undefined}></textarea>
  <span class="hint num" id="question-count">{t('poocho.count', { n: question.length })}</span>
  {#if error}<p class="error-text" id="question-error" role="alert">{error}</p>{/if}
  <button class="button" disabled={busy} aria-busy={busy}>
    {busy ? t('poocho.asking') : t('poocho.ask')}
  </button>
</form>

<h2 class="small-heading">{t('poocho.suggested')}</h2>
<ul class="suggest">
  {#each suggestions as key (key)}
    <li>
      <button type="button" class="link-button" disabled={busy} onclick={() => ask(t(key))}>{t(key)}</button>
    </li>
  {/each}
</ul>

{#if !streaming && !busy && history.length === 0}
  <EmptyState icon="ask" title={t('empty.poocho.title')} text={t('empty.poocho.text')} />
{/if}
<section class="answer" aria-busy={busy}>
  {#if streaming}
    <div class="paras" aria-hidden={busy ? 'true' : undefined}>
      {#each streaming.split(/\n+/).filter(Boolean) as para, i (i)}<p>{para}</p>{/each}
    </div>
  {/if}
  <p class="visually-hidden" aria-live="polite">{finished}</p>
</section>

{#if history.length > 1}
  <h2>{t('poocho.history')}</h2>
  <ul class="rows">
    {#each history.slice(1) as entry, i (i)}
      <li>
        <p><strong>{entry.question}</strong> <span class="small muted">{entry.at}</span></p>
        {#each entry.answer.split(/\n+/).filter(Boolean) as para, j (j)}<p>{para}</p>{/each}
      </li>
    {/each}
  </ul>
{/if}

<style>
  form {
    display: grid;
    gap: var(--s-2);
    max-width: 40rem;
  }

  form .button {
    justify-self: start;
  }

  .small-heading {
    font-size: var(--fs-md);
    margin-top: var(--s-5);
  }

  .suggest {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .answer {
    margin-top: var(--s-5);
    border-top: 1px solid var(--line);
    padding-top: var(--s-4);
  }
</style>
