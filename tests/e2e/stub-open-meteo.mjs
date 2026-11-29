/**
 * Preloaded into the end-to-end server with `node --import`, so the browser tests never depend on the
 * public Open-Meteo APIs (they rate-limit shared CI runners with 429s). Every other request goes through
 * untouched. The answers have the same shape as the real APIs: a smoggy, still winter day in Ghaziabad.
 */
const realFetch = globalThis.fetch;

const DAY = '2026-11-29';
/** PM2.5 by hour (µg/m³): worst overnight, cleanest early afternoon. */
const HOURLY_PM25 = [
  262, 270, 276, 281, 284, 280, 268, 251, 228, 203, 181, 163, 150, 142, 146, 158, 176, 198, 221, 238, 249,
  255, 258, 260
];

const PLACES = [
  { name: 'Ghaziabad', admin1: 'Uttar Pradesh', latitude: 28.6654, longitude: 77.4391 },
  { name: 'New Delhi', admin1: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  { name: 'Noida', admin1: 'Uttar Pradesh', latitude: 28.5355, longitude: 77.391 },
  { name: 'Gurugram', admin1: 'Haryana', latitude: 28.4595, longitude: 77.0266 },
  { name: 'Lucknow', admin1: 'Uttar Pradesh', latitude: 26.8467, longitude: 80.9462 }
];

/** @param {unknown} body */
const json = (body) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** @type {Map<string, (url: URL) => Response>} */
const answers = new Map([
  [
    'air-quality-api.open-meteo.com',
    () =>
      json({
        current: { pm2_5: 194, pm10: 262, carbon_monoxide: 910, nitrogen_dioxide: 48 },
        hourly: {
          time: HOURLY_PM25.map((_, hour) => `${DAY}T${String(hour).padStart(2, '0')}:00`),
          pm2_5: HOURLY_PM25
        }
      })
  ],
  [
    'api.open-meteo.com',
    () => json({ current: { temperature_2m: 13.8, relative_humidity_2m: 81, wind_speed_10m: 3.6 } })
  ],
  [
    'geocoding-api.open-meteo.com',
    /** @param {URL} url */
    (url) => {
      const query = (url.searchParams.get('name') ?? '').toLowerCase();
      const results = PLACES.filter((place) => place.name.toLowerCase().includes(query));
      return json(results.length > 0 ? { results } : {});
    }
  ]
]);

/**
 * @param {string | URL | Request} input
 * @param {RequestInit} [init]
 */
globalThis.fetch = async (input, init) => {
  const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(href);
  const answer = answers.get(url.host);
  return answer ? answer(url) : realFetch(input, init);
};
