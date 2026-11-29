import { hourLabel, translator } from '#lib/i18n/index.ts';
import { ExplanationSchema, type AiSource, type Explanation } from '#lib/schemas/ai.ts';
import type { Lang } from '#lib/schemas/home.ts';
import type { HomeImpact } from '#lib/model/impact.ts';
import { parseFixId, type FixKind } from '#lib/fixes/catalogue.ts';
import { rankFixes } from '#lib/fixes/rank.ts';
import { roomName } from '#lib/plan/names.ts';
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
 * Per-room facts for Gemini: the room's name, numbers, the fixes actually ticked there (as plain labels)
 * and the single best fix still open, so the explanation can only talk about real, model-backed actions.
 */
export function roomFacts(model: HomeModel, impact: HomeImpact, fixIds: readonly string[], lang: Lang) {
  const t = translator(lang);
  const hour = model.ctx.cleanest ? hourLabel(model.ctx.cleanest.hour, lang) : '';
  const label = (kind: FixKind) => t(`fix.${kind}` as const, { hour });
  const ticked = fixIds.map(parseFixId).filter((f) => f !== null);
  const ranked = rankFixes(model.baseline, model.ctx, model.home.people);
  return impact.rooms.map((r) => {
    const here = ticked.filter((f) => f.roomId === r.id);
    const next = ranked.find((f) => f.roomId === r.id && !here.some((h) => h.kind === f.kind));
    return {
      roomId: r.id,
      name: roomName(r, model.home.rooms, t),
      before: r.before,
      after: r.after,
      fixesTicked: here.map((f) => label(f.kind)),
      bestNextFix: next ? { fix: label(next.kind), after: next.after } : null
    };
  });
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
    rooms: roomFacts(model, impact, fixIds, lang)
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
