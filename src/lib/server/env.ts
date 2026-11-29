import * as v from 'valibot';

const AiEnvSchema = v.object({
  AI_MODE: v.optional(v.picklist(['on', 'off']), 'on'),
  GOOGLE_CLOUD_PROJECT: v.optional(v.pipe(v.string(), v.regex(/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/))),
  GOOGLE_CLOUD_LOCATION: v.optional(v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,30}$/)), 'global'),
  GEMINI_MODEL: v.optional(v.pipe(v.string(), v.regex(/^[a-z0-9.-]{3,60}$/)), 'gemini-3.5-flash'),
  GEMINI_FALLBACK_MODEL: v.optional(
    v.pipe(v.string(), v.regex(/^[a-z0-9.-]{3,60}$/)),
    'gemini-3.5-flash-lite'
  )
});

export interface AiConfig {
  /** `false` when AI is switched off or no project is configured: every feature then uses templates. */
  enabled: boolean;
  project: string;
  location: string;
  model: string;
  /** Tried once when the main model errors (quota, overload); empty to disable. */
  fallbackModel: string;
}

/**
 * Read and validate the Gemini (Vertex AI) settings from the environment.
 * There is no API key: Vertex AI authenticates with Application Default Credentials
 * (the Cloud Run service account in production). Invalid values switch AI off instead of crashing.
 */
export function readAiConfig(env: Record<string, string | undefined>): AiConfig {
  const blankToUndefined = Object.fromEntries(
    Object.entries(env).map(([key, value]) => [key, value === '' ? undefined : value])
  );
  const parsed = v.safeParse(AiEnvSchema, blankToUndefined);
  if (!parsed.success) {
    console.warn(
      JSON.stringify({ msg: 'ai_config_invalid', fields: parsed.issues.map((i) => i.path?.[0]?.key) })
    );
    return {
      enabled: false,
      project: '',
      location: 'global',
      model: 'gemini-3.5-flash',
      fallbackModel: ''
    };
  }
  const cfg = parsed.output;
  return {
    enabled: cfg.AI_MODE === 'on' && cfg.GOOGLE_CLOUD_PROJECT !== undefined,
    project: cfg.GOOGLE_CLOUD_PROJECT ?? '',
    location: cfg.GOOGLE_CLOUD_LOCATION,
    model: cfg.GEMINI_MODEL,
    fallbackModel: cfg.GEMINI_FALLBACK_MODEL === cfg.GEMINI_MODEL ? '' : cfg.GEMINI_FALLBACK_MODEL
  };
}
