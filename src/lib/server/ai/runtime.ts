import { readAiConfig } from '../env';
import { createVertexPort, type GenAiPort } from './port';

let cached: { port: GenAiPort | null } | undefined;

/**
 * The app-wide Gemini port, created lazily on first use from validated environment settings
 * (read from the server process only; this module lives under `src/lib/server`, so it never ships to the browser).
 * Returns `null` when AI is switched off, so callers go straight to their templates.
 */
export function getAiPort(): GenAiPort | null {
  if (!cached) {
    const cfg = readAiConfig(process.env);
    cached = { port: cfg.enabled ? createVertexPort(cfg) : null };
  }
  return cached.port;
}
