import type { RequestEvent } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeFetch, fakePort, openMeteoRoutes, sampleHome } from '#lib/test/fixtures.ts';
import type { GenAiPort } from '#lib/server/ai/port.ts';

const ai = vi.hoisted(() => ({ port: null as GenAiPort | null }));
vi.mock('#lib/server/ai/runtime.ts', () => ({ getAiPort: () => ai.port }));

const { GET: airGet } = await import('./api/air/+server');
const { GET: placesGet } = await import('./api/places/+server');
const { POST: poochoPost } = await import('./api/poocho/+server');
const { actions: homeActions } = await import('./(app)/home/+page.server');
const { actions: mohallaActions } = await import('./(app)/mohalla/+page.server');
const { handle } = await import('../hooks.server');

const ORIGIN = 'https://aangan.test';
let n = 0;

/** Minimal RequestEvent for calling handlers directly. A fresh lat/lon per call avoids shared caches. */
function event(path: string, init: RequestInit = {}, fetchFn: typeof fetch = fakeFetch(openMeteoRoutes)) {
  const url = new URL(path, ORIGIN);
  return {
    url,
    request: new Request(url, init),
    fetch: fetchFn,
    locals: { requestId: 'test', lang: 'en' },
    cookies: { get: () => undefined, set: vi.fn() },
    route: { id: url.pathname },
    getClientAddress: () => `10.0.0.${(n += 1)}`
  } as unknown as RequestEvent;
}

const down = fakeFetch({});
const formPost = (fields: Record<string, string>) => ({ method: 'POST', body: new URLSearchParams(fields) });

beforeEach(() => {
  ai.port = null;
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('GET /api/air', () => {
  it('returns today’s air, 400 for bad coordinates, 502 when Open-Meteo is down', async () => {
    const ok = await airGet(event('/api/air?lat=12.97&lon=77.59'));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ pm25: 212, band: 'very_poor' });
    expect((await airGet(event('/api/air?lat=abc&lon=1'))).status).toBe(400);
    expect((await airGet(event('/api/air?lat=13.5&lon=80.1', {}, down))).status).toBe(502);
  });
});

describe('GET /api/places', () => {
  it('returns places, 400 for unsafe input, 502 when search is down', async () => {
    const ok = await placesGet(event('/api/places?q=Ghaziabad'));
    expect(await ok.json()).toEqual([
      { name: 'Ghaziabad', admin1: 'Uttar Pradesh', lat: 28.665, lon: 77.439 }
    ]);
    expect((await placesGet(event('/api/places?q=%3Cscript%3E'))).status).toBe(400);
    expect((await placesGet(event('/api/places?q=Nowhereville', {}, down))).status).toBe(502);
  });
});

describe('POST /api/poocho', () => {
  const body = (over = {}) =>
    JSON.stringify({ question: 'Which room first?', home: sampleHome(), fixIds: [], lang: 'en', ...over });
  const post = (payload: string, headers: Record<string, string> = {}) =>
    event('/api/poocho', { method: 'POST', body: payload, headers: { origin: ORIGIN, ...headers } });

  it('streams a Gemini answer', async () => {
    ai.port = fakePort([{ text: 'Start with the bedroom.' }]);
    const res = await poochoPost(post(body()));
    expect(res.headers.get('x-answer-source')).toBe('gemini');
    expect(await res.text()).toBe('Start with the bedroom.');
  });

  it('falls back to the model when Gemini times out or errors', async () => {
    ai.port = fakePort([new Error('ai_timeout')]);
    const res = await poochoPost(post(body()));
    expect(res.headers.get('x-answer-source')).toBe('template');
    expect(await res.text()).toContain('home model');
  });

  it('rejects cross-site, invalid and oversized requests', async () => {
    expect((await poochoPost(post(body(), { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await poochoPost(post(body({ question: 'x' })))).status).toBe(400);
    expect(
      (await poochoPost(post(body({ question: 'y'.repeat(380), fixIds: Array(60).fill('z'.repeat(48)) }))))
        .status
    ).toBe(413);
  });

  it('still answers when the air service is down', async () => {
    const elsewhere = body({ home: sampleHome({ place: { name: 'Elsewhere', lat: 11.11, lon: 79.91 } }) });
    const res = await poochoPost(
      event('/api/poocho', { method: 'POST', body: elsewhere, headers: { origin: ORIGIN } }, down)
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('112');
  });
});

describe('form actions', () => {
  it('home ?/explain recomputes numbers server-side and falls back to templates', async () => {
    const payload = JSON.stringify({ home: sampleHome(), fixIds: ['coilToNet:bedroom-1'], lang: 'en' });
    const result = (await homeActions.explain!(event('/home?/explain', formPost({ payload })))) as Record<
      string,
      unknown
    >;
    expect(result.source).toBe('template');
    expect(result.explanation).toMatchObject({ headline: expect.stringContaining('Whole home') });
  });

  it('home ?/explain rejects bad payloads and reports upstream failure', async () => {
    const bad = await homeActions.explain!(event('/home?/explain', formPost({ payload: '{nope' })));
    expect(bad).toMatchObject({ status: 400 });
    const payload = JSON.stringify({
      home: sampleHome({ place: { name: 'X', lat: 10.1, lon: 76.2 } }),
      fixIds: [],
      lang: 'en'
    });
    const failed = await homeActions.explain!(event('/home?/explain', formPost({ payload }), down));
    expect(failed).toMatchObject({ status: 502 });
  });

  it('mohalla ?/draft returns a draft and 400 for unknown issues', async () => {
    const ok = (await mohallaActions.draft!(
      event('/mohalla?/draft', formPost({ issue: 'leaf_burning', tone: 'firm', lang: 'en' }))
    )) as {
      draft: { checklist: string[]; source: string };
    };
    expect(ok.draft.checklist).toHaveLength(5);
    expect(ok.draft.source).toBe('template');
    const bad = await mohallaActions.draft!(
      event('/mohalla?/draft', formPost({ issue: 'arson', tone: 'firm', lang: 'en' }))
    );
    expect(bad).toMatchObject({ status: 400 });
  });
});

describe('hooks.server handle', () => {
  const resolve = vi.fn(async () => new Response('<html lang="%lang%"></html>'));

  it('adds security headers and a request id', async () => {
    const res = await handle({ event: event('/today'), resolve });
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('strict-transport-security')).toContain('max-age');
    expect(res.headers.get('permissions-policy')).toContain('geolocation=(self)');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-request-id')).toBeTruthy();
  });

  it('rejects bodies over 4 KB with 413', async () => {
    const big = event('/api/poocho', {
      method: 'POST',
      body: 'x'.repeat(5000),
      headers: { 'content-length': '5000' }
    });
    expect((await handle({ event: big, resolve })).status).toBe(413);
  });

  it('rate limits per client with 429 and Retry-After', async () => {
    const same = () => {
      const e = event('/api/places?q=Agra');
      (e as unknown as { getClientAddress: () => string }).getClientAddress = () => '203.0.113.9';
      return e;
    };
    const statuses = [];
    for (let i = 0; i < 31; i += 1) statuses.push((await handle({ event: same(), resolve })).status);
    const last = await handle({ event: same(), resolve });
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(last.status).toBe(429);
    expect(Number(last.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('sets the language cookie from ?lang=', async () => {
    const e = event('/today?lang=hi');
    await handle({ event: e, resolve });
    expect(e.locals.lang).toBe('hi');
    expect(e.cookies.set).toHaveBeenCalled();
  });
});
