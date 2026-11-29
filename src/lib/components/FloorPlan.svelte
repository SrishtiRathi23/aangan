<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { bandFor } from '#lib/model/bands.ts';
  import type { RoomDelta } from '#lib/model/impact.ts';
  import { layoutPlan } from '#lib/plan/layout.ts';
  import { roomName } from '#lib/plan/names.ts';
  import type { Room } from '#lib/schemas/home.ts';

  let {
    rooms,
    results,
    selected,
    onselect,
    t
  }: {
    rooms: Room[];
    results: RoomDelta[];
    selected: string | null;
    onselect: (id: string) => void;
    t: Translate;
  } = $props();

  const plan = $derived(layoutPlan(rooms));
  const byId = $derived(new Map(results.map((r) => [r.id, r])));
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const DOOR = 7;
</script>

<div class="plan" style="aspect-ratio: {plan.width} / {plan.height}">
  <svg
    viewBox="0 0 {plan.width} {plan.height}"
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="none"
  >
    {#each plan.rects as r (r.id)}
      <rect x={r.x} y={r.y} width={r.w} height={r.h} class="wall" vector-effect="non-scaling-stroke" />
      <line
        x1={r.x + r.w / 2 - DOOR / 2}
        x2={r.x + r.w / 2 + DOOR / 2}
        y1={r.door === 'top' ? r.y : r.y + r.h}
        y2={r.door === 'top' ? r.y : r.y + r.h}
        class="door"
        vector-effect="non-scaling-stroke"
      />
    {/each}
  </svg>
  {#each plan.rects as r (r.id)}
    {@const room = rooms.find((x) => x.id === r.id)}
    {@const result = byId.get(r.id)}
    {#if room && result}
      {@const band = bandFor(result.after)}
      {@const name = roomName(room, rooms, t)}
      <button
        type="button"
        class="room band-{band}"
        class:selected={selected === r.id}
        style="left: {pct(r.x, plan.width)}; top: {pct(r.y, plan.height)}; width: {pct(
          r.w,
          plan.width
        )}; height: {pct(r.h, plan.height)}"
        aria-expanded={selected === r.id}
        aria-controls={selected === r.id ? 'room-sheet' : undefined}
        aria-describedby="room-desc-{r.id}"
        data-room={r.id}
        onclick={() => onselect(r.id)}
      >
        <span class="name">{name}</span>
        <span class="pm num">{result.after}</span>
        {#if result.after < result.before}
          <span class="was num">{t('home.was', { pm: result.before })}</span>
        {/if}
      </button>
    {/if}
  {/each}
</div>
<ul class="visually-hidden">
  {#each results as result (result.id)}
    {@const band = bandFor(result.after)}
    <li id="room-desc-{result.id}">{t('home.roomDesc', { pm: result.after, band: t(`band.${band}`) })}</li>
  {/each}
</ul>

<style>
  .plan {
    position: relative;
    width: 100%;
    min-height: 260px;
    margin: var(--s-4) 0;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 2;
    overflow: visible;
  }

  .wall {
    fill: none;
    stroke: var(--ink);
    stroke-width: 3px;
  }

  .door {
    stroke: var(--bg);
    stroke-width: 5px;
  }

  .room {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 2px;
    padding: var(--s-2);
    border: 0;
    font: inherit;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
    transition: background-color 150ms ease;
  }

  .room:focus-visible {
    z-index: 3;
    outline-offset: -6px;
  }

  .room.selected {
    box-shadow: inset 0 0 0 4px var(--accent);
  }

  .name {
    font-size: var(--fs-sm);
    font-weight: 600;
    line-height: 1.15;
  }

  .pm {
    font-size: clamp(1.1rem, 3.2vw, var(--fs-lg));
    font-weight: 700;
  }

  .was {
    font-size: 0.8125rem;
  }

  @media (max-width: 600px) {
    .plan {
      aspect-ratio: auto !important;
      height: 420px;
    }
  }
</style>
