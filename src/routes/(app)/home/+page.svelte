<script lang="ts">
  import { enhance } from '$app/forms';
  import type { TodayAir } from '#lib/air/today.ts';
  import FloorPlan from '#lib/components/FloorPlan.svelte';
  import RoomSheet from '#lib/components/RoomSheet.svelte';
  import RoomTable from '#lib/components/RoomTable.svelte';
  import { hourLabel } from '#lib/i18n/index.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { homeView } from '#lib/plan/homeView.ts';
  import { roomName } from '#lib/plan/names.ts';
  import { store } from '#lib/stores/home.svelte.ts';
  import type { ActionData } from './$types';

  let { form }: { form: ActionData } = $props();
  const t = $derived(i18n.t);

  let air = $state<TodayAir | null>(null);
  let airFailed = $state(false);
  let selected = $state<string | null>(null);
  let announcement = $state('');
  let explaining = $state(false);

  $effect(() => {
    const place = store.home?.place;
    if (!place) return;
    airFailed = false;
    fetch(`/api/air?lat=${place.lat}&lon=${place.lon}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: TodayAir) => (air = data))
      .catch(() => (airFailed = true));
  });

  const view = $derived(store.home && air ? homeView(store.home, air, store.fixIds) : null);
  const hour = $derived(air?.cleanest ? hourLabel(air.cleanest.hour, i18n.lang) : '');
  const selectedRoom = $derived(store.home?.rooms.find((r) => r.id === selected) ?? null);
  const explained = $derived(
    form && 'explanation' in form && form.explanation ? { ...form.explanation, source: form.source } : null
  );
  const failed = $derived(form !== null && form !== undefined && 'message' in form);
  const explanationFor = (id: string) => explained?.rooms.find((r) => r.roomId === id)?.text ?? null;

  function toggle(id: string, on: boolean) {
    store.toggleFix(id, on);
    const room = selectedRoom;
    const next = store.home && air ? homeView(store.home, air, store.fixIds) : null;
    const after = next?.impact.rooms.find((r) => r.id === room?.id)?.after;
    if (room && store.home && after !== undefined) {
      announcement = t('sheet.announce', { room: roomName(room, store.home.rooms, t), pm: after });
    }
  }

  function closeSheet() {
    const id = selected;
    selected = null;
    if (id) document.querySelector<HTMLButtonElement>(`button[data-room="${id}"]`)?.focus();
  }
</script>

<svelte:head><title>{t('home.title')} · {t('app.name')}</title></svelte:head>

<h1>{t('home.title')}</h1>
<p class="muted">{t('home.intro')}</p>

{#if store.ready && !store.home}
  <p>{t('home.noHome')} <a href="/setup">{t('today.setupLink')}</a></p>
{:else if airFailed}
  <p class="note" role="alert">{t('today.error')}</p>
{:else if !view || !store.home}
  <div aria-busy="true">
    <span class="skeleton" style="height: 260px"></span><span class="visually-hidden">
      {t('home.loadingAir')}
    </span>
  </div>
{:else}
  <p class="total num" aria-live="polite">
    {view.activeFixIds.length > 0
      ? t('home.total', {
          before: view.impact.home.before,
          after: view.impact.home.after,
          n: view.activeFixIds.length
        })
      : t('home.totalNone', { pm: view.impact.home.before })}
  </p>
  <h2 class="visually-hidden">{t('home.plan')}</h2>
  <FloorPlan
    rooms={store.home.rooms}
    results={view.impact.rooms}
    {selected}
    onselect={(id) => (selected = id)}
    {t}
  />
  <RoomTable rooms={store.home.rooms} results={view.impact.rooms} {t} />

  {#if selectedRoom}
    {@const result = view.impact.rooms.find((r) => r.id === selectedRoom.id)}
    {#if result}
      {#key selectedRoom.id}
        <RoomSheet
          name={roomName(selectedRoom, store.home.rooms, t)}
          {result}
          fixes={view.ranked.filter((f) => f.roomId === selectedRoom.id)}
          ticked={view.activeFixIds}
          {hour}
          explanation={explanationFor(selectedRoom.id)}
          ontoggle={toggle}
          onclose={closeSheet}
          {t}
        />
      {/key}
    {/if}
  {:else}
    <p class="muted">{t('home.pickRoom')}</p>
  {/if}

  <form
    method="POST"
    action="?/explain"
    class="explain"
    use:enhance={() => {
      explaining = true;
      return async ({ update }) => {
        await update({ reset: false });
        explaining = false;
      };
    }}
  >
    <input
      type="hidden"
      name="payload"
      value={JSON.stringify({ home: store.home, fixIds: view.activeFixIds, lang: i18n.lang })}
    />
    <button class="button" disabled={explaining} aria-busy={explaining}>
      {explaining ? t('home.explaining') : t('home.explain')}
    </button>
  </form>
  <div aria-live="polite">
    {#if explained}
      <p class="headline">{explained.headline}</p>
      <ul class="rows">
        {#each explained.rooms as room (room.roomId)}
          {@const match = store.home.rooms.find((r) => r.id === room.roomId)}
          <li>
            {#if match}<strong>{roomName(match, store.home.rooms, t)}:</strong>{/if}
            {room.text}
          </li>
        {/each}
      </ul>
      <p class="small muted">
        {explained.source === 'gemini' ? t('common.aiNote') : t('common.fallbackNote')}
      </p>
    {:else if failed}
      <p class="note" role="alert">{t('common.error')}</p>
    {/if}
  </div>
{/if}
<p class="visually-hidden" aria-live="polite">{announcement}</p>

<style>
  .total {
    font-size: var(--fs-md);
    font-weight: 700;
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }

  .explain {
    margin: var(--s-5) 0 var(--s-3);
  }

  .headline {
    font-size: var(--fs-md);
    font-weight: 700;
  }
</style>
