import type { RequestHandler } from '@sveltejs/kit';
import { getTodayAir } from '$lib/air/today';
import { PoochoRequest } from '$lib/schemas/api';
import { toHttpError } from '$lib/server/errors';
import { assertSameOrigin, readJson } from '$lib/server/http';
import { buildHomeModel, type HomeModel } from '$lib/server/ai/homeContext';
import { answerPoocho } from '$lib/server/ai/poocho';
import { getAiPort } from '$lib/server/ai/runtime';

/** Build the home model when a home was sent and its air can be fetched; otherwise answer without it. */
async function modelFor(home: HomeModel['home'] | null, fetchFn: typeof fetch): Promise<HomeModel | null> {
  if (!home) return null;
  try {
    return buildHomeModel(home, await getTodayAir(home.place.lat, home.place.lon, fetchFn));
  } catch {
    return null;
  }
}

/**
 * POST /api/poocho : streams a plain-text answer (max 1,200 characters).
 * The home profile is used for this one answer and never stored or logged.
 */
export const POST: RequestHandler = async ({ request, url, fetch }) => {
  try {
    assertSameOrigin(request, url);
    const input = await readJson(request, PoochoRequest);
    const model = await modelFor(input.home, fetch);
    const { stream, source } = await answerPoocho(
      { question: input.question, model, fixIds: input.fixIds, lang: input.lang },
      getAiPort()
    );
    return new Response(stream, {
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
        'x-answer-source': source
      }
    });
  } catch (error) {
    return toHttpError(error);
  }
};
