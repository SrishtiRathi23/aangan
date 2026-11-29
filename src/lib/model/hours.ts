import { CLEAN_HOUR_RATIO, DAYTIME_HOURS } from './constants';

export interface HourPm {
  /** Local hour of day, 0 to 23. */
  hour: number;
  pm25: number;
}

export interface CleanestHour {
  hour: number;
  pm25: number;
  dayMedian: number;
  /** True when airing in this hour beats the day median by at least 30%. */
  worthAiring: boolean;
}

/** Median of a list of numbers (0 for an empty list). */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  return sorted.length % 2 === 0 ? ((sorted[mid - 1] ?? 0) + upper) / 2 : upper;
}

/**
 * Cleanest waking hour of the day (7 am to 9 pm) and whether it is worth opening windows then.
 * Returns `null` when no daytime hours are available.
 */
export function cleanestHour(hours: readonly HourPm[]): CleanestHour | null {
  const daytime = hours.filter((h) => h.hour >= DAYTIME_HOURS.start && h.hour <= DAYTIME_HOURS.end);
  if (daytime.length === 0) return null;
  const best = daytime.reduce((min, h) => (h.pm25 < min.pm25 ? h : min));
  const dayMedian = Math.round(median(hours.map((h) => h.pm25)));
  return {
    hour: best.hour,
    pm25: Math.round(best.pm25),
    dayMedian,
    worthAiring: best.pm25 <= dayMedian * CLEAN_HOUR_RATIO
  };
}
