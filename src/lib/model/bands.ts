import { BAND_UPPER_PM25 } from './constants';

export const BANDS = ['good', 'satisfactory', 'moderate', 'poor', 'very_poor', 'severe'] as const;
export type Band = (typeof BANDS)[number];

/** Indicative CPCB band for a PM2.5 value (µg/m³), from the National AQI breakpoints. */
export function bandFor(pm25: number): Band {
  if (pm25 <= BAND_UPPER_PM25.good) return 'good';
  if (pm25 <= BAND_UPPER_PM25.satisfactory) return 'satisfactory';
  if (pm25 <= BAND_UPPER_PM25.moderate) return 'moderate';
  if (pm25 <= BAND_UPPER_PM25.poor) return 'poor';
  if (pm25 <= BAND_UPPER_PM25.very_poor) return 'very_poor';
  return 'severe';
}

/** Lower and upper edges of each band for the legend. `null` upper means open-ended. */
export function bandRanges(): Array<{ band: Band; from: number; to: number | null }> {
  const edges = [0, ...Object.values(BAND_UPPER_PM25)];
  return BANDS.map((band, i) => ({
    band,
    from: i === 0 ? 0 : (edges[i] ?? 0) + 1,
    to: edges[i + 1] ?? null
  }));
}

/** Whether text on this band's fill should be light (dark fills) for contrast. */
export function bandUsesLightText(band: Band): boolean {
  return band === 'very_poor' || band === 'severe';
}
