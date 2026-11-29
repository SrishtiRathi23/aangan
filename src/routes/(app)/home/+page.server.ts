import { fail, type Actions } from '@sveltejs/kit';
import * as v from 'valibot';
import { getTodayAir } from '#lib/air/today.ts';
import { ExplainRequest } from '#lib/schemas/api.ts';
import { explainHome } from '#lib/server/ai/explain.ts';
import { buildHomeModel } from '#lib/server/ai/homeContext.ts';
import { getAiPort } from '#lib/server/ai/runtime.ts';

export const actions: Actions = {
  /**
   * "Explain my home": the server recomputes every number from the profile and its own outdoor
   * data (it never trusts numbers from the browser), then asks Gemini to word them.
   */
  explain: async ({ request, fetch }) => {
    const form = await request.formData();
    const raw = form.get('payload');
    let data: unknown = null;
    try {
      data = typeof raw === 'string' ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }
    const parsed = v.safeParse(ExplainRequest, data);
    if (!parsed.success) return fail(400, { message: 'invalid' as const });
    const { home, fixIds, lang } = parsed.output;
    try {
      const air = await getTodayAir(home.place.lat, home.place.lon, fetch);
      const result = await explainHome(buildHomeModel(home, air), fixIds, lang, { port: getAiPort() });
      return { explanation: result.explanation, source: result.source };
    } catch {
      return fail(502, { message: 'upstream' as const });
    }
  }
};
