import { describe, expect, it } from 'vitest';
import { AIR_CHANGES, BUSY_HOUR_SHARE, DIY_FILTER_CADR, SOURCE_UG_PER_H } from '#lib/model/constants.ts';
import { buildRoomStates, evaluateRooms } from '#lib/model/home.ts';
import { sampleAir, sampleHome } from '#lib/test/fixtures.ts';
import { applyFixes, availableFixes, fixCost, fixId, parseFixId, type FixContext } from './catalogue';
import { needsExtraCare, rankFixes } from './rank';
import { challengeCo2, challengeStreak, commuteSaving, listSwaps, weeklyKm } from './swaps';

const air = sampleAir();
const ctx: FixContext = { cleanest: air.cleanest, purifierCadr: null };
const baseline = () => buildRoomStates(sampleHome(), { pm25Now: air.pm25, cleanest: air.cleanest });
const pmOf = (states: ReturnType<typeof baseline>, id: string) =>
  evaluateRooms(states).find((r) => r.id === id)?.pm25;

describe('fix ids', () => {
  it('round-trips and rejects unknown kinds', () => {
    expect(fixId('coilToNet', 'bedroom-1')).toBe('coilToNet:bedroom-1');
    expect(parseFixId('coilToNet:bedroom-1')).toEqual({ kind: 'coilToNet', roomId: 'bedroom-1' });
    expect(parseFixId('dance:bedroom-1')).toBeNull();
    expect(parseFixId('coilToNet')).toBeNull();
    expect(fixCost('runExhaust')).toBe('free');
  });
});

describe('fix transforms', () => {
  it('runExhaust adds exhaust air changes in the kitchen', () => {
    const after = applyFixes(baseline(), ['runExhaust:kitchen-1'], ctx);
    expect(after.find((r) => r.id === 'kitchen-1')?.airChanges).toBe(
      AIR_CHANGES.shut + AIR_CHANGES.exhaustBoost
    );
    expect(pmOf(after, 'kitchen-1')).toBeLessThan(pmOf(baseline(), 'kitchen-1') ?? 0);
  });

  it('openKitchenWindow applies only when there is no exhaust', () => {
    const home = sampleHome();
    home.rooms[0] = { id: 'kitchen-1', type: 'kitchen', sizeM2: 8, hasWindow: true, hasExhaust: false };
    const states = buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest });
    const ids = availableFixes(states, ctx).map((f) => f.id);
    expect(ids).toContain('openKitchenWindow:kitchen-1');
    expect(ids).not.toContain('runExhaust:kitchen-1');
    expect(applyFixes(states, ['openKitchenWindow:kitchen-1'], ctx)[0]?.airChanges).toBe(
      AIR_CHANGES.windowOpen
    );
  });

  it('source fixes remove or replace the source', () => {
    const after = applyFixes(
      baseline(),
      ['skipIncense:puja-1', 'coilToNet:bedroom-1', 'wetMop:living-1'],
      ctx
    );
    const byId = Object.fromEntries(after.map((r) => [r.id, r]));
    expect(byId['puja-1']?.sources.incense).toBeUndefined();
    expect(byId['bedroom-1']?.sources.mosquitoCoil).toBeUndefined();
    expect(byId['living-1']?.sources.dryBroom).toBeUndefined();
    expect(byId['living-1']?.sources.wetMop).toBe(SOURCE_UG_PER_H.wetMop * BUSY_HOUR_SHARE.wetMop);
  });

  it('noSmoking and skipCandles remove those sources', () => {
    const home = sampleHome();
    home.habits = { ...home.habits, smokingIndoors: true, candles: true };
    const states = buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest });
    const after = applyFixes(states, ['noSmoking:living-1', 'skipCandles:living-1'], ctx);
    expect(after.find((r) => r.id === 'living-1')?.sources).not.toHaveProperty('cigarette');
    expect(after.find((r) => r.id === 'living-1')?.sources).not.toHaveProperty('candles');
  });

  it('purifierHere moves an owned purifier; diyFilter only without one', () => {
    const home = sampleHome();
    home.habits = { ...home.habits, purifierRoomId: 'living-1' };
    const states = buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest });
    const owned: FixContext = { ...ctx, purifierCadr: 250 };
    const moved = applyFixes(states, ['purifierHere:bedroom-1'], owned);
    expect(moved.find((r) => r.id === 'bedroom-1')?.cadrM3PerH).toBe(250);
    expect(moved.find((r) => r.id === 'living-1')?.cadrM3PerH).toBe(0);
    expect(availableFixes(states, owned).some((f) => f.kind === 'diyFilter')).toBe(false);
    const diy = applyFixes(baseline(), ['diyFilter:bedroom-1'], ctx);
    expect(diy.find((r) => r.id === 'bedroom-1')?.cadrM3PerH).toBe(DIY_FILTER_CADR);
  });

  it('sealGaps lowers infiltration; airCleanHour uses the cleanest hour air', () => {
    const sealed = applyFixes(baseline(), ['sealGaps:living-1'], ctx);
    expect(sealed.find((r) => r.id === 'living-1')?.airChanges).toBe(AIR_CHANGES.sealedGaps);
    const aired = applyFixes(baseline(), ['sealGaps:living-1', 'airCleanHour:living-1'], ctx);
    const living = aired.find((r) => r.id === 'living-1');
    expect(living?.airChanges).toBe(AIR_CHANGES.windowOpen);
    expect(living?.outdoorPm25).toBe(air.cleanest?.pm25);
  });

  it('airCleanHour is not offered when airing is not worth it', () => {
    const flat: FixContext = {
      purifierCadr: null,
      cleanest: { hour: 14, pm25: 200, dayMedian: 200, worthAiring: false }
    };
    expect(availableFixes(baseline(), flat).some((f) => f.kind === 'airCleanHour')).toBe(false);
  });

  it('is order-independent and ignores unknown, missing-room and inapplicable ids', () => {
    const a = applyFixes(baseline(), ['coilToNet:bedroom-1', 'runExhaust:kitchen-1'], ctx);
    const b = applyFixes(
      baseline(),
      ['runExhaust:kitchen-1', 'coilToNet:bedroom-1', 'bogus', 'coilToNet:ghost-9', 'runExhaust:living-1'],
      ctx
    );
    expect(evaluateRooms(a)).toEqual(evaluateRooms(b));
  });
});

