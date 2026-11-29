import { summariseToday, type TodayAir } from '#lib/air/today.ts';
import type { GenAiPort, GenerateRequest, GenerateResult } from '#lib/server/ai/port.ts';
import type { HomeProfile } from '#lib/schemas/home.ts';

/** Kavita's 2BHK in Ghaziabad (the PRD persona): gas without chimney, daily agarbatti, coil, broom. */
export function sampleHome(overrides: Partial<HomeProfile> = {}): HomeProfile {
  return {
    version: 1,
    place: { name: 'Ghaziabad', lat: 28.67, lon: 77.45 },
    people: { adults: 2, children: 1, elders: 1, pets: true, sensitiveMember: true },
    rooms: [
      { id: 'kitchen-1', type: 'kitchen', sizeM2: 8, hasWindow: true, hasExhaust: true },
      { id: 'living-1', type: 'living', sizeM2: 18, hasWindow: true, hasExhaust: false },
      { id: 'bedroom-1', type: 'bedroom', sizeM2: 12, hasWindow: true, hasExhaust: false },
      { id: 'puja-1', type: 'puja', sizeM2: 8, hasWindow: false, hasExhaust: false }
    ],
    habits: {
      incense: 'daily',
      mosquitoCoil: true,
      smokingIndoors: false,
      candles: false,
      broomSweeping: true,
      cookingFuel: 'lpg',
      chimney: false,
      purifierRoomId: null,
      purifierCadr: 250
    },
    travel: { mode: 'car', kmPerDay: 28, daysPerWeek: 5 },
    ...overrides
  };
}

/** A Ghaziabad December day: smoggy nights, cleaner mid-afternoon (Open-Meteo shape). */
export const HOURLY_PM25 = [
  230, 236, 240, 244, 246, 240, 232, 228, 220, 200, 170, 140, 120, 100, 90, 92, 110, 150, 190, 210, 222, 228,
  232, 235
];

export const airResponse = {
  current: { pm2_5: 212.4, pm10: 301.2, carbon_monoxide: 1400, nitrogen_dioxide: 61.4 },
  hourly: {
    time: HOURLY_PM25.map((_, h) => `2026-12-01T${String(h).padStart(2, '0')}:00`),
    pm2_5: HOURLY_PM25
  }
};

export const weatherResponse = {
  current: { temperature_2m: 11.2, relative_humidity_2m: 78, wind_speed_10m: 3.4 }
};

export const geocodeResponse = {
  results: [{ name: 'Ghaziabad', admin1: 'Uttar Pradesh', latitude: 28.66535, longitude: 77.43915 }]
};

/** Today's air for the sample day. */
export function sampleAir(): TodayAir {
  return summariseToday(
    {
      pm25: airResponse.current.pm2_5,
      pm10: airResponse.current.pm10,
      no2: airResponse.current.nitrogen_dioxide,
      co: airResponse.current.carbon_monoxide,
      hourly: HOURLY_PM25.map((pm25, hour) => ({ hour, pm25 }))
    },
    { tempC: 11.2, humidityPct: 78, windKmh: 3.4 },
    new Date('2026-12-01T06:30:00Z')
  );
}

/** A fetch that answers by URL prefix; anything else is a 404. */
export function fakeFetch(routes: Record<string, unknown | Response>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    const hit = Object.entries(routes).find(([prefix]) => url.startsWith(prefix));
    if (!hit) return new Response('not found', { status: 404 });
    const body = hit[1];
    return body instanceof Response ? body : Response.json(body);
  }) as typeof fetch;
}

/** Fetch routes for Open-Meteo air, weather and geocoding with the sample data. */
export const openMeteoRoutes = {
  'https://air-quality-api.open-meteo.com': airResponse,
  'https://api.open-meteo.com': weatherResponse,
  'https://geocoding-api.open-meteo.com': geocodeResponse
};

/** A scripted Gemini port: returns queued results in order and records every request. */
export function fakePort(
  results: Array<Partial<GenerateResult> | Error>,
  streamChunks: string[] = []
): GenAiPort & { calls: GenerateRequest[] } {
  const calls: GenerateRequest[] = [];
  return {
    calls,
    async generate(req) {
      calls.push(req);
      const next = results.shift() ?? new Error('no scripted result');
      if (next instanceof Error) throw next;
      return { text: '', functionCalls: [], content: null, ...next };
    },
    async *stream(req) {
      calls.push(req);
      for (const chunk of streamChunks) yield chunk;
    }
  };
}

/** Read a byte stream to a string. */
export async function readStream(stream: ReadableStream<Uint8Array>): Promise<string> {
  return new Response(stream).text();
}
