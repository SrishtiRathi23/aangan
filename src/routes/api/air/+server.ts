import { json, type RequestHandler } from '@sveltejs/kit';
import { UpstreamError } from '#lib/air/openMeteo.ts';
import { getTodayAir } from '#lib/air/today.ts';
import { LatLonQuery } from '#lib/schemas/api.ts';
import { AppError, toHttpError } from '#lib/server/errors.ts';
import { readQuery } from '#lib/server/http.ts';

/** GET /api/air?lat=&lon= : today's outdoor air for the home model (cached 15 min server-side). */
export const GET: RequestHandler = async ({ url, fetch }) => {
  try {
    const { lat, lon } = readQuery(url, LatLonQuery);
    const air = await getTodayAir(lat, lon, fetch);
    return json(air, { headers: { 'cache-control': 'private, max-age=300' } });
  } catch (error) {
    if (error instanceof UpstreamError) {
      return toHttpError(
        new AppError('upstream', 502, 'The air data service is not responding. Please try again.')
      );
    }
    return toHttpError(error);
  }
};
