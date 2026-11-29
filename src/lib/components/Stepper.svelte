<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';

  let {
    id,
    label,
    value = $bindable(),
    min,
    max,
    t
  }: { id: string; label: string; value: number; min: number; max: number; t: Translate } = $props();

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
</script>

<div class="stepper">
  <label for={id}>{label}</label>
  <div class="controls">
    <button
      type="button"
      class="button secondary"
      aria-label={t('stepper.minus', { label })}
      disabled={value <= min}
      onclick={() => (value = clamp(value - 1))}
    >
      −
    </button>
    <input
      {id}
      type="number"
      inputmode="numeric"
      {min}
      {max}
      {value}
      onchange={(e) => (value = clamp(Number(e.currentTarget.value) || min))}
    />
    <button
      type="button"
      class="button secondary"
      aria-label={t('stepper.plus', { label })}
      disabled={value >= max}
      onclick={() => (value = clamp(value + 1))}
    >
      +
    </button>
  </div>
</div>

<style>
  .stepper {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2) var(--s-4);
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }

  input {
    width: 4.5rem;
    text-align: center;
  }

  .button {
    width: var(--target);
    padding: 0;
    font-size: var(--fs-md);
  }
</style>
