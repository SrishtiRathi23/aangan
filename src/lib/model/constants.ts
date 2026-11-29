/**
 * Every number the model uses lives here, with where it comes from.
 * All values are approximate and are labelled "estimate" in the UI.
 */

/** Share of outdoor PM2.5 that gets through cracks and gaps. Typical range 0.6 to 0.9 in field studies. */
export const PENETRATION = 0.8;

/** Particle settling and deposition on surfaces, per hour. Typical indoor-aerosol value for PM2.5. */
export const DEPOSITION_PER_H = 0.2;

/** Ceiling height used to turn floor area into volume (typical Indian apartment). */
export const CEILING_HEIGHT_M = 2.9;

/** Air changes per hour (ACH). Assumption: windows are kept shut on smog days. */
export const AIR_CHANGES = {
  shut: 0.5,
  sealedGaps: 0.3,
  windowOpen: 3,
  exhaustBoost: 5,
  balcony: 10
} as const;

/**
 * PM2.5 emitted while each source is in use, in micrograms per hour.
 * Order-of-magnitude values from published indoor-source studies; treat as estimates.
 */
export const SOURCE_UG_PER_H = {
  gasCooking: 5_000,
  inductionCooking: 800,
  biomassCooking: 100_000,
  keroseneCooking: 30_000,
  incense: 15_000,
  mosquitoCoil: 20_000,
  cigarette: 10_000,
  candles: 2_000,
  dryBroom: 3_000,
  wetMop: 300
} as const;

/**
 * Share of the busy hour each source actually burns, so short events are not treated as if they
 * lasted the whole hour (a stick of agarbatti ~30 min, sweeping ~15 min, one cigarette ~15 min).
 * Cooking and a mosquito coil run the whole hour.
 */
export const BUSY_HOUR_SHARE = {
  cooking: 1,
  incense: 0.5,
  mosquitoCoil: 1,
  cigarette: 0.25,
  candles: 1,
  dryBroom: 0.25,
  wetMop: 0.25
} as const;

/** Share of cooking smoke a working kitchen chimney (hood) captures. Assumption. */
export const CHIMNEY_CAPTURE = 0.6;

/** Clean air delivery rate of a DIY box fan with a MERV-13 filter, m³/h. Rough published tests. */
export const DIY_FILTER_CADR = 150;

/** Upper clamp so extreme inputs never produce absurd numbers. */
export const MAX_INDOOR_PM25 = 3_000;

/** WHO 2021 24-hour guideline for PM2.5, µg/m³. */
export const WHO_PM25_24H = 15;

/** Rough rule popularised by Berkeley Earth: 22 µg/m³ of PM2.5 for a day ≈ one cigarette. */
export const PM25_PER_CIGARETTE = 22;

/** CPCB National AQI PM2.5 breakpoints (upper edge of each band), µg/m³. */
export const BAND_UPPER_PM25 = {
  good: 30,
  satisfactory: 60,
  moderate: 90,
  poor: 120,
  very_poor: 250
} as const;

/** Severe-day protocol starts above this outdoor PM2.5. */
export const SEVERE_PM25 = 250;

/** Airing is only worth it when the cleanest hour is at most this share of the day median. */
export const CLEAN_HOUR_RATIO = 0.7;

/** Hours when people are awake to open windows (local time, inclusive). */
export const DAYTIME_HOURS = { start: 7, end: 21 } as const;

/** Thresholds for the "why is the smog stuck" rules. */
export const STAGNATION = {
  calmWindKmh: 6,
  windyKmh: 12,
  coldTempC: 15,
  dampHumidityPct: 85,
  dampTempC: 18
} as const;

/** Tailpipe CO2 per passenger-km, kg. Approximate Indian averages. */
export const CO2_KG_PER_KM = {
  car: 0.17,
  two_wheeler: 0.05,
  bus: 0.03,
  metro: 0.03,
  walk_cycle: 0,
  wfh: 0
} as const;

/** Errand kilometres saved per week by bundling trips. Assumption. */
export const ERRAND_KM_SAVED_PER_WEEK = 10;

/** Carpool size assumed for the carpool swap. */
export const CARPOOL_SIZE = 3;

/** Default purifier CADR when the user does not know it, m³/h. */
export const DEFAULT_CADR = 250;

/** Room sizes offered in setup as Small / Medium / Large, m². */
export const ROOM_SIZES = { small: 8, medium: 12, large: 18 } as const;
