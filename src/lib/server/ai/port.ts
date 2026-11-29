import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  ThinkingLevel,
  type Content,
  type FunctionDeclaration,
  type GenerateContentConfig
} from '@google/genai';
import type { AiConfig } from '../env';

/** Every Gemini call is cut off after this long; the caller then uses its template fallback. */
export const AI_TIMEOUT_MS = 15_000;

/** Block harmful content at low thresholds: answers are for families, including children and elders. */
export const SAFETY_SETTINGS = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE }));

export interface GenerateRequest {
  system: string;
  contents: Content[];
  /** When set, Gemini must answer with JSON matching this JSON Schema. */
  jsonSchema?: Record<string, unknown>;
  /** When set, Gemini may call these functions instead of answering. */
  tools?: FunctionDeclaration[];
  /** `none` forces a text answer even though tools are declared (used for the final Poocho turn). */
  toolMode?: 'auto' | 'none';
  temperature: number;
  maxOutputTokens: number;
}

export interface FunctionCallOut {
  name: string;
  args: Record<string, unknown>;
}

export interface GenerateResult {
  text: string;
  functionCalls: FunctionCallOut[];
  /** The model's turn exactly as returned (kept so tool rounds can send it back unchanged). */
  content: Content | null;
}

/**
 * The narrow slice of Gemini the app uses. Production wires it to Vertex AI; tests inject a fake,
 * so no test ever calls the network.
 */
export interface GenAiPort {
  generate(req: GenerateRequest, signal: AbortSignal): Promise<GenerateResult>;
  stream(req: GenerateRequest, signal: AbortSignal): AsyncIterable<string>;
}

/** Map our request to the SDK config: safety, low thinking, JSON or tools. */
export function toSdkConfig(req: GenerateRequest, signal: AbortSignal): GenerateContentConfig {
  return {
    systemInstruction: req.system,
    temperature: req.temperature,
    maxOutputTokens: req.maxOutputTokens,
    safetySettings: SAFETY_SETTINGS,
    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
    abortSignal: signal,
    ...(req.jsonSchema ? { responseMimeType: 'application/json', responseJsonSchema: req.jsonSchema } : {}),
    ...(req.tools
      ? {
          tools: [{ functionDeclarations: req.tools }],
          toolConfig: {
            functionCallingConfig: {
              mode: req.toolMode === 'none' ? FunctionCallingConfigMode.NONE : FunctionCallingConfigMode.AUTO
            }
          }
        }
      : {})
  };
}

/**
 * Run `call` with the main model; if it fails (quota, overload) and time remains, try the fallback model once.
 */
export async function withModelFallback<T>(
  models: readonly string[],
  signal: AbortSignal,
  call: (model: string) => Promise<T>
): Promise<T> {
  let lastError: unknown = new Error('no model configured');
  for (const model of models) {
    if (signal.aborted) break;
    try {
      return await call(model);
    } catch (error) {
      lastError = error;
      console.warn(
        JSON.stringify({ msg: 'ai_model_error', model, reason: (error as Error).message?.slice(0, 120) })
      );
    }
  }
  throw lastError;
}

/** Gemini on Vertex AI, authenticated with Application Default Credentials (no API key). */
export function createVertexPort(cfg: AiConfig): GenAiPort {
  const ai = new GoogleGenAI({ vertexai: true, project: cfg.project, location: cfg.location });
  const models = [cfg.model, cfg.fallbackModel].filter(Boolean);
  return {
    async generate(req, signal) {
      const res = await withModelFallback(models, signal, (model) =>
        ai.models.generateContent({ model, contents: req.contents, config: toSdkConfig(req, signal) })
      );
      const calls = (res.functionCalls ?? []).map((c) => ({ name: c.name ?? '', args: c.args ?? {} }));
      return { text: res.text ?? '', functionCalls: calls, content: res.candidates?.[0]?.content ?? null };
    },
    async *stream(req, signal) {
      const chunks = await withModelFallback(models, signal, (model) =>
        ai.models.generateContentStream({ model, contents: req.contents, config: toSdkConfig(req, signal) })
      );
      for await (const chunk of chunks) {
        if (chunk.text) yield chunk.text;
      }
    }
  };
}

/** Run `task` with an AbortSignal that fires after `ms`; rejects on timeout. */
export async function withTimeout<T>(
  task: (signal: AbortSignal) => Promise<T>,
  ms = AI_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('ai_timeout')), ms);
  try {
    return await Promise.race([
      task(controller.signal),
      new Promise<never>((_, reject) =>
        controller.signal.addEventListener('abort', () => reject(new Error('ai_timeout')), { once: true })
      )
    ]);
  } finally {
    clearTimeout(timer);
  }
}
