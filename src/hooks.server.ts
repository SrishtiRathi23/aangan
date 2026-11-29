import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { toLang } from '#lib/i18n/index.ts';
import { AppError, toHttpError } from '#lib/server/errors.ts';
import { limiterFor, limitGroupFor } from '#lib/server/rateLimit.ts';

/** Largest request body accepted, in bytes (also enforced by adapter-node via BODY_SIZE_LIMIT). */
export const MAX_BODY_BYTES = 4 * 1024;
const LANG_COOKIE = 'aangan_lang';
const ONE_YEAR_S = 60 * 60 * 24 * 365;

/** Headers added to every response. CSP itself comes from `kit.csp` (with per-request nonces). */
export const SECURITY_HEADERS: Record<string, string> = {
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'x-frame-options': 'DENY'
};

/** Reject oversized bodies early, before any parsing. */
function tooLarge(request: Request): boolean {
  const length = Number(request.headers.get('content-length') ?? '0');
  return Number.isFinite(length) && length > MAX_BODY_BYTES;
}

/** Language from `?lang=` (sets the cookie) or the cookie; English by default. */
function resolveLang(event: Parameters<Handle>[0]['event']): 'en' | 'hi' {
  const fromQuery = event.url.searchParams.get('lang');
  if (fromQuery === 'en' || fromQuery === 'hi') {
    event.cookies.set(LANG_COOKIE, fromQuery, {
      path: '/',
      maxAge: ONE_YEAR_S,
      sameSite: 'lax',
      httpOnly: false
    });
    return fromQuery;
  }
  return toLang(event.cookies.get(LANG_COOKIE));
}

/** Guard: body size and rate limit. Returns a response to short-circuit, or null to continue. */
function guard(event: Parameters<Handle>[0]['event']): Response | null {
  const { request, url } = event;
  if (request.method !== 'GET' && request.method !== 'HEAD' && tooLarge(request)) {
    return toHttpError(new AppError('too_large', 413, 'That request is too large.'));
  }
  const group = limitGroupFor(request.method, url.pathname, url.search);
  if (!group) return null;
  const decision = limiterFor(group).take(`${group}:${event.getClientAddress()}`);
  if (decision.ok) return null;
  return toHttpError(
    new AppError('rate_limited', 429, 'Too many requests. Please wait and try again.', decision.retryAfterS)
  );
}

export const handle: Handle = async ({ event, resolve }) => {
  const started = Date.now();
  const requestId = crypto.randomUUID();
  event.locals.requestId = requestId;
  event.locals.lang = resolveLang(event);
  const response =
    guard(event) ??
    (await resolve(event, {
      transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.lang)
    }));
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
  response.headers.set('x-request-id', requestId);
  // Logs carry route, method, status and timing only: no IPs, bodies, questions or home details.
  console.info(
    JSON.stringify({
      id: requestId,
      method: event.request.method,
      route: event.route.id ?? 'unmatched',
      status: response.status,
      ms: Date.now() - started
    })
  );
  return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
  // Framework errors (404 and friends) are expected; only unknown errors are logged.
  if (kind === 'framework') return { message: error.message };
  console.error(
    JSON.stringify({
      id: event.locals.requestId,
      route: event.route.id,
      msg: 'unhandled_error',
      name: error instanceof Error ? error.name : 'unknown'
    })
  );
  return { message: 'Something went wrong on our side.' };
};
