import * as v from 'valibot';
import type { HourPm } from '#lib/model/hours.ts';

export type FetchFn = typeof fetch;

const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const UPSTREAM_TIMEOUT_MS = 6_000;

const nullableNumber = v.nullable(v.number());

const AirResponse = v.object({
  current: v.object({
    pm2_5: nullableNumber,
    pm10: nullableNumber,
    carbon_monoxide: nullableNumber,
    nitrogen_dioxide: nullableNumber
  }),
  hourly: v.object({ time: v.array(v.string()), pm2_5: v.array(nullableNumber) })
});

const WeatherResponse = v.object({
  current: v.object({
    temperature_2m: v.number(),
    relative_humidity_2m: v.number(),
    wind_speed_10m: v.number()
  })
});

export interface AirNow {
  pm25: number;
  pm10: number | null;
  no2: number | null;
  co: number | null;
  hourly: HourPm[];
}

export interface WeatherNowData {
  tempC: number;
  humidityPct: number;
  windKmh: number;
}

/** Thrown when Open-Meteo is down, slow or returns something unexpected. */
export class UpstreamError extends Error {
  override readonly name = 'UpstreamError';
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
/** Pause before the single retry of a rate-limited or failed upstream call. */
export const RETRY_DELAY_MS = 400;

/** One GET with a timeout; network failures become UpstreamError. */
async function getOnce(fetchFn: FetchFn, url: string): Promise<Response> {
  try {
    return await fetchFn(url, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  } catch {
    throw new UpstreamError('Air data service did not respond.');
  }
}

/**
 * GET a JSON document with a timeout, retrying once on 429 or 5xx, and validate it against a schema.
 * Failures are logged with the upstream host and status only (never coordinates).
 */
async function getJson<S extends v.GenericSchema>(fetchFn: FetchFn, url: string, schema: S) {
  let response = await getOnce(fetchFn, url);
  if (!response.ok && RETRYABLE_STATUS.has(response.status)) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    response = await getOnce(fetchFn, url);
  }
  if (!response.ok) {
    console.warn(JSON.stringify({ msg: 'upstream_error', host: new URL(url).host, status: response.status }));
    throw new UpstreamError(`Air data service returned ${response.status}.`);
  }
  const parsed = v.safeParse(schema, await response.json().catch(() => null));
  if (!parsed.success) throw new UpstreamError('Air data service returned an unexpected shape.');
  return parsed.output as v.InferOutput<S>;
}

/** Hour of day from an Open-Meteo local time string like `2026-11-28T14:00`. */
function hourOf(time: string): number {
  return Number(time.slice(11, 13));
}

/**
 * Live outdoor air for a point from the Open-Meteo Air Quality API (CAMS model data, not ground stations).
 * Returns current PM2.5/PM10/NO2/CO and today's hourly PM2.5.
 */
export async function fetchAir(lat: number, lon: number, fetchFn: FetchFn): Promise<AirNow> {
  const query = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    current: 'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide',
    hourly: 'pm2_5',
    forecast_days: '1',
    timezone: 'auto'
  });
  const data = await getJson(fetchFn, `${AIR_URL}?${query}`, AirResponse);
  const hourly = data.hourly.time.flatMap((time, i) => {
    const pm25 = data.hourly.pm2_5[i];
    return typeof pm25 === 'number' ? [{ hour: hourOf(time), pm25 }] : [];
  });
  const pm25 = data.current.pm2_5 ?? hourly[0]?.pm25;
  if (pm25 === undefined) throw new UpstreamError('No PM2.5 value for this place.');
  return {
    pm25,
    pm10: data.current.pm10,
    no2: data.current.nitrogen_dioxide,
    co: data.current.carbon_monoxide,
    hourly
  };
}

/** Live temperature, humidity and wind for a point from the Open-Meteo Forecast API. */
export async function fetchWeather(lat: number, lon: number, fetchFn: FetchFn): Promise<WeatherNowData> {
  const query = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
    wind_speed_unit: 'kmh',
    forecast_days: '1',
    timezone: 'auto'
  });
  const data = await getJson(fetchFn, `${WEATHER_URL}?${query}`, WeatherResponse);
  return {
    tempC: data.current.temperature_2m,
    humidityPct: data.current.relative_humidity_2m,
    windKmh: data.current.wind_speed_10m
  };
}
