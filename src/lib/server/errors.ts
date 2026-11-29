import { json } from '@sveltejs/kit';

export type ErrorCode =
  'bad_request' | 'too_large' | 'rate_limited' | 'upstream' | 'not_allowed' | 'internal';

/** An error that is safe to show to the user: a code, an HTTP status and a plain message. */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: ErrorCode,
    readonly status: number,
    message: string,
    readonly retryAfterS?: number
  ) {
    super(message);
  }
}

/** Generic 400 that never echoes the invalid input back. */
export const badRequest = () =>
  new AppError('bad_request', 400, 'That request was not valid. Please check and try again.');

/**
 * Turn any thrown value into a JSON response. Unknown errors become a generic 500 so stack traces
 * and internal messages never reach the browser.
 */
export function toHttpError(error: unknown): Response {
  const appError =
    error instanceof AppError
      ? error
      : new AppError('internal', 500, 'Something went wrong on our side. Please try again.');
  const headers: Record<string, string> = {};
  if (appError.retryAfterS !== undefined) headers['retry-after'] = String(appError.retryAfterS);
  return json(
    { error: { code: appError.code, message: appError.message } },
    { status: appError.status, headers }
  );
}
