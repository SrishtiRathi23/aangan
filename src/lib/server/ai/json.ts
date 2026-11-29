import { createHash } from 'node:crypto';
import * as v from 'valibot';
import { TtlCache } from '#lib/air/cache.ts';
import type { GenAiPort, GenerateRequest } from './port';
import { withTimeout } from './port';

const THIRTY_MINUTES = 30 * 60 * 1000;

/** SHA-256 of any JSON-serialisable input, used as a cache key (no raw profile data in keys). */
export function hashKey(input: unknown): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

/** Results of successful Gemini JSON calls, cached for 30 minutes by input hash. */
export const aiResultCache = new TtlCache<unknown>(THIRTY_MINUTES, 300);

export interface JsonCallDeps {
  port: GenAiPort | null;
  cache?: TtlCache<unknown>;
  timeoutMs?: number;
}

/**
 * Ask Gemini for JSON, validate it against a Valibot schema, and cache the valid result.
 * Returns `null` (never throws) when AI is off, the call fails or times out, or the JSON is invalid,
 * so every caller can fall back to its template.
 */
export async function generateValidJson<S extends v.GenericSchema>(
  schema: S,
  req: GenerateRequest,
  cacheKeyInput: unknown,
  deps: JsonCallDeps
): Promise<v.InferOutput<S> | null> {
  if (!deps.port) return null;
  const port = deps.port;
  const cache = deps.cache ?? aiResultCache;
  const key = hashKey(cacheKeyInput);
  const hit = cache.get(key);
  if (hit !== undefined) return hit as v.InferOutput<S>;
  try {
    const result = await withTimeout((signal) => port.generate(req, signal), deps.timeoutMs);
    const parsed = v.safeParse(schema, JSON.parse(result.text));
    if (!parsed.success) return null;
    cache.set(key, parsed.output);
    return parsed.output;
  } catch (error) {
    console.warn(
      JSON.stringify({ msg: 'ai_json_fallback', reason: error instanceof Error ? error.message : 'unknown' })
    );
    return null;
  }
}
