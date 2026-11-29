import * as v from 'valibot';
import { AppError, badRequest } from './errors';

const MAX_BODY_BYTES = 4 * 1024;

/**
 * Read a JSON body (max 4 KB, measured on the actual bytes, not just the header) and validate it.
 * Throws AppError 413 / 400 with a generic message.
 */
export async function readJson<S extends v.GenericSchema>(
  request: Request,
  schema: S
): Promise<v.InferOutput<S>> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new AppError('too_large', 413, 'That request is too large.');
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw badRequest();
  }
  const parsed = v.safeParse(schema, data);
  if (!parsed.success) throw badRequest();
  return parsed.output;
}

/** Validate URL search params against a schema of string fields. Throws AppError 400. */
export function readQuery<S extends v.GenericSchema>(url: URL, schema: S): v.InferOutput<S> {
  const parsed = v.safeParse(schema, Object.fromEntries(url.searchParams));
  if (!parsed.success) throw badRequest();
  return parsed.output;
}

/**
 * Same-origin check for JSON endpoints (SvelteKit's CSRF check covers form posts only).
 * A request with an Origin header from another site is refused with 403.
 */
export function assertSameOrigin(request: Request, url: URL): void {
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== url.origin) {
    throw new AppError('not_allowed', 403, 'Cross-site requests are not allowed.');
  }
}
