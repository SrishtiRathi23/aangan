<script lang="ts">
  import type { Translate } from '#lib/i18n/index.ts';
  import type { IconName } from '#lib/ui/icons.ts';
  import Icon from './Icon.svelte';

  /** Static "what you'll get" panel beside the setup form: a small drawn plan and four promises. */
  let { t }: { t: Translate } = $props();

  const points: Array<{ icon: IconName; key: 'preview.1' | 'preview.2' | 'preview.3' | 'preview.4' }> = [
    { icon: 'home', key: 'preview.1' },
    { icon: 'leaf', key: 'preview.2' },
    { icon: 'swap', key: 'preview.3' },
    { icon: 'people', key: 'preview.4' }
  ];
</script>

<aside class="preview" aria-labelledby="preview-title">
  <h2 id="preview-title">{t('preview.title')}</h2>
  <svg viewBox="0 0 220 132" role="img" aria-label={t('preview.alt')}>
    <rect x="2" y="2" width="76" height="58" class="band-very_poor" />
    <rect x="78" y="2" width="140" height="58" class="band-satisfactory" />
    <rect x="2" y="72" width="108" height="58" class="band-severe" />
    <rect x="110" y="72" width="108" height="58" class="band-poor" />
    <g class="walls">
      <rect x="2" y="2" width="76" height="58" />
      <rect x="78" y="2" width="140" height="58" />
      <rect x="2" y="72" width="108" height="58" />
      <rect x="110" y="72" width="108" height="58" />
    </g>
    <g class="doors">
      <line x1="32" x2="48" y1="60" y2="60" />
      <line x1="140" x2="156" y1="60" y2="60" />
      <line x1="48" x2="64" y1="72" y2="72" />
      <line x1="156" x2="172" y1="72" y2="72" />
    </g>
    <text x="8" y="18" class="light">{t('room.kitchen')}</text>
    <text x="8" y="38" class="light num">388</text>
    <text x="84" y="18">{t('room.living')}</text>
    <text x="84" y="38" class="num">59</text>
    <text x="8" y="88" class="light">{t('room.bedroom')} 1</text>
    <text x="8" y="108" class="light num">886</text>
    <text x="116" y="88">{t('room.bedroom')} 2</text>
    <text x="116" y="108" class="num">104</text>
  </svg>
  <ul>
    {#each points as point (point.key)}
      <li><Icon name={point.icon} />{t(point.key)}</li>
    {/each}
  </ul>
</aside>

<style>
  .preview {
    padding: var(--s-4) var(--s-4) var(--s-2);
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }

  h2 {
    margin: 0 0 var(--s-3);
    font-size: var(--fs-md);
  }

  svg {
    display: block;
    width: 100%;
    max-width: 280px;
    height: auto;
    margin-bottom: var(--s-3);
  }

  .walls rect {
    fill: none;
    stroke: #18211f;
    stroke-width: 2;
  }

  .doors line {
    stroke: #ffffff;
    stroke-width: 4;
  }

  text {
    font-size: 11px;
    font-weight: 600;
    fill: #18211f;
  }

  text.num {
    font-size: 15px;
    font-weight: 700;
  }

  text.light {
    fill: #ffffff;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: var(--s-3);
    align-items: flex-start;
    padding: var(--s-2) 0;
    border-top: 1px solid var(--line);
    font-size: var(--fs-sm);
  }

  li :global(.icon) {
    color: var(--accent);
    margin-top: 1px;
  }
</style>
