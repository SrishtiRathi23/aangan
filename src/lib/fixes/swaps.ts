import { CARPOOL_SIZE, CO2_KG_PER_KM, ERRAND_KM_SAVED_PER_WEEK } from '#lib/model/constants.ts';
import type { HomeProfile } from '#lib/schemas/home.ts';

export const SWAP_IDS = [
  'car_to_metro',
  'car_to_carpool',
  'two_wheeler_to_metro',
  'bundle_errands',
  'coil_to_net',
  'incense_festivals_only',
  'smoky_fuel_to_lpg',
  'broom_to_mop',
  'leaves_to_compost'
] as const;

export type SwapId = (typeof SWAP_IDS)[number];
export type Effort = 'easy' | 'medium';

export interface Swap {
  id: SwapId;
  effort: Effort;
  /** Tailpipe CO2 avoided per week, kg, one decimal. `null` when the gain is in smoke, not CO2. */
  co2KgPerWeek: number | null;
  /** Main gain is less PM2.5 in your own home (true) or on your street (false). */
  indoorGain: boolean;
}

/** Weekly passenger-km of the family commute. */
export function weeklyKm(home: HomeProfile): number {
  return home.travel.kmPerDay * home.travel.daysPerWeek;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** CO2 saved per week by moving the weekly commute from one mode to another, kg. */
export function commuteSaving(
  km: number,
  from: keyof typeof CO2_KG_PER_KM,
  to: keyof typeof CO2_KG_PER_KM
): number {
  return round1(km * (CO2_KG_PER_KM[from] - CO2_KG_PER_KM[to]));
}

type SwapRule = {
  effort: Effort;
  indoorGain: boolean;
  when(h: HomeProfile): boolean;
  co2(h: HomeProfile): number | null;
};

const RULES: Record<SwapId, SwapRule> = {
  car_to_metro: {
    effort: 'medium',
    indoorGain: false,
    when: (h) => h.travel.mode === 'car' && weeklyKm(h) > 0,
    co2: (h) => commuteSaving(weeklyKm(h), 'car', 'metro')
  },
  car_to_carpool: {
    effort: 'easy',
    indoorGain: false,
    when: (h) => h.travel.mode === 'car' && weeklyKm(h) > 0,
    co2: (h) => round1(weeklyKm(h) * CO2_KG_PER_KM.car * (1 - 1 / CARPOOL_SIZE))
  },
  two_wheeler_to_metro: {
    effort: 'medium',
    indoorGain: false,
    when: (h) => h.travel.mode === 'two_wheeler' && weeklyKm(h) > 0,
    co2: (h) => commuteSaving(weeklyKm(h), 'two_wheeler', 'metro')
  },
  bundle_errands: {
    effort: 'easy',
    indoorGain: false,
    when: (h) => h.travel.mode === 'car' || h.travel.mode === 'two_wheeler',
    co2: (h) =>
      round1(ERRAND_KM_SAVED_PER_WEEK * CO2_KG_PER_KM[h.travel.mode === 'car' ? 'car' : 'two_wheeler'])
  },
  coil_to_net: { effort: 'easy', indoorGain: true, when: (h) => h.habits.mosquitoCoil, co2: () => null },
  incense_festivals_only: {
    effort: 'easy',
    indoorGain: true,
    when: (h) => h.habits.incense === 'daily',
    co2: () => null
  },
  smoky_fuel_to_lpg: {
    effort: 'medium',
    indoorGain: true,
    when: (h) => h.habits.cookingFuel === 'biomass' || h.habits.cookingFuel === 'kerosene',
    co2: () => null
  },
  broom_to_mop: { effort: 'easy', indoorGain: true, when: (h) => h.habits.broomSweeping, co2: () => null },
  leaves_to_compost: { effort: 'easy', indoorGain: false, when: () => true, co2: () => null }
};

/** Swaps that fit this household, with their weekly CO2 effect. Commute swaps come first. */
export function listSwaps(home: HomeProfile): Swap[] {
  return SWAP_IDS.filter((id) => RULES[id].when(home)).map((id) => ({
    id,
    effort: RULES[id].effort,
    co2KgPerWeek: RULES[id].co2(home),
    indoorGain: RULES[id].indoorGain
  }));
}

/** Days in the swap challenge. */
export const CHALLENGE_DAYS = 7;
/** Swaps picked for one challenge. */
export const CHALLENGE_SWAPS = 3;

/**
 * CO2 avoided so far in a challenge: each ticked day counts one seventh of that swap's weekly saving.
 * `ticks[i][d]` is swap i on day d.
 */
export function challengeCo2(swaps: readonly Swap[], ticks: readonly (readonly boolean[])[]): number {
  const total = swaps.reduce((sum, swap, i) => {
    const days = (ticks[i] ?? []).filter(Boolean).length;
    return sum + ((swap.co2KgPerWeek ?? 0) * days) / CHALLENGE_DAYS;
  }, 0);
  return round1(total);
}

/** Longest run of consecutive days (from day 1) on which every picked swap was ticked. */
export function challengeStreak(ticks: readonly (readonly boolean[])[]): number {
  let streak = 0;
  for (let day = 0; day < CHALLENGE_DAYS; day += 1) {
    if (ticks.length === 0 || !ticks.every((row) => row[day] === true)) break;
    streak += 1;
  }
  return streak;
}
