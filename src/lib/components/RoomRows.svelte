<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { ROOM_SIZES } from '#lib/model/constants.ts';
  import { ROOM_TYPES, type RoomType } from '#lib/schemas/home.ts';
  import { addRoom, removeRoom, retypeRoom, sizeKeyFor, type Draft, type SizeKey } from '#lib/setup/draft.ts';

  let { draft = $bindable(), t }: { draft: Draft; t: Translate } = $props();

  const sizes: SizeKey[] = ['small', 'medium', 'large'];

  function update(id: string, change: Partial<Draft['rooms'][number]>) {
    draft = { ...draft, rooms: draft.rooms.map((r) => (r.id === id ? { ...r, ...change } : r)) };
  }
</script>

<fieldset>
  <legend>{t('rooms.legend')}</legend>
  <ul class="rows">
    {#each draft.rooms as room, i (room.id)}
      <li class="room">
        <span class="name">{t('rooms.label', { n: i + 1 })}</span>
        <label>
          {t('rooms.type')}
          <select
            value={room.type}
            onchange={(e) => (draft = retypeRoom(draft, room.id, e.currentTarget.value as RoomType))}
          >
            {#each ROOM_TYPES as type (type)}<option value={type}>{t(`room.${type}`)}</option>{/each}
          </select>
        </label>
        <label>
          {t('rooms.size')}
          <select
            value={sizeKeyFor(room.sizeM2)}
            onchange={(e) => update(room.id, { sizeM2: ROOM_SIZES[e.currentTarget.value as SizeKey] })}
          >
            {#each sizes as size (size)}<option value={size}>{t(`size.${size}`)}</option>{/each}
          </select>
        </label>
        <label class="choice">
          <input
            type="checkbox"
            checked={room.hasWindow}
            onchange={(e) => update(room.id, { hasWindow: e.currentTarget.checked })}
          />
          {t('rooms.window')}
        </label>
        {#if room.type === 'kitchen'}
          <label class="choice">
            <input
              type="checkbox"
              checked={room.hasExhaust}
              onchange={(e) => update(room.id, { hasExhaust: e.currentTarget.checked })}
            />
            {t('rooms.exhaust')}
          </label>
        {/if}
        <button
          type="button"
          class="link-button"
          disabled={draft.rooms.length <= 1}
          onclick={() => (draft = removeRoom(draft, room.id))}
        >
          {t('rooms.remove', { room: t('rooms.label', { n: i + 1 }) })}
        </button>
      </li>
    {/each}
  </ul>
  <p class="add">
    <button
      type="button"
      class="button secondary"
      disabled={draft.rooms.length >= 8}
      onclick={() => (draft = addRoom(draft, 'bedroom'))}
    >
      {t('rooms.add')}
    </button>
    <span class="hint">{t('rooms.max')}</span>
  </p>
</fieldset>

<style>
  .room {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: var(--s-2) var(--s-4);
    align-items: end;
  }

  .name {
    grid-column: 1 / -1;
    font-weight: 700;
  }

  .room label:not(.choice) {
    display: grid;
    gap: var(--s-1);
  }

  .add {
    margin-top: var(--s-4);
  }
</style>
