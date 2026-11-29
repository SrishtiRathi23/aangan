import { translator } from '#lib/i18n/index.ts';
import { ExplanationSchema, type AiSource, type Explanation } from '#lib/schemas/ai.ts';
import type { Lang } from '#lib/schemas/home.ts';
import type { HomeImpact } from '#lib/model/impact.ts';
import { householdSummary, impactWith, type HomeModel } from './homeContext';
import { generateValidJson, type JsonCallDeps } from './json';
import { buildExplainTurn, EXPLAIN_JSON_SCHEMA, EXPLAIN_SYSTEM } from './prompts';

export interface ExplainResult {
  impact: HomeImpact;
  explanation: Explanation;
  source: AiSource;
}

/** Plain explanation built from the model's numbers alone. */
export function templateExplanation(impact: HomeImpact, fixCount: number, lang: Lang): Explanation {
  const t = translator(lang);
  const headline =
    fixCount > 0
      ? t('home.total', { before: impact.home.before, after: impact.home.after, n: fixCount })
      : t('home.totalNone', { pm: impact.home.before });
  const rooms = impact.rooms.map((r) => ({
    roomId: r.id,
    text:
      r.after < r.before
        ? `${t(`room.${r.type}` as const)}: ${t('fix.effect', { before: r.before, after: r.after, drop: r.before - r.after })}.`
        : `${t(`room.${r.type}` as const)}: ${t('sheet.now', { pm: r.before })}.`
  }));
  return { headline, rooms };
}

/**
 * Explain the home's before/after numbers for this household. The numbers come from the tested
 * model; Gemini only words them. Room ids it returns that do not exist are dropped.
 */
export async function explainHome(
  model: HomeModel,
  fixIds: readonly string[],
  lang: Lang,
  deps: JsonCallDeps
): Promise<ExplainResult> {
  const impact = impactWith(model, fixIds);
  const payload = {
    lang,
    outdoor: { pm25: model.air.pm25, band: model.air.band, stuck: model.air.stuck },
    household: householdSummary(model.home),
    home: impact.home,
    rooms: impact.rooms.map((r) => ({ roomId: r.id, type: r.type, before: r.before, after: r.after })),
    fixes: fixIds.map((id) => id.split(':')[0])
  };
  const ai = await generateValidJson(
    ExplanationSchema,
    {
      system: EXPLAIN_SYSTEM,
      contents: [{ role: 'user', parts: [{ text: buildExplainTurn(payload) }] }],
      jsonSchema: EXPLAIN_JSON_SCHEMA,
      temperature: 0.5,
      maxOutputTokens: 900
    },
    { kind: 'explain', payload },
    deps
  );
  if (!ai)
    return { impact, explanation: templateExplanation(impact, fixIds.length, lang), source: 'template' };
  const known = new Set(impact.rooms.map((r) => r.id));
  return {
    impact,
    explanation: { headline: ai.headline, rooms: ai.rooms.filter((r) => known.has(r.roomId)) },
    source: 'gemini'
  };
}
