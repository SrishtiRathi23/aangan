import type { MessageKey } from '#lib/i18n/en.ts';

/** Options for "Use my location": wait up to 15 s, accept a fix up to 10 minutes old, no GPS needed. */
export const GEO_OPTIONS: PositionOptions = {
  timeout: 15_000,
  maximumAge: 600_000,
  enableHighAccuracy: false
};

/** Why "Use my location" did not work. */
export type GeoProblem = 'unsupported' | 'blocked' | 'unavailable' | 'timeout';

/**
 * Map a GeolocationPositionError code to the problem the user can act on:
 * 1 PERMISSION_DENIED → blocked for this site; 2 POSITION_UNAVAILABLE → the device could not find itself
 * (on Windows, usually Location turned off in Settings); 3 TIMEOUT → took too long.
 * Anything else is treated as "unavailable".
 */
export function geoProblem(code: number | undefined): GeoProblem {
  if (code === 1) return 'blocked';
  if (code === 3) return 'timeout';
  return 'unavailable';
}

const MESSAGES: Record<GeoProblem, MessageKey> = {
  unsupported: 'place.geoUnsupported',
  blocked: 'place.geoBlocked',
  unavailable: 'place.geoUnavailable',
  timeout: 'place.geoTimeout'
};

/** The message key that tells the user what went wrong and what to do next. */
export function geoMessageKey(problem: GeoProblem): MessageKey {
  return MESSAGES[problem];
}
