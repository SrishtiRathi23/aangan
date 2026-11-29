import { bandFor, type Band } from '#lib/model/bands.ts';
import { SEVERE_PM25 } from '#lib/model/constants.ts';
import { cleanestHour, type CleanestHour, type HourPm } from '#lib/model/hours.ts';
import { stuckReason, type StuckReason } from '#lib/model/stagnation.ts';
import { locationKey, TtlCache } from './cache';
import { fetchAir, fetchWeather, type FetchFn, type WeatherNowData } from './openMeteo';
import { cigaretteEquivalent, whoMultiple } from './who';

/** Everything the Today page and the home model need about outdoor air. */
export interface TodayAir {
  pm25: number;
  pm10: number | null;
  no2: number | null;
  band: Band;
  whoMultiple: number;
  cigarettes: number;
  severe: boolean;
  weather: WeatherNowData;
  stuck: StuckReason;
  hourly: HourPm[];
  cleanest: CleanestHour | null;
  fetchedAt: string;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const sharedCache = new TtlCache<TodayAir>(FIFTEEN_MINUTES, 200);

/** Summarise raw air and weather data into the Today view (pure). */
export function summariseToday(
  air: Awaited<ReturnType<typeof fetchAir>>,
  weather: WeatherNowData,
  now: Date
): TodayAir {
  const pm25 = Math.round(air.pm25);
  return {
    pm25,
    pm10: air.pm10 === null ? null : Math.round(air.pm10),
    no2: air.no2 === null ? null : Math.round(air.no2),
    band: bandFor(pm25),
    whoMultiple: whoMultiple(pm25),
    cigarettes: cigaretteEquivalent(pm25),
    severe: pm25 > SEVERE_PM25,
    weather: {
      tempC: Math.round(weather.tempC),
      humidityPct: Math.round(weather.humidityPct),
      windKmh: Math.round(weather.windKmh)
    },
    stuck: stuckReason(weather),
    hourly: air.hourly.map((h) => ({ hour: h.hour, pm25: Math.round(h.pm25) })),
    cleanest: cleanestHour(air.hourly),
    fetchedAt: now.toISOString()
  };
}

/**
 * Outdoor air and weather for a point, fetched in parallel and cached for 15 minutes
 * per ~1 km grid cell. Concurrent requests for the same cell share one upstream call.
 */
export function getTodayAir(
  lat: number,
  lon: number,
  fetchFn: FetchFn,
  cache: TtlCache<TodayAir> = sharedCache
): Promise<TodayAir> {
  return cache.getOrLoad(locationKey(lat, lon), async () => {
    const [air, weather] = await Promise.all([fetchAir(lat, lon, fetchFn), fetchWeather(lat, lon, fetchFn)]);
    return summariseToday(air, weather, new Date());
  });
}
