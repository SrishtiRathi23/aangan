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
  <ul>
    {#each bandRanges() as range (range.band)}
      <li>
        <span class="swatch band-{range.band}" aria-hidden="true"></span>
        {t(`band.${range.band}`)}
        <span class="num muted">{range.from}{range.to === null ? '+' : `–${range.to}`}</span>
      </li>
    {/each}
  </ul>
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
  .legend ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2) var(--s-4);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--fs-sm);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }

  .swatch {
    width: 18px;
    height: 18px;
    border: 1px solid var(--ink);
  }
</style>
