import { describe, expect, it } from 'vitest';
import { sampleAir, sampleHome } from '#lib/test/fixtures.ts';
import { bandFor, bandRanges, bandUsesLightText } from './bands';
import { AIR_CHANGES, BUSY_HOUR_SHARE, CHIMNEY_CAPTURE, SOURCE_UG_PER_H } from './constants';
import { buildRoomStates, evaluateRooms, homeAverage } from './home';
import { cleanestHour, median } from './hours';
import { compareStates, percentDrop } from './impact';
import { indoorPm25, roomVolume, totalSource, volumeWeightedAverage, type RoomAir } from './indoor';
import { stuckReason } from './stagnation';

const room = (over: Partial<RoomAir> = {}): RoomAir => ({
  outdoorPm25: 200,
  airChanges: 0.5,
  volumeM3: 29,
  sources: {},
  cadrM3PerH: 0,
  ...over
});

describe('indoorPm25 (steady-state mass balance)', () => {
  it('outdoor air only: P·a·Cout / (a + k)', () => {
    expect(indoorPm25(room())).toBe(114); // 80 / 0.7
  });

  it('adds an indoor source divided by volume', () => {
    expect(indoorPm25(room({ sources: { cooking: 5000 } }))).toBe(361); // (80 + 172.4) / 0.7
  });

  it('a purifier divides by CADR / V', () => {
    expect(indoorPm25(room({ cadrM3PerH: 250 }))).toBe(9); // 80 / (0.7 + 8.62)
  });

  it('opening a window lets more outdoor air in when there is no source', () => {
    expect(indoorPm25(room({ airChanges: 3 }))).toBe(150); // 480 / 3.2
  });

  it('opening a window dilutes an indoor source', () => {
    const shut = indoorPm25(room({ sources: { incense: 15000 } }));
    const open = indoorPm25(room({ airChanges: 3, sources: { incense: 15000 } }));
    expect(open).toBeLessThan(shut);
  });

  it('clamps extreme and negative inputs', () => {
    expect(indoorPm25(room({ sources: { cooking: 1e9 } }))).toBe(3000);
    expect(indoorPm25(room({ outdoorPm25: -50 }))).toBe(0);
    expect(indoorPm25(room({ volumeM3: 0, outdoorPm25: 0 }))).toBe(0);
  });

  it('helpers: volume, total source, weighted average', () => {
    expect(roomVolume(10)).toBeCloseTo(29);
    expect(totalSource({ cooking: 100, incense: 50 })).toBe(150);
    expect(volumeWeightedAverage([])).toBe(0);
    expect(
      volumeWeightedAverage([
        { volumeM3: 10, pm25: 100 },
        { volumeM3: 30, pm25: 200 }
      ])
    ).toBe(175);
  });
});

describe('bands', () => {
  it.each([
    [0, 'good'],
    [30, 'good'],
    [31, 'satisfactory'],
    [60, 'satisfactory'],
    [61, 'moderate'],
    [90, 'moderate'],
    [91, 'poor'],
    [120, 'poor'],
    [121, 'very_poor'],
    [250, 'very_poor'],
    [251, 'severe']
  ])('%i µg/m³ is %s', (pm, band) => expect(bandFor(pm)).toBe(band));

  it('lists ranges for the legend and picks light text on dark fills', () => {
    const ranges = bandRanges();
    expect(ranges[0]).toEqual({ band: 'good', from: 0, to: 30 });
    expect(ranges.at(-1)).toEqual({ band: 'severe', from: 251, to: null });
    expect(bandUsesLightText('severe')).toBe(true);
    expect(bandUsesLightText('good')).toBe(false);
  });
});

describe('stuckReason', () => {
  it.each([
    [{ windKmh: 15, tempC: 10, humidityPct: 90 }, 'windy'],
    [{ windKmh: 3, tempC: 11, humidityPct: 60 }, 'cold_calm'],
    [{ windKmh: 8, tempC: 12, humidityPct: 90 }, 'damp_haze'],
    [{ windKmh: 4, tempC: 22, humidityPct: 50 }, 'calm'],
    [{ windKmh: 8, tempC: 22, humidityPct: 50 }, 'mixed']
  ] as const)('%o → %s', (weather, reason) => expect(stuckReason(weather)).toBe(reason));
});

