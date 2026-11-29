import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { sampleHome } from '#lib/test/fixtures.ts';
import { ExplanationSchema, MohallaDraftSchema } from './ai';
import { LatLonQuery, MohallaRequest, PlacesQuery, PoochoRequest } from './api';
import { HomeSchema, parseHome } from './home';

describe('HomeSchema', () => {
  it('accepts a valid home and strips unknown keys', () => {
    const parsed = parseHome({ ...sampleHome(), hacker: '<script>' });
    expect(parsed).not.toBeNull();
    expect(parsed).not.toHaveProperty('hacker');
  });

  it('rejects duplicate room ids, a purifier in a missing room, and out-of-range values', () => {
    const home = sampleHome();
    expect(parseHome({ ...home, rooms: [home.rooms[0], home.rooms[0]] })).toBeNull();
    expect(parseHome({ ...home, habits: { ...home.habits, purifierRoomId: 'ghost-1' } })).toBeNull();
    expect(parseHome({ ...home, people: { ...home.people, adults: 0 } })).toBeNull();
    expect(parseHome({ ...home, rooms: [] })).toBeNull();
    expect(parseHome({ ...home, rooms: [{ ...home.rooms[0], id: 'Kitchen 1!' }] })).toBeNull();
    expect(parseHome('not a home')).toBeNull();
  });

  it('caps rooms at 8', () => {
    const home = sampleHome();
    const rooms = Array.from({ length: 9 }, (_, i) => ({ ...home.rooms[1]!, id: `living-${i + 1}` }));
    expect(v.safeParse(HomeSchema, { ...home, rooms }).success).toBe(false);
  });
});

describe('API schemas', () => {
  it('parses lat/lon query strings and rejects junk', () => {
    expect(v.parse(LatLonQuery, { lat: '28.67', lon: '-77.4' })).toEqual({ lat: 28.67, lon: -77.4 });
    expect(v.safeParse(LatLonQuery, { lat: '91', lon: '0' }).success).toBe(false);
    expect(v.safeParse(LatLonQuery, { lat: '1e3', lon: '0' }).success).toBe(false);
    expect(v.safeParse(LatLonQuery, { lat: '', lon: '0' }).success).toBe(false);
  });

  it('allows place names in any script but no symbols', () => {
    expect(v.safeParse(PlacesQuery, { q: 'Ghaziabad' }).success).toBe(true);
    expect(v.safeParse(PlacesQuery, { q: 'ग़ाज़ियाबाद' }).success).toBe(true);
    expect(v.safeParse(PlacesQuery, { q: "St. Mary's, Pune" }).success).toBe(true);
    expect(v.safeParse(PlacesQuery, { q: 'a' }).success).toBe(false);
    expect(v.safeParse(PlacesQuery, { q: '<script>' }).success).toBe(false);
  });

  it('validates Poocho and Mohalla requests', () => {
    const ok = { question: 'What if we stop the coil?', home: sampleHome(), fixIds: [], lang: 'en' };
    expect(v.safeParse(PoochoRequest, ok).success).toBe(true);
    expect(v.safeParse(PoochoRequest, { ...ok, home: null }).success).toBe(true);
    expect(v.safeParse(PoochoRequest, { ...ok, question: 'hi' }).success).toBe(false);
    expect(v.safeParse(PoochoRequest, { ...ok, question: 'x'.repeat(401) }).success).toBe(false);
    expect(v.safeParse(PoochoRequest, { ...ok, lang: 'fr' }).success).toBe(false);
    expect(v.safeParse(MohallaRequest, { issue: 'leaf_burning', tone: 'polite', lang: 'hi' }).success).toBe(
      true
    );
    expect(v.safeParse(MohallaRequest, { issue: 'arson', tone: 'polite', lang: 'hi' }).success).toBe(false);
  });

  it('validates Gemini output shapes', () => {
    expect(v.safeParse(ExplanationSchema, { headline: 'Cleaner rooms tonight', rooms: [] }).success).toBe(
      true
    );
    expect(v.safeParse(ExplanationSchema, { headline: 'x', rooms: [] }).success).toBe(false);
    const draft = {
      whatsapp: 'x'.repeat(30),
      noticeTitle: 'Title',
      noticeBody: 'y'.repeat(30),
      checklist: ['aaa', 'bbb', 'ccc', 'ddd', 'eee']
    };
    expect(v.safeParse(MohallaDraftSchema, draft).success).toBe(true);
    expect(v.safeParse(MohallaDraftSchema, { ...draft, checklist: ['aaa'] }).success).toBe(false);
    expect(v.safeParse(MohallaDraftSchema, { ...draft, whatsapp: 'x'.repeat(601) }).success).toBe(false);
  });
});
