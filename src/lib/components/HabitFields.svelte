<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { COOKING_FUELS, INCENSE_FREQUENCIES, TRAVEL_MODES } from '#lib/schemas/home.ts';
  import type { Draft } from '#lib/setup/draft.ts';

  let { draft = $bindable(), t }: { draft: Draft; t: Translate } = $props();

  type Flag = 'mosquitoCoil' | 'smokingIndoors' | 'candles' | 'broomSweeping' | 'chimney';
  const flags: Array<{
    key: Flag;
    label: 'habits.coil' | 'habits.smoking' | 'habits.candles' | 'habits.broom' | 'habits.chimney';
  }> = [
    { key: 'mosquitoCoil', label: 'habits.coil' },
    { key: 'smokingIndoors', label: 'habits.smoking' },
    { key: 'candles', label: 'habits.candles' },
    { key: 'broomSweeping', label: 'habits.broom' },
    { key: 'chimney', label: 'habits.chimney' }
  ];
</script>

<fieldset>
  <legend>{t('habits.legend')}</legend>
  <fieldset class="inline">
    <legend>{t('habits.incense')}</legend>
    {#each INCENSE_FREQUENCIES as freq (freq)}
      <label class="choice">
        <input type="radio" name="incense" value={freq} bind:group={draft.habits.incense} />{t(
          `freq.${freq}`
        )}
      </label>
    {/each}
  </fieldset>
  {#each flags as flag (flag.key)}
    <label class="choice">
      <input type="checkbox" bind:checked={draft.habits[flag.key]} />{t(flag.label)}
    </label>
  {/each}
  <label class="field">
    {t('habits.fuel')}
    <select bind:value={draft.habits.cookingFuel}>
      {#each COOKING_FUELS as fuel (fuel)}<option value={fuel}>{t(`fuel.${fuel}`)}</option>{/each}
    </select>
  </label>
  <label class="field">
    {t('habits.purifier')}
    <select bind:value={draft.habits.purifierRoomId}>
      <option value={null}>{t('habits.noPurifier')}</option>
      {#each draft.rooms as room, i (room.id)}
        <option value={room.id}>{t(`room.${room.type}`)} ({t('rooms.label', { n: i + 1 })})</option>
      {/each}
    </select>
  </label>
</fieldset>

<fieldset>
  <legend>{t('travel.legend')}</legend>
  <label class="field">
    {t('travel.mode')}
    <select bind:value={draft.travel.mode}>
      {#each TRAVEL_MODES as mode (mode)}<option value={mode}>{t(`mode.${mode}`)}</option>{/each}
    </select>
  </label>
  <label class="field">
    {t('travel.km')}
    <input type="number" min="0" max="100" inputmode="numeric" bind:value={draft.travel.kmPerDay} />
  </label>
  <label class="field">
    {t('travel.days')}
    <input type="number" min="0" max="7" inputmode="numeric" bind:value={draft.travel.daysPerWeek} />
  </label>
</fieldset>

<style>
  .inline {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--s-5);
  }

  .inline legend {
    width: 100%;
    font-weight: 400;
  }

  .field {
    display: grid;
    gap: var(--s-1);
    margin: var(--s-3) 0;
    max-width: 24rem;
  }
</style>
