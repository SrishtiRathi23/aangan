<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import { bandFor, bandRanges } from '#lib/model/bands.ts';
  import type { RoomDelta } from '#lib/model/impact.ts';
  import { roomName } from '#lib/plan/names.ts';
  import type { Room } from '#lib/schemas/home.ts';

  let { rooms, results, t }: { rooms: Room[]; results: RoomDelta[]; t: Translate } = $props();
</script>

<div class="legend" role="group" aria-labelledby="legend-title">
  <p id="legend-title" class="small"><strong>{t('home.legend')}</strong> ({t('common.ugm3')})</p>
  <ol class="scale">
    {#each bandRanges() as range (range.band)}
      <li>
        <span class="bar band-{range.band}" aria-hidden="true"></span>
        <span class="name">{t(`band.${range.band}`)}</span>
        <span class="range num">{range.from}{range.to === null ? '+' : `–${range.to}`}</span>
      </li>
    {/each}
  </ol>
</div>

<table class="visually-hidden">
  <caption>{t('home.tableCaption')}</caption>
  <thead>
    <tr>
      <th scope="col">{t('home.colRoom')}</th><th scope="col">{t('home.colNow')}</th><th scope="col">
        {t('home.colAfter')}
      </th><th scope="col">{t('home.colBand')}</th>
    </tr>
  </thead>
  <tbody>
    {#each results as r (r.id)}
      {@const room = rooms.find((x) => x.id === r.id)}
      <tr>
        <th scope="row">{room ? roomName(room, rooms, t) : r.id}</th>
        <td>{r.before}</td>
        <td>{r.after}</td>
        <td>{t(`band.${bandFor(r.after)}`)}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .legend {
    margin: var(--s-3) 0 0;
  }

  .legend p {
    margin-bottom: var(--s-2);
  }

  .scale {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--fs-sm);
  }

  .scale li {
    display: grid;
    gap: 2px;
    padding-right: var(--s-2);
  }

  .bar {
    display: block;
    height: 14px;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
  }

  .scale li:first-child .bar {
    border-left: 1px solid var(--ink);
  }

  .scale li:last-child .bar {
    border-right: 1px solid var(--ink);
  }

  .scale li {
    padding-right: 0;
  }

  .name {
    font-weight: 600;
    padding-right: var(--s-2);
  }

  .range {
    color: var(--ink-2);
  }

  @media (max-width: 600px) {
    .scale {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      row-gap: var(--s-3);
    }
  }
</style>