describe('hours', () => {
  it('median of odd, even and empty lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBe(0);
  });

  it('finds the cleanest waking hour and whether airing is worth it', () => {
    const c = sampleAir().cleanest;
    expect(c).toEqual({ hour: 14, pm25: 90, dayMedian: 221, worthAiring: true });
  });

  it('says not worth airing on a flat day, and null with no daytime data', () => {
    const flat = Array.from({ length: 24 }, (_, hour) => ({ hour, pm25: 200 }));
    expect(cleanestHour(flat)?.worthAiring).toBe(false);
    expect(cleanestHour([{ hour: 2, pm25: 100 }])).toBeNull();
  });
});

describe('buildRoomStates', () => {
  const air = sampleAir();
  const outdoor = { pm25Now: air.pm25, cleanest: air.cleanest };

  it('puts each habit in the right room, averaged over the busy hour', () => {
    const states = buildRoomStates(sampleHome(), outdoor);
    const byId = Object.fromEntries(states.map((s) => [s.id, s]));
    expect(byId['kitchen-1']?.sources.cooking).toBe(SOURCE_UG_PER_H.gasCooking);
    expect(byId['puja-1']?.sources.incense).toBe(SOURCE_UG_PER_H.incense * BUSY_HOUR_SHARE.incense);
    expect(byId['bedroom-1']?.sources.mosquitoCoil).toBe(SOURCE_UG_PER_H.mosquitoCoil);
    expect(byId['living-1']?.sources.dryBroom).toBe(SOURCE_UG_PER_H.dryBroom * BUSY_HOUR_SHARE.dryBroom);
    expect(byId['living-1']?.airChanges).toBe(AIR_CHANGES.shut);
  });

  it('falls back to the living room for incense and coil, applies chimney capture and the purifier', () => {
    const home = sampleHome({
      rooms: [
        { id: 'kitchen-1', type: 'kitchen', sizeM2: 8, hasWindow: true, hasExhaust: false },
        { id: 'living-1', type: 'living', sizeM2: 18, hasWindow: true, hasExhaust: false },
        { id: 'balcony-1', type: 'balcony', sizeM2: 6, hasWindow: true, hasExhaust: false }
      ]
    });
    home.habits = {
      ...home.habits,
      chimney: true,
      smokingIndoors: true,
      candles: true,
      purifierRoomId: 'living-1'
    };
    const [kitchen, living, balcony] = buildRoomStates(home, outdoor);
    expect(kitchen?.sources.cooking).toBeCloseTo(SOURCE_UG_PER_H.gasCooking * (1 - CHIMNEY_CAPTURE));
    expect(living?.sources).toMatchObject({
      incense: 7500,
      mosquitoCoil: 20000,
      cigarette: 2500,
      candles: 2000
    });
    expect(living?.cadrM3PerH).toBe(250);
    expect(balcony?.airChanges).toBe(AIR_CHANGES.balcony);
    expect(balcony?.sources.dryBroom).toBeUndefined();
  });

  it('evaluates rooms and the volume-weighted home average', () => {
    const states = buildRoomStates(sampleHome(), outdoor);
    const rooms = evaluateRooms(states);
    expect(rooms.map((r) => r.id)).toEqual(['kitchen-1', 'living-1', 'bedroom-1', 'puja-1']);
    expect(homeAverage(states)).toBe(volumeWeightedAverage(rooms));
  });
});

describe('impact', () => {
  it('percentDrop is whole-number and safe at zero', () => {
    expect(percentDrop(200, 130)).toBe(35);
    expect(percentDrop(0, 10)).toBe(0);
    expect(percentDrop(100, 120)).toBe(-20);
  });

  it('compares two states room by room and for the home', () => {
    const air = sampleAir();
    const before = buildRoomStates(sampleHome(), { pm25Now: air.pm25, cleanest: air.cleanest });
    const after = before.map((s) => (s.id === 'bedroom-1' ? { ...s, sources: {} } : s));
    const impact = compareStates(before, after);
    const bedroom = impact.rooms.find((r) => r.id === 'bedroom-1');
    expect(bedroom && bedroom.after < bedroom.before).toBe(true);
    expect(impact.rooms.find((r) => r.id === 'kitchen-1')?.pct).toBe(0);
    expect(impact.home.after).toBeLessThan(impact.home.before);
  });
});
