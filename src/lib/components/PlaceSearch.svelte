<script lang="ts">
  import type { PlaceHit } from '#lib/air/places.ts';
  import type { Translate } from '#lib/i18n/index.ts';
  import type { Place } from '#lib/schemas/home.ts';
  import { GEO_OPTIONS, geoMessageKey, geoProblem } from '#lib/setup/geolocation.ts';

  let { value = $bindable(), error, t }: { value: Place | null; error: string; t: Translate } = $props();

  let query = $state(value?.name ?? '');
  let results = $state<PlaceHit[]>([]);
  let active = $state(-1);
  let status = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight: AbortController | undefined;
  const open = $derived(results.length > 0);

  async function search(q: string) {
    inFlight?.abort();
    inFlight = new AbortController();
    try {
      const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal: inFlight.signal });
      results = res.ok ? ((await res.json()) as PlaceHit[]) : [];
      status = results.length === 0 ? t('place.none') : '';
      active = -1;
    } catch {
      // Aborted by a newer keystroke, or offline: keep the old list.
    }
  }

  function onInput() {
    clearTimeout(timer);
    const q = query.trim();
    if (q.length < 2) {
      results = [];
      return;
    }
    timer = setTimeout(() => search(q), 300);
  }

  function choose(hit: PlaceHit) {
    value = { name: hit.admin1 ? `${hit.name}, ${hit.admin1}` : hit.name, lat: hit.lat, lon: hit.lon };
    query = value.name;
    results = [];
    status = t('place.chosen', { place: value.name });
  }

  function onKey(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + results.length) % results.length;
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      const hit = results[active];
      if (hit) choose(hit);
    } else if (e.key === 'Escape') {
      results = [];
    }
  }

  function useLocation() {
    if (!('geolocation' in navigator)) {
      status = t(geoMessageKey('unsupported'));
      return;
    }
    status = t('place.locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const round = (n: number) => Math.round(n * 1000) / 1000;
        value = {
          name: t('place.myLocation'),
          lat: round(pos.coords.latitude),
          lon: round(pos.coords.longitude)
        };
        query = value.name;
        status = t('place.chosen', { place: value.name });
      },
      (error) => (status = t(geoMessageKey(geoProblem(error.code)))),
      GEO_OPTIONS
    );
  }
</script>

<div class="place">
  <label for="place-input">{t('place.label')}</label>
  <span class="hint" id="place-hint">{t('place.hint')}</span>
  <input
    id="place-input"
    type="text"
    role="combobox"
    autocomplete="off"
    aria-autocomplete="list"
    aria-expanded={open}
    aria-controls="place-list"
    aria-activedescendant={active >= 0 ? `place-opt-${active}` : undefined}
    aria-describedby={error ? 'place-hint place-error' : 'place-hint'}
    aria-invalid={error ? true : undefined}
    bind:value={query}
    oninput={onInput}
    onkeydown={onKey}
  />
  {#if error}<p class="error-text" id="place-error">{error}</p>{/if}
  <ul id="place-list" role="listbox" aria-label={t('place.label')} hidden={!open}>
    {#each results as hit, i (`${hit.lat},${hit.lon},${i}`)}
      <li
        id="place-opt-{i}"
        role="option"
        tabindex="-1"
        aria-selected={i === active}
        onclick={() => choose(hit)}
        onkeydown={() => {}}
      >
        {hit.name}{hit.admin1 ? `, ${hit.admin1}` : ''}
      </li>
    {/each}
  </ul>
  <button type="button" class="link-button" onclick={useLocation}>{t('place.useLocation')}</button>
  <p class="small muted" aria-live="polite">{status}</p>
</div>

<style>
  ul {
    margin: var(--s-1) 0 0;
    padding: 0;
    list-style: none;
    border: 2px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--surface);
  }

  li {
    min-height: var(--target);
    padding: var(--s-3);
    cursor: pointer;
    border-bottom: 1px solid var(--line);
  }

  li[aria-selected='true'],
  li:hover {
    background: var(--accent-soft);
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
</style>
