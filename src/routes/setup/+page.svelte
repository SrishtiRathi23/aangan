<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount, tick } from 'svelte';
  import HabitFields from '#lib/components/HabitFields.svelte';
  import PlaceSearch from '#lib/components/PlaceSearch.svelte';
  import RoomRows from '#lib/components/RoomRows.svelte';
  import SetupPreview from '#lib/components/SetupPreview.svelte';
  import StepNav from '#lib/components/StepNav.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { defaultDraft, finishDraft, type Draft } from '#lib/setup/draft.ts';
  import { store, todayHref } from '#lib/stores/home.svelte.ts';

  let step = $state(1);
  let draft = $state<Draft>(defaultDraft());
  let error = $state('');
  let heading: HTMLHeadingElement | undefined = $state();
  const t = $derived(i18n.t);

  onMount(() => {
    if (!store.ready) store.load();
    if (store.home) draft = structuredClone($state.snapshot(store.home));
  });

  async function show(next: number) {
    step = next;
    error = '';
    await tick();
    heading?.focus();
  }

  async function next() {
    if (step === 1 && !draft.place) {
      error = t('place.required');
      return;
    }
    if (step < 3) return show(step + 1);
    const home = finishDraft($state.snapshot(draft) as Draft);
    if (!home) {
      error = t('common.error');
      return;
    }
    store.saveHome(home);
    await goto(todayHref(home));
  }
</script>

<svelte:head><title>{t('setup.title')} · {t('app.name')}</title></svelte:head>

<h1>{t('setup.title')}</h1>
<noscript><p class="note">{t('setup.needsJs')}</p></noscript>
<p class="muted">{t('setup.intro')}</p>
<div class="setup-grid">
  <div class="setup-main">
    <StepNav {step} {t} />

    <form
      novalidate
      onsubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <h2 class="step-title" tabindex="-1" bind:this={heading}>
        {t('setup.stepOf', { n: step })}: {t(`setup.step${step as 1 | 2 | 3}`)}
      </h2>
      {#if error}
        <div class="note error-box" role="alert">
          <p>{t('setup.errors')}</p>
          <p><a href="#place-input">{error}</a></p>
        </div>
      {/if}

      {#if step === 1}
        <PlaceSearch bind:value={draft.place} {error} {t} />
      {:else if step === 2}
        <Stepper id="adults" label={t('who.adults')} bind:value={draft.people.adults} min={1} max={10} {t} />
        <Stepper
          id="children"
          label={t('who.children')}
          bind:value={draft.people.children}
          min={0}
          max={10}
          {t}
        />
        <Stepper id="elders" label={t('who.elders')} bind:value={draft.people.elders} min={0} max={10} {t} />
        <label class="choice">
          <input type="checkbox" bind:checked={draft.people.pets} />{t('who.pets')}
        </label>
        <label class="choice sensitive">
          <input
            type="checkbox"
            bind:checked={draft.people.sensitiveMember}
            aria-describedby="sensitive-hint"
          />
          {t('who.sensitive')}
        </label>
        <span class="hint" id="sensitive-hint">{t('who.sensitiveHint')}</span>
      {:else}
        <RoomRows bind:draft {t} />
        <HabitFields bind:draft {t} />
      {/if}

      <div class="actions">
        {#if step > 1}
          <button type="button" class="button secondary" onclick={() => show(step - 1)}>
            {t('setup.back')}
          </button>
        {/if}
        <button type="submit" class="button">{step < 3 ? t('setup.next') : t('setup.finish')}</button>
      </div>
    </form>
  </div>
  <SetupPreview {t} />
</div>

<style>
  .setup-grid {
    display: grid;
    gap: var(--s-6);
  }

  .setup-main {
    min-width: 0;
  }

  @media (min-width: 1100px) {
    .setup-grid {
      grid-template-columns: minmax(0, 1fr) 260px;
      align-items: start;
    }
  }

  .step-title {
    font-size: var(--fs-md);
    margin-top: 0;
  }

  .step-title:focus {
    outline: none;
  }

  .sensitive {
    align-items: flex-start;
    margin-top: var(--s-4);
  }

  .error-box {
    border-left-color: var(--accent);
    margin-bottom: var(--s-4);
  }

  .actions {
    display: flex;
    gap: var(--s-3);
    margin-top: var(--s-5);
  }
</style>
