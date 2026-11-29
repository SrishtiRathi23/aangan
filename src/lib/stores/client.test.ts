import * as v from 'valibot';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { askPoocho } from '#lib/poocho/client.ts';
import { sampleHome } from '#lib/test/fixtures.ts';
import { clearStored, readStored, STORAGE_KEYS, writeStored } from './storage';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('storage (localStorage wrapped in try/catch)', () => {
  it('round-trips validated values and clears every key', () => {
    vi.stubGlobal('localStorage', new MemoryStorage());
    expect(writeStored(STORAGE_KEYS.fixes, ['a'])).toBe(true);
    expect(readStored(STORAGE_KEYS.fixes, v.array(v.string()))).toEqual(['a']);
    expect(readStored(STORAGE_KEYS.fixes, v.number())).toBeNull();
    clearStored();
    expect(readStored(STORAGE_KEYS.fixes, v.array(v.string()))).toBeNull();
  });

  it('survives corrupt data, blocked storage and a missing localStorage', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEYS.home, '{not json');
    vi.stubGlobal('localStorage', store);
    expect(readStored(STORAGE_KEYS.home, v.object({}))).toBeNull();
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      }
    });
    expect(readStored(STORAGE_KEYS.home, v.object({}))).toBeNull();
    expect(writeStored(STORAGE_KEYS.home, {})).toBe(false);
    expect(() => clearStored()).not.toThrow();
    vi.stubGlobal('localStorage', undefined);
    expect(writeStored(STORAGE_KEYS.home, {})).toBe(false);
  });
});

describe('askPoocho', () => {
  const input = { question: 'Which room first?', home: sampleHome(), fixIds: [], lang: 'en' as const };

  it('streams chunks to the callback', async () => {
    const chunks: string[] = [];
    const fetchFn = (async () => new Response('Kitchen first.')) as unknown as typeof fetch;
    expect(await askPoocho(input, (c) => chunks.push(c), fetchFn)).toEqual({ ok: true });
    expect(chunks.join('')).toBe('Kitchen first.');
  });

  it('reports rate limits, server errors and network failures', async () => {
    const limited = (async () =>
      new Response('{}', { status: 429, headers: { 'retry-after': '30' } })) as unknown as typeof fetch;
    expect(await askPoocho(input, () => {}, limited)).toEqual({ ok: false, retryAfterS: 30 });
    const broken = (async () => new Response('{}', { status: 500 })) as unknown as typeof fetch;
    expect(await askPoocho(input, () => {}, broken)).toEqual({ ok: false });
    const offline = (async () => Promise.reject(new TypeError('offline'))) as unknown as typeof fetch;
    expect(await askPoocho(input, () => {}, offline)).toEqual({ ok: false });
  });
});
