import { json, type RequestHandler } from '@sveltejs/kit';
import { UpstreamError } from '#lib/air/openMeteo.ts';
import { searchPlaces } from '#lib/air/places.ts';
import { PlacesQuery } from '#lib/schemas/api.ts';
import { AppError, toHttpError } from '#lib/server/errors.ts';
import { readQuery } from '#lib/server/http.ts';

/** GET /api/places?q= : up to 5 Indian places for the setup search (cached 24 h server-side). */
export const GET: RequestHandler = async ({ url, fetch }) => {
  try {
    const { q } = readQuery(url, PlacesQuery);
    const places = await searchPlaces(q, fetch);
    return json(places, { headers: { 'cache-control': 'public, max-age=86400' } });
  } catch (error) {
    if (error instanceof UpstreamError) {
      return toHttpError(new AppError('upstream', 502, 'Place search is not responding. Please try again.'));
    }
    return toHttpError(error);
  }
};
