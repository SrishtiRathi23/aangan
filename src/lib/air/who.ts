import { PM25_PER_CIGARETTE, WHO_PM25_24H } from '#lib/model/constants.ts';

/**
 * Outdoor PM2.5 as a multiple of the WHO 2021 24-hour guideline (15 µg/m³).
 * One decimal below 2×, whole numbers above, never negative.
 */
export function whoMultiple(pm25: number): number {
  const ratio = Math.max(pm25, 0) / WHO_PM25_24H;
  return ratio < 2 ? Math.round(ratio * 10) / 10 : Math.round(ratio);
}

/**
 * Rough cigarette-equivalent of breathing this PM2.5 for a day (PM2.5 ÷ 22, Berkeley Earth rule of thumb).
 * Rounded to a whole number. Shown for adults only, with a caveat.
 */
export function cigaretteEquivalent(pm25: number): number {
  return Math.round(Math.max(pm25, 0) / PM25_PER_CIGARETTE);
}
