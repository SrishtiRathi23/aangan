import { describe, expect, it } from 'vitest';
import { readAiConfig } from './env';
import { AppError, badRequest, toHttpError } from './errors';
import { assertSameOrigin, readJson, readQuery } from './http';
import { LIMITS, limiterFor, limitGroupFor, RateLimiter } from './rateLimit';
import { LatLonQuery, MohallaRequest } from '#lib/schemas/api.ts';

describe('readAiConfig', () => {
  it('enables AI only with a project and AI_MODE on', () => {
    expect(readAiConfig({ GOOGLE_CLOUD_PROJECT: 'my-project-1' })).toEqual({
      enabled: true,
      project: 'my-project-1',
      location: 'global',
      model: 'gemini-3.5-flash',
      fallbackModel: 'gemini-3.5-flash-lite'
    });
    expect(readAiConfig({}).enabled).toBe(false);
    expect(readAiConfig({ GOOGLE_CLOUD_PROJECT: 'my-project-1', AI_MODE: 'off' }).enabled).toBe(false);
    expect(readAiConfig({ GOOGLE_CLOUD_PROJECT: '', GEMINI_MODEL: '' }).enabled).toBe(false);
  });

  it('switches AI off instead of crashing on invalid values', () => {
    expect(readAiConfig({ GOOGLE_CLOUD_PROJECT: 'BAD PROJECT', AI_MODE: 'on' }).enabled).toBe(false);
  });
});

describe('errors', () => {
  it('maps AppError to its status and hides unknown errors', async () => {
    const limited = toHttpError(new AppError('rate_limited', 429, 'Slow down', 30));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('30');
    const hidden = toHttpError(new Error('database password is hunter2'));
    expect(hidden.status).toBe(500);
    expect(JSON.stringify(await hidden.json())).not.toContain('hunter2');
    expect(badRequest().status).toBe(400);
  });
});

describe('http helpers', () => {
  const post = (body: string, origin?: string) =>
    new Request('https://aangan.test/api/x', {
      method: 'POST',
      body,
      headers: origin ? { origin } : {}
    });

  it('reads valid JSON and rejects invalid, malformed and oversized bodies', async () => {
    const ok = JSON.stringify({ issue: 'carpool', tone: 'firm', lang: 'en' });
    expect(await readJson(post(ok), MohallaRequest)).toEqual({ issue: 'carpool', tone: 'firm', lang: 'en' });
    await expect(readJson(post('{"issue":"x"}'), MohallaRequest)).rejects.toMatchObject({ status: 400 });
    await expect(readJson(post('{not json'), MohallaRequest)).rejects.toMatchObject({ status: 400 });
    await expect(readJson(post('x'.repeat(5000)), MohallaRequest)).rejects.toMatchObject({ status: 413 });
  });

  it('validates query strings', () => {
    expect(readQuery(new URL('https://a.test/?lat=1&lon=2'), LatLonQuery)).toEqual({ lat: 1, lon: 2 });
    expect(() => readQuery(new URL('https://a.test/?lat=x'), LatLonQuery)).toThrow(AppError);
  });

  it('refuses cross-site requests but allows same-origin and no-origin ones', () => {
    const url = new URL('https://aangan.test/api/poocho');
    expect(() => assertSameOrigin(post('{}', 'https://evil.example'), url)).toThrow(AppError);
    expect(() => assertSameOrigin(post('{}', 'https://aangan.test'), url)).not.toThrow();
    expect(() => assertSameOrigin(post('{}'), url)).not.toThrow();
  });
});

describe('RateLimiter (token bucket)', () => {
  it('allows the capacity, blocks the next request with Retry-After, then refills', () => {
    let now = 0;
    const limiter = new RateLimiter({ capacity: 3, windowMs: 60_000 }, () => now);
    expect([1, 2, 3].map(() => limiter.take('ip').ok)).toEqual([true, true, true]);
    const blocked = limiter.take('ip');
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterS).toBe(20);
    expect(limiter.take('other-ip').ok).toBe(true);
    now = 20_000;
    expect(limiter.take('ip').ok).toBe(true);
  });

  it('forgets the oldest keys beyond its cap', () => {
    const limiter = new RateLimiter({ capacity: 1, windowMs: 60_000 }, () => 0, 2);
    limiter.take('a');
    limiter.take('b');
    limiter.take('c');
    expect(limiter.take('a').ok).toBe(true);
  });

  it('maps routes to limit groups', () => {
    expect(limitGroupFor('POST', '/api/poocho', '')).toBe('poocho');
    expect(limitGroupFor('GET', '/api/places', '?q=ab')).toBe('places');
    expect(limitGroupFor('GET', '/api/air', '')).toBe('air');
    expect(limitGroupFor('POST', '/mohalla', '?/draft')).toBe('ai_action');
    expect(limitGroupFor('POST', '/home', '?/explain')).toBe('ai_action');
    expect(limitGroupFor('GET', '/today', '')).toBeNull();
    expect(limiterFor('poocho')).toBe(limiterFor('poocho'));
    expect(LIMITS.poocho.capacity).toBe(20);
  });
});