describe('rankFixes', () => {
  it('puts kitchen and bedroom fixes first for a sensitive household, source control before cleaning', () => {
    const ranked = rankFixes(baseline(), ctx, sampleHome().people);
    const firstOther = ranked.findIndex((f) => f.roomType !== 'kitchen' && f.roomType !== 'bedroom');
    const lastPriority = ranked.map((f) => f.roomType).lastIndexOf('bedroom');
    expect(firstOther).toBeGreaterThan(lastPriority);
    expect(ranked[0]?.kind).toBe('coilToNet');
    expect(ranked.every((f) => f.after < f.before)).toBe(true);
  });

  it('ranks purely by effect when nobody needs extra care', () => {
    const people = { adults: 2, children: 0, elders: 0, pets: false, sensitiveMember: false };
    expect(needsExtraCare(people)).toBe(false);
    const ranked = rankFixes(baseline(), ctx, people);
    const cleaning = new Set(['purifierHere', 'diyFilter', 'sealGaps', 'airCleanHour']);
    const firstCleaning = ranked.findIndex((f) => cleaning.has(f.kind));
    const lastSource = ranked.map((f) => cleaning.has(f.kind)).lastIndexOf(false);
    expect(lastSource).toBeLessThan(firstCleaning);
    const sourceDrops = ranked.slice(0, firstCleaning).map((f) => f.before - f.after);
    expect(sourceDrops).toEqual([...sourceDrops].sort((a, b) => b - a));
  });
});

describe('swaps', () => {
  const home = sampleHome();

  it('computes commute CO2 savings from the weekly distance', () => {
    expect(weeklyKm(home)).toBe(140);
    expect(commuteSaving(140, 'car', 'metro')).toBe(19.6);
    const swaps = listSwaps(home);
    expect(swaps.find((s) => s.id === 'car_to_metro')?.co2KgPerWeek).toBe(19.6);
    expect(swaps.find((s) => s.id === 'car_to_carpool')?.co2KgPerWeek).toBe(15.9);
    expect(swaps.find((s) => s.id === 'bundle_errands')?.co2KgPerWeek).toBe(1.7);
  });

  it('only lists swaps that fit the household', () => {
    const ids = listSwaps(home).map((s) => s.id);
    expect(ids).toEqual(
      expect.arrayContaining(['coil_to_net', 'incense_festivals_only', 'broom_to_mop', 'leaves_to_compost'])
    );
    expect(ids).not.toContain('two_wheeler_to_metro');
    expect(ids).not.toContain('smoky_fuel_to_lpg');
    const rider = sampleHome({ travel: { mode: 'two_wheeler', kmPerDay: 10, daysPerWeek: 6 } });
    rider.habits = { ...rider.habits, cookingFuel: 'biomass', mosquitoCoil: false };
    const riderIds = listSwaps(rider).map((s) => s.id);
    expect(riderIds).toContain('two_wheeler_to_metro');
    expect(riderIds).toContain('smoky_fuel_to_lpg');
    expect(riderIds).not.toContain('coil_to_net');
    expect(listSwaps(rider).find((s) => s.id === 'bundle_errands')?.co2KgPerWeek).toBe(0.5);
  });

  it('adds up challenge CO2 per ticked day and counts the streak', () => {
    const swaps = listSwaps(home).slice(0, 3);
    const ticks = [
      [true, true, true, false, false, false, false],
      [true, true, false, false, false, false, false],
      [true, true, true, true, true, true, true]
    ];
    expect(challengeCo2(swaps, ticks)).toBe(14.6);
    expect(challengeStreak(ticks)).toBe(2);
    expect(challengeStreak([])).toBe(0);
  });
});
