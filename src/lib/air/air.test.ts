import { describe, expect, it, vi } from 'vitest';
import { airResponse, fakeFetch, openMeteoRoutes, weatherResponse } from '#lib/test/fixtures.ts';
import { locationKey, TtlCache } from './cache';
import { fetchAir, fetchWeather, UpstreamError } from './openMeteo';
import { searchPlaces } from './places';
import { getTodayAir, type TodayAir } from './today';
import { cigaretteEquivalent, whoMultiple } from './who';

describe('who.ts', () => {
  it('expresses PM2.5 as a multiple of the WHO guideline', () => {
    expect(whoMultiple(212)).toBe(14);
    expect(whoMultiple(15)).toBe(1);
    expect(whoMultiple(20)).toBe(1.3);
    expect(whoMultiple(-5)).toBe(0);
  });

  it('rounds the cigarette comparison to whole cigarettes', () => {
    expect(cigaretteEquivalent(212)).toBe(10);
    expect(cigaretteEquivalent(10)).toBe(0);
    expect(cigaretteEquivalent(-1)).toBe(0);
  });
});

describe('TtlCache', () => {
  it('expires entries after the TTL', () => {
    let now = 0;
    const cache = new TtlCache<number>(1000, 10, () => now);
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    now = 1000;
    expect(cache.get('a')).toBeUndefined();
  });

  it('evicts the oldest entry when full', () => {
    const cache = new TtlCache<number>(1000, 2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(2);
  });

  it('shares one in-flight load and does not cache failures', async () => {
    const cache = new TtlCache<number>(1000, 10);
    const load = vi.fn(async () => 7);
    const [x, y] = await Promise.all([cache.getOrLoad('k', load), cache.getOrLoad('k', load)]);
    expect([x, y]).toEqual([7, 7]);
    expect(load).toHaveBeenCalledTimes(1);
    await expect(cache.getOrLoad('bad', async () => Promise.reject(new Error('down')))).rejects.toThrow(
      'down'
    );
    expect(cache.get('bad')).toBeUndefined();
  });

  it('rounds location keys to about 1 km', () => {
    expect(locationKey(28.66535, 77.43915)).toBe('28.67,77.44');
  });
});

describe('Open-Meteo clients', () => {
  it('parses current air and hourly PM2.5', async () => {
    const air = await fetchAir(28.67, 77.45, fakeFetch(openMeteoRoutes));
    expect(air.pm25).toBe(212.4);
    expect(air.hourly).toHaveLength(24);
    expect(air.hourly[14]).toEqual({ hour: 14, pm25: 90 });
  });

  it('falls back to the first hourly value and skips null hours', async () => {
    const body = {
      current: { ...airResponse.current, pm2_5: null },
      hourly: { time: ['2026-12-01T00:00', '2026-12-01T01:00'], pm2_5: [180, null] }
    };
    const air = await fetchAir(1, 2, fakeFetch({ 'https://air-quality-api': body }));
    expect(air.pm25).toBe(180);
    expect(air.hourly).toHaveLength(1);
  });

  it('throws UpstreamError on HTTP errors, bad shapes, network failure and missing data', async () => {
    await expect(
      fetchAir(1, 2, fakeFetch({ 'https://air': new Response('x', { status: 500 }) }))
    ).rejects.toThrow(UpstreamError);
    await expect(fetchAir(1, 2, fakeFetch({ 'https://air': { nope: true } }))).rejects.toThrow(UpstreamError);
    const offline = (async () => Promise.reject(new TypeError('offline'))) as typeof fetch;
    await expect(fetchAir(1, 2, offline)).rejects.toThrow(UpstreamError);
    const empty = { current: { ...airResponse.current, pm2_5: null }, hourly: { time: [], pm2_5: [] } };
    await expect(fetchAir(1, 2, fakeFetch({ 'https://air': empty }))).rejects.toThrow('No PM2.5');
  });

  it('parses current weather', async () => {
    const weather = await fetchWeather(
      28.67,
      77.45,
      fakeFetch({ 'https://api.open-meteo.com': weatherResponse })
    );
    expect(weather).toEqual({ tempC: 11.2, humidityPct: 78, windKmh: 3.4 });
  });
});

describe('getTodayAir', () => {
  it('fetches air and weather in parallel, summarises and caches', async () => {
    const fetchSpy = vi.fn(fakeFetch(openMeteoRoutes));
    const cache = new TtlCache<TodayAir>(60_000, 10);
    const caches = { fresh: cache, lastGood: new TtlCache<TodayAir>(60_000, 10) };
    const today = await getTodayAir(28.67, 77.45, fetchSpy as typeof fetch, caches);
    expect(today).toMatchObject({
      pm25: 212,
      band: 'very_poor',
      whoMultiple: 14,
      cigarettes: 10,
      severe: false,
      stuck: 'cold_calm'
    });
    expect(today.cleanest?.hour).toBe(14);
    await getTodayAir(28.671, 77.449, fetchSpy as typeof fetch, caches);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('flags a severe day', async () => {
    const severe = { ...airResponse, current: { ...airResponse.current, pm2_5: 320 } };
    const routes = { ...openMeteoRoutes, 'https://air-quality-api.open-meteo.com': severe };
    const today = await getTodayAir(1, 1, fakeFetch(routes), {
      fresh: new TtlCache<TodayAir>(1000, 2),
      lastGood: new TtlCache<TodayAir>(1000, 2)
    });
    expect(today.severe).toBe(true);
    expect(today.band).toBe('severe');
  });
});

describe('resilience', () => {
  it('retries once on 429 and succeeds', async () => {
    let calls = 0;
    const flaky = (async (input: RequestInfo | URL) => {
      calls += 1;
      if (calls === 1) return new Response('{}', { status: 429 });
      return fakeFetch(openMeteoRoutes)(input);
    }) as typeof fetch;
    const air = await fetchAir(1, 2, flaky);
    expect(air.pm25).toBe(212.4);
    expect(calls).toBe(2);
  });

  it('serves the last good reading when Open-Meteo fails, and fails when there is none', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let now = 0;
    const caches = {
      fresh: new TtlCache<TodayAir>(1000, 5, () => now),
      lastGood: new TtlCache<TodayAir>(60_000, 5, () => now)
    };
    const good = await getTodayAir(5, 5, fakeFetch(openMeteoRoutes), caches);
    now = 2000;
    const down = fakeFetch({
      'https://air': new Response('x', { status: 503 }),
      'https://api': new Response('x', { status: 503 })
    });
    expect(await getTodayAir(5, 5, down, caches)).toEqual(good);
    await expect(getTodayAir(6, 6, down, caches)).rejects.toThrow(UpstreamError);
  });
});

describe('searchPlaces', () => {
  it('returns up to 5 rounded Indian places and caches by query', async () => {
    const fetchSpy = vi.fn(fakeFetch(openMeteoRoutes));
    const cache = new TtlCache<Awaited<ReturnType<typeof searchPlaces>>>(60_000, 10);
    const hits = await searchPlaces('Ghaziabad', fetchSpy as typeof fetch, cache);
    expect(hits).toEqual([{ name: 'Ghaziabad', admin1: 'Uttar Pradesh', lat: 28.665, lon: 77.439 }]);
    await searchPlaces('  ghaziabad ', fetchSpy as typeof fetch, cache);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('countryCode=IN');
  });

  it('handles no results, errors and bad shapes', async () => {
    const cache = () => new TtlCache<Awaited<ReturnType<typeof searchPlaces>>>(1000, 5);
    expect(await searchPlaces('zzz', fakeFetch({ 'https://geocoding': {} }), cache())).toEqual([]);
    await expect(searchPlaces('x1', fakeFetch({}), cache())).rejects.toThrow(UpstreamError);
    await expect(
      searchPlaces('x2', fakeFetch({ 'https://geocoding': { results: 'no' } }), cache())
    ).rejects.toThrow(UpstreamError);
  });
});
