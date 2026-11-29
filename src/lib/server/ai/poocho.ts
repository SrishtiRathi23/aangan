import type { Content, Part } from '@google/genai';
import { hourLabel, translator } from '#lib/i18n/index.ts';
import { roomName } from '#lib/plan/names.ts';
import { rankFixes } from '#lib/fixes/rank.ts';
import type { AiSource } from '#lib/schemas/ai.ts';
import type { Lang } from '#lib/schemas/home.ts';
import { availableFixes } from '#lib/fixes/catalogue.ts';
import { householdSummary, impactWith, type HomeModel } from './homeContext';
import { AI_TIMEOUT_MS, withTimeout, type GenAiPort, type GenerateRequest } from './port';
import { buildPoochoTurn, POOCHO_SYSTEM } from './prompts';
import { POOCHO_TOOLS, runTool } from './tools';

/** Server-side cap on a streamed answer. */
export const ANSWER_MAX_CHARS = 1_200;
const MAX_TOOL_CALLS = 4;

export interface PoochoArgs {
  question: string;
  model: HomeModel | null;
  fixIds: readonly string[];
  lang: Lang;
}

/** Context Gemini sees: the home as data (ids, types, model numbers), never free text from the user. */
export function poochoContext(model: HomeModel | null, fixIds: readonly string[], lang: Lang = 'en') {
  if (!model) return { home: 'not set up' };
  const impact = impactWith(model, fixIds);
  const fixes = availableFixes(model.baseline, model.ctx);
  const t = translator(lang);
  return {
    place: model.home.place.name,
    outdoor: { pm25: model.air.pm25, band: model.air.band, stuck: model.air.stuck },
    household: householdSummary(model.home),
    home: impact.home,
    tickedFixes: fixIds,
    rooms: impact.rooms.map((r) => ({
      roomId: r.id,
      name: roomName(r, model.home.rooms, t),
      type: r.type,
      pm25Now: r.after,
      fixIds: fixes.filter((f) => f.roomId === r.id).map((f) => f.id)
    }))
  };
}

/** Deterministic answer used whenever Gemini is unavailable: the model's own top fixes. */
export function fallbackAnswer(model: HomeModel | null, lang: Lang): string {
  const t = translator(lang);
  if (!model) return t('poocho.fallbackGeneric');
  const top = rankFixes(model.baseline, model.ctx, model.home.people).slice(0, 3);
  if (top.length === 0) return t('poocho.fallbackGeneric');
  const hour = model.ctx.cleanest ? hourLabel(model.ctx.cleanest.hour, lang) : '';
  const lines = top.map((f) =>
    t('poocho.fallbackFix', {
      fix: t(`fix.${f.kind}` as const, { hour }),
      room: t(`room.${f.roomType}` as const),
      before: f.before,
      after: f.after
    })
  );
  return [t('poocho.fallbackIntro'), ...lines].join('\n');
}

/**
 * Turn an async text source into a byte stream capped at ANSWER_MAX_CHARS. If the source yields nothing
 * (empty answer, error or timeout mid-stream), the fallback is awaited and sent instead.
 */
export function cappedStream(
  source: AsyncIterable<string>,
  fallback: () => string | Promise<string>
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      let sent = 0;
      try {
        for await (const chunk of source) {
          const piece = chunk.slice(0, ANSWER_MAX_CHARS - sent);
          if (piece) controller.enqueue(encoder.encode(piece));
          sent += piece.length;
          if (sent >= ANSWER_MAX_CHARS) break;
        }
      } catch {
        // Timeout or upstream error mid-stream: keep what was sent, fall back only if nothing was.
      }
      if (sent === 0) controller.enqueue(encoder.encode((await fallback()).slice(0, ANSWER_MAX_CHARS)));
      controller.close();
    }
  });
}

async function* once(text: string): AsyncIterable<string> {
  yield text;
}

/** Run the requested tools and build the function-response turn. */
function toolTurn(calls: Array<{ name: string; args: Record<string, unknown> }>, args: PoochoArgs): Content {
  const parts: Part[] = calls.slice(0, MAX_TOOL_CALLS).map((call) => ({
    functionResponse: {
      name: call.name,
      response: args.model
        ? runTool(call.name, call.args, args.model, args.fixIds)
        : { error: 'home not set up' }
    }
  }));
  return { role: 'user', parts };
}

/**
 * When the streamed final answer comes back empty, ask once more without streaming; only if that also
 * fails does the user get the model-only fallback.
 */
async function rescue(port: GenAiPort, req: GenerateRequest, fallback: () => string): Promise<string> {
  console.warn(JSON.stringify({ msg: 'poocho_empty_stream' }));
  try {
    const retry = await withTimeout((signal) => port.generate(req, signal));
    return retry.text.trim() || fallback();
  } catch {
    return fallback();
  }
}

/**
 * Answer a Poocho question. Round 1 lets Gemini call the model tools (simulate_fixes, room_status,
 * today_air); round 2 streams the final answer with tools disabled. Any failure falls back to the
 * model's own top fixes, so the user always gets numbers from tested code.
 */
export async function answerPoocho(
  args: PoochoArgs,
  port: GenAiPort | null
): Promise<{ stream: ReadableStream<Uint8Array>; source: AiSource }> {
  const fallback = () => fallbackAnswer(args.model, args.lang);
  if (!port) return { stream: cappedStream(once(fallback()), fallback), source: 'template' };
  const turn = buildPoochoTurn(args.question, poochoContext(args.model, args.fixIds, args.lang), args.lang);
  const contents: Content[] = [{ role: 'user', parts: [{ text: turn }] }];
  const base: GenerateRequest = {
    system: POOCHO_SYSTEM,
    contents,
    tools: args.model ? POOCHO_TOOLS : undefined,
    temperature: 0.4,
    maxOutputTokens: 700
  };
  try {
    const first = await withTimeout((signal) => port.generate(base, signal));
    if (first.functionCalls.length === 0 || !first.content) {
      return { stream: cappedStream(once(first.text), fallback), source: first.text ? 'gemini' : 'template' };
    }
    contents.push(first.content, toolTurn(first.functionCalls, args));
    const finalTurn: GenerateRequest = { ...base, contents, toolMode: 'none' };
    const controller = new AbortController();
    setTimeout(() => controller.abort(), AI_TIMEOUT_MS).unref?.();
    const final = port.stream(finalTurn, controller.signal);
    return { stream: cappedStream(final, () => rescue(port, finalTurn, fallback)), source: 'gemini' };
  } catch (error) {
    console.warn(
      JSON.stringify({ msg: 'poocho_fallback', reason: error instanceof Error ? error.message : 'unknown' })
    );
    return { stream: cappedStream(once(fallback()), fallback), source: 'template' };
  }
}
