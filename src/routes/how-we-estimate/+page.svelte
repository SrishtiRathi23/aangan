<script lang="ts">
  import {
    AIR_CHANGES,
    CEILING_HEIGHT_M,
    DEFAULT_CADR,
    DEPOSITION_PER_H,
    PENETRATION,
    PM25_PER_CIGARETTE,
    SOURCE_UG_PER_H,
    WHO_PM25_24H
  } from '#lib/model/constants.ts';
  import { i18n } from '#lib/i18n/current.svelte.ts';
  import { store } from '#lib/stores/home.svelte.ts';

  const t = $derived(i18n.t);
  let cleared = $state(false);

  const rows: Array<[string, string, string]> = [
    ['C_out', 'Outdoor PM2.5 (µg/m³)', 'Open-Meteo, live'],
    ['P', 'Penetration factor', String(PENETRATION)],
    [
      'a',
      'Air changes per hour',
      `${AIR_CHANGES.shut} shut · ${AIR_CHANGES.windowOpen} window open · +${AIR_CHANGES.exhaustBoost} exhaust`
    ],
    ['k', 'Deposition rate (per hour)', String(DEPOSITION_PER_H)],
    ['V', 'Room volume (m³)', `floor area × ${CEILING_HEIGHT_M} m`],
    [
      'S',
      'Indoor source while in use (µg/h)',
      `gas cooking ${SOURCE_UG_PER_H.gasCooking} · agarbatti ${SOURCE_UG_PER_H.incense} · coil ${SOURCE_UG_PER_H.mosquitoCoil} · cigarette ${SOURCE_UG_PER_H.cigarette} · candles ${SOURCE_UG_PER_H.candles} · dry broom ${SOURCE_UG_PER_H.dryBroom} · biomass ${SOURCE_UG_PER_H.biomassCooking}`
    ],
    ['CADR', 'Purifier clean air delivery rate (m³/h)', `your value, or ${DEFAULT_CADR}`],
    ['WHO', 'WHO 2021 24-hour guideline', `${WHO_PM25_24H} µg/m³`],
    ['cig', 'Cigarette comparison', `PM2.5 ÷ ${PM25_PER_CIGARETTE}`]
  ];
</script>

<svelte:head><title>{t('how.title')} · {t('app.name')}</title></svelte:head>

<h1>{t('how.title')}</h1>

<h2>{t('how.model')}</h2>
<p>{t('how.modelText')}</p>
<p
  class="formula"
  aria-label="C in equals, P times a times C out, plus S over V, all divided by, a plus k plus CADR over V"
>
  C<sub>in</sub> = (P · a · C<sub>out</sub> + S / V) / (a + k + CADR / V)
</p>

<h2>{t('how.constants')}</h2>
<table>
  <thead>
    <tr>
      <th scope="col">{t('how.colSymbol')}</th><th scope="col">{t('how.colMeaning')}</th><th scope="col">
        {t('how.colValue')}
      </th>
    </tr>
  </thead>
  <tbody lang="en">
    {#each rows as [symbol, meaning, value] (symbol)}
      <tr><th scope="row">{symbol}</th><td>{meaning}</td><td>{value}</td></tr>
    {/each}
  </tbody>
</table>

<h2>{t('how.outdoor')}</h2>
<p>{t('how.outdoorText')}</p>
<p>{t('band.indicative')}</p>

<h2>{t('how.limits')}</h2>
<p>{t('how.limitsText')}</p>

<h2>{t('how.privacy')}</h2>
<p>{t('how.privacyText')}</p>
<button
  type="button"
  class="button secondary"
  onclick={() => {
    store.clear();
    cleared = true;
  }}
>
  {t('how.clear')}
</button>
<p role="status">{cleared ? t('how.cleared') : ''}</p>

<style>
  .formula {
    padding: var(--s-4);
    background: var(--surface);
    border: 1px solid var(--line);
    font-size: var(--fs-md);
    overflow-x: auto;
  }

  td {
    font-size: var(--fs-sm);
  }
</style>
