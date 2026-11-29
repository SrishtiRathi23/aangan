import * as v from 'valibot';
import { getTodayAir } from '#lib/air/today.ts';
import { LatLonQuery } from '#lib/schemas/api.ts';
import type { PageServerLoad } from './$types';

const PlaceName = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80));

/**
 * Today works without JavaScript: the place comes from the query string (`?lat=&lon=&place=`),
 * and the page is rendered on the server from live Open-Meteo data (cached 15 minutes).
 */
export const load: PageServerLoad = async ({ url, fetch }) => {
  const coords = v.safeParse(LatLonQuery, {
    lat: url.searchParams.get('lat') ?? '',
    lon: url.searchParams.get('lon') ?? ''
  });
  if (!coords.success) return { air: null, place: null, failed: false };
  const { lat, lon } = coords.output;
  const name = v.safeParse(PlaceName, url.searchParams.get('place') ?? '');
  const place = name.success ? name.output : `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
  try {
    return { air: await getTodayAir(lat, lon, fetch), place, failed: false };
  } catch {
    return { air: null, place, failed: true };
  }
};
