import { fail, type Actions } from '@sveltejs/kit';
import * as v from 'valibot';
import { MohallaRequest } from '#lib/schemas/api.ts';
import { draftMohalla } from '#lib/server/ai/mohalla.ts';
import { getAiPort } from '#lib/server/ai/runtime.ts';
import type { PageServerLoad } from './$types';

/** Pre-select the message language from the UI language. */
export const load: PageServerLoad = ({ locals }) => ({ defaultLang: locals.lang });

export const actions: Actions = {
  /**
   * Draft a community message. A plain HTML form action, so it works with JavaScript switched off.
   * Unknown form fields are ignored; invalid values return 400 without echoing input.
   */
  draft: async ({ request }) => {
    const form = await request.formData();
    const parsed = v.safeParse(MohallaRequest, {
      issue: form.get('issue'),
      tone: form.get('tone'),
      lang: form.get('lang')
    });
    if (!parsed.success) return fail(400, { invalid: true as const });
    const draft = await draftMohalla(parsed.output, { port: getAiPort() });
    return { draft, input: parsed.output };
  }
};
