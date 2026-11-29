import type { MohallaInput } from '#lib/schemas/api.ts';
import { MohallaDraftSchema, type AiSource, type MohallaDraft } from '#lib/schemas/ai.ts';
import { generateValidJson, type JsonCallDeps } from './json';
import { buildMohallaTurn, MOHALLA_JSON_SCHEMA, MOHALLA_SYSTEM } from './prompts';
import { MOHALLA_EN, MOHALLA_HI } from './templates';

const WHATSAPP_MAX = 600;

/** Template draft for an issue, tone and language (used whenever Gemini is unavailable). */
export function templateDraft(input: MohallaInput): MohallaDraft {
  const copy = input.lang === 'hi' ? MOHALLA_HI : MOHALLA_EN;
  const issue = copy.issues[input.issue];
  const whatsapp = `${copy.opening[input.tone]}\n\n${issue.ask}\n\n${copy.closing}`.slice(0, WHATSAPP_MAX);
  return { whatsapp, noticeTitle: issue.title, noticeBody: issue.body, checklist: [...issue.checklist] };
}

/**
 * Draft a community message, notice and 5-item checklist with Gemini (structured JSON output),
 * falling back to hand-written templates on any failure.
 */
export async function draftMohalla(
  input: MohallaInput,
  deps: JsonCallDeps
): Promise<MohallaDraft & { source: AiSource }> {
  const draft = await generateValidJson(
    MohallaDraftSchema,
    {
      system: MOHALLA_SYSTEM,
      contents: [{ role: 'user', parts: [{ text: buildMohallaTurn(input) }] }],
      jsonSchema: MOHALLA_JSON_SCHEMA,
      temperature: 0.5,
      maxOutputTokens: 900
    },
    { kind: 'mohalla', ...input },
    deps
  );
  return draft ? { ...draft, source: 'gemini' } : { ...templateDraft(input), source: 'template' };
}
