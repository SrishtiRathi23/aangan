import { env } from '$env/dynamic/private';
import { readAiConfig } from '../env';
import { createVertexPort, type GenAiPort } from './port';

let cached: { port: GenAiPort | null } | undefined;

/**
 * The app-wide Gemini port, created lazily on first use from validated environment settings.
 * Returns `null` when AI is switched off, so callers go straight to their templates.
 */
export function getAiPort(): GenAiPort | null {
  if (!cached) {
    const cfg = readAiConfig(env);
    cached = { port: cfg.enabled ? createVertexPort(cfg) : null };
  }
  return cached.port;
}
