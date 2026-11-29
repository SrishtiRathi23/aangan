<script lang="ts">
  import type { TodayAir } from '#lib/air/today.ts';
  import { hourLabel, type Translate } from '#lib/i18n/index.ts';
  import type { Lang } from '#lib/schemas/home.ts';

  /** Four ruled stat blocks: PM2.5 with its band, × WHO, the cleanest hour and the window verdict. */
  let { air, lang, t }: { air: TodayAir; lang: Lang; t: Translate } = $props();

  const cleanest = $derived(air.cleanest ? hourLabel(air.cleanest.hour, lang) : t('glance.none'));
  const verdict = $derived(
    air.cleanest?.worthAiring ? t('glance.airAt', { hour: cleanest }) : t('glance.keepShut')
  );
</script>

<section class="glance" aria-labelledby="glance-title">
  <h2 id="glance-title" class="visually-hidden">{t('glance.label')}</h2>
  <dl>
    <div class="stat">
      <dt>{t('glance.pm')}</dt>
      <dd>
        <span class="big num">{air.pm25}</span>
        <span class="unit">µg/m³</span>
        <span class="band">
          <span class="swatch band-{air.band}" aria-hidden="true"></span>{t(`band.${air.band}`)}
        </span>
      </dd>
    </div>
    <div class="stat">
      <dt>{t('glance.who')}</dt>
      <dd><span class="big num">{t('glance.whoValue', { x: air.whoMultiple })}</span></dd>
    </div>
    <div class="stat">
      <dt>{t('glance.cleanest')}</dt>
      <dd><span class="big num">{cleanest}</span></dd>
    </div>
    <div class="stat verdict">
      <dt>{t('glance.windows')}</dt>
      <dd><span class="big">{verdict}</span></dd>
    </div>
  </dl>
</section>

<style>
  .glance {
    margin: var(--s-4) 0 var(--s-5);
  }

  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    margin: 0;
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }

  .stat {
    padding: var(--s-3) var(--s-4) var(--s-4) 0;
    border-right: 1px solid var(--line);
  }

  .stat + .stat {
    padding-left: var(--s-4);
  }

  .stat:last-child {
    border-right: 0;
  }

  dt {
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--ink-2);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--s-2);
    margin: var(--s-1) 0 0;
  }

  .big {
    font-size: var(--fs-xl);
    font-weight: 700;
    line-height: 1.1;
  }

  .verdict .big {
    font-size: var(--fs-lg);
    color: var(--accent);
  }

  .unit {
    color: var(--ink-2);
    font-size: var(--fs-sm);
  }

  .band {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    width: 100%;
    font-weight: 600;
  }

  .swatch {
    width: 16px;
    height: 16px;
    border: 1px solid var(--ink);
  }

  @media (max-width: 640px) {
    .stat {
      border-right: 0;
      border-bottom: 1px solid var(--line);
      padding-left: 0 !important;
    }
  }
</style>
