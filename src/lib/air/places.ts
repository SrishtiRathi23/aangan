import * as v from 'valibot';
import { TtlCache } from './cache';
import { UpstreamError, type FetchFn } from './openMeteo';

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const ONE_DAY = 24 * 60 * 60 * 1000;
const MAX_RESULTS = 5;

const GeocodeResponse = v.object({
  results: v.optional(
    v.array(
      v.object({
        name: v.string(),
        admin1: v.optional(v.string()),
        latitude: v.number(),
        longitude: v.number()
      })
    ),
    []
  )
});

export interface PlaceHit {
  name: string;
  admin1: string;
  lat: number;
  lon: number;
}

const sharedCache = new TtlCache<PlaceHit[]>(ONE_DAY, 500);

/**
 * Indian places matching a search string, from the Open-Meteo Geocoding API (max 5, cached 24 h).
 * Coordinates are rounded to 3 decimals (about 100 m); that is all the air model needs.
 */
export function searchPlaces(
  query: string,
  fetchFn: FetchFn,
  cache: TtlCache<PlaceHit[]> = sharedCache
): Promise<PlaceHit[]> {
  const q = query.trim().toLowerCase();
  return cache.getOrLoad(q, async () => {
    const params = new URLSearchParams({
      name: q,
      count: String(MAX_RESULTS),
      language: 'en',
      countryCode: 'IN'
    });
    const response = await fetchFn(`${GEOCODE_URL}?${params}`, { signal: AbortSignal.timeout(5_000) }).catch(
      () => null
    );
    if (!response?.ok) throw new UpstreamError('Place search is unavailable.');
    const parsed = v.safeParse(GeocodeResponse, await response.json().catch(() => null));
    if (!parsed.success) throw new UpstreamError('Place search returned an unexpected shape.');
    return parsed.output.results.slice(0, MAX_RESULTS).map((r) => ({
      name: r.name,
      admin1: r.admin1 ?? '',
      lat: Math.round(r.latitude * 1000) / 1000,
      lon: Math.round(r.longitude * 1000) / 1000
    }));
  });
}
