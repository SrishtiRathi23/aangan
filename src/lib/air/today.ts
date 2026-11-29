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
const THREE_HOURS = 3 * 60 * 60 * 1000;
const sharedCache = new TtlCache<TodayAir>(FIFTEEN_MINUTES, 200);
/** Last good reading per cell, served (with its own fetch time) when Open-Meteo is unavailable. */
const lastGoodCache = new TtlCache<TodayAir>(THREE_HOURS, 200);

/** The 15-minute cache and the 3-hour last-good store (injectable for tests). */
export interface AirCaches {
  fresh: TtlCache<TodayAir>;
  lastGood: TtlCache<TodayAir>;
}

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
 * If Open-Meteo fails, the last good reading for the cell (up to 3 hours old) is returned instead;
 * the page shows its fetch time, so an older reading is visible as such.
 */
export function getTodayAir(
  lat: number,
  lon: number,
  fetchFn: FetchFn,
  caches: AirCaches = { fresh: sharedCache, lastGood: lastGoodCache }
): Promise<TodayAir> {
  const { fresh: cache, lastGood } = caches;
  const key = locationKey(lat, lon);
  return cache.getOrLoad(key, async () => {
    try {
      const [air, weather] = await Promise.all([
        fetchAir(lat, lon, fetchFn),
        fetchWeather(lat, lon, fetchFn)
      ]);
      const today = summariseToday(air, weather, new Date());
      lastGood.set(key, today);
      return today;
    } catch (error) {
      const previous = lastGood.get(key);
      if (previous) return previous;
      throw error;
    }
  });
}
