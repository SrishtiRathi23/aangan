/**
 * Token-bucket rate limiter, one bucket per (client IP, route group).
 *
 * Limits are per Cloud Run instance (in memory). That is enough to stop a single browser or
 * script from burning the Gemini quota; a multi-instance deployment would move the buckets to
 * a shared store such as Memorystore (Redis).
 */
export interface Limit {
  /** Requests allowed in a full window. */
  capacity: number;
  /** Window length in milliseconds; the bucket refills evenly across it. */
  windowMs: number;
}

export interface Decision {
  ok: boolean;
  /** Seconds until one more request is allowed (0 when ok). */
  retryAfterS: number;
}

export class RateLimiter {
  readonly #buckets = new Map<string, { tokens: number; updated: number }>();

  constructor(
    private readonly limit: Limit,
    private readonly now: () => number = Date.now,
    private readonly maxKeys = 10_000
  ) {}

  /** Take one token for `key`. */
  take(key: string): Decision {
    const time = this.now();
    const refillPerMs = this.limit.capacity / this.limit.windowMs;
    const bucket = this.#buckets.get(key) ?? { tokens: this.limit.capacity, updated: time };
    const tokens = Math.min(this.limit.capacity, bucket.tokens + (time - bucket.updated) * refillPerMs);
    if (tokens < 1) {
      this.#remember(key, { tokens, updated: time });
      return { ok: false, retryAfterS: Math.max(1, Math.ceil((1 - tokens) / refillPerMs / 1000)) };
    }
    this.#remember(key, { tokens: tokens - 1, updated: time });
    return { ok: true, retryAfterS: 0 };
  }

  #remember(key: string, bucket: { tokens: number; updated: number }) {
    this.#buckets.delete(key);
    if (this.#buckets.size >= this.maxKeys) {
      const oldest = this.#buckets.keys().next().value;
      if (oldest !== undefined) this.#buckets.delete(oldest);
    }
    this.#buckets.set(key, bucket);
  }
}

const MINUTE = 60_000;

/** Route groups and their limits (from the PRD). */
export const LIMITS = {
  poocho: { capacity: 20, windowMs: 10 * MINUTE },
  ai_action: { capacity: 10, windowMs: 10 * MINUTE },
  places: { capacity: 30, windowMs: MINUTE },
  air: { capacity: 60, windowMs: MINUTE }
} as const satisfies Record<string, Limit>;

export type LimitGroup = keyof typeof LIMITS;

/** Which limit group a request falls in, or `null` when it is not rate limited. */
export function limitGroupFor(method: string, pathname: string, search: string): LimitGroup | null {
  if (pathname === '/api/poocho') return 'poocho';
  if (pathname === '/api/places') return 'places';
  if (pathname === '/api/air') return 'air';
  if (method === 'POST' && (search.includes('/explain') || search.includes('/draft'))) return 'ai_action';
  return null;
}

const limiters = new Map<LimitGroup, RateLimiter>();

/** Shared limiter for a group, created on first use. */
export function limiterFor(group: LimitGroup): RateLimiter {
  let limiter = limiters.get(group);
  if (!limiter) {
    limiter = new RateLimiter(LIMITS[group]);
    limiters.set(group, limiter);
  }
  return limiter;
}
