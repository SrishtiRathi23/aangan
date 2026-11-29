import { describe, expect, it } from 'vitest';
import { translator } from '#lib/i18n/index.ts';
import { GEO_OPTIONS, geoMessageKey, geoProblem } from './geolocation.ts';

describe('geolocation problems', () => {
  it.each([
    [1, 'blocked'],
    [2, 'unavailable'],
    [3, 'timeout'],
    [undefined, 'unavailable'],
    [99, 'unavailable']
  ] as const)('error code %s → %s', (code, problem) => expect(geoProblem(code)).toBe(problem));

  it('tells the user what to do next, in English and Hindi', () => {
    const en = translator('en');
    const hi = translator('hi');
    expect(en(geoMessageKey('blocked'))).toContain('address bar');
    expect(en(geoMessageKey('unavailable'))).toContain('Settings › Privacy & security › Location');
    expect(en(geoMessageKey('timeout'))).toContain('Try again');
    expect(en(geoMessageKey('unsupported'))).toContain("can't share your location");
    expect(hi(geoMessageKey('blocked'))).toContain('एड्रेस बार');
  });

  it('waits 15 seconds and accepts a fix up to 10 minutes old', () => {
    expect(GEO_OPTIONS).toEqual({ timeout: 15_000, maximumAge: 600_000, enableHighAccuracy: false });
  });
});
