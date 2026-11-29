import { CEILING_HEIGHT_M, DEPOSITION_PER_H, MAX_INDOOR_PM25, PENETRATION } from './constants';

/** Indoor sources the model knows about. */
export type SourceKey =
  'cooking' | 'incense' | 'mosquitoCoil' | 'cigarette' | 'candles' | 'dryBroom' | 'wetMop';

/** Everything the steady-state equation needs for one room, during its busy hour. */
export interface RoomAir {
  /** Outdoor PM2.5 the room exchanges air with, µg/m³. */
  outdoorPm25: number;
  /** Air changes per hour. */
  airChanges: number;
  /** Room volume, m³. */
  volumeM3: number;
  /** Indoor sources in use, µg/h each. */
  sources: Partial<Record<SourceKey, number>>;
  /** Purifier clean air delivery rate in this room, m³/h (0 when none). */
  cadrM3PerH: number;
}

/** Room volume from floor area. */
export function roomVolume(sizeM2: number): number {
  return sizeM2 * CEILING_HEIGHT_M;
}

/** Sum of all indoor source rates in a room, µg/h. */
export function totalSource(sources: RoomAir['sources']): number {
  return Object.values(sources).reduce<number>((sum, rate) => sum + (rate ?? 0), 0);
}

/**
 * Steady-state single-room mass balance:
 *
 *   C_in = (P · a · C_out + S / V) / (a + k + CADR / V)
 *
 * outdoor air leaking in plus indoor sources, divided by air changes plus settling plus purifier cleaning.
 * The result is rounded to a whole µg/m³ and clamped to [0, MAX_INDOOR_PM25].
 */
export function indoorPm25(room: RoomAir): number {
  const volume = Math.max(room.volumeM3, 1);
  const inflow =
    PENETRATION * room.airChanges * Math.max(room.outdoorPm25, 0) + totalSource(room.sources) / volume;
  const removal = room.airChanges + DEPOSITION_PER_H + Math.max(room.cadrM3PerH, 0) / volume;
  const value = inflow / removal;
  return Math.round(Math.min(Math.max(value, 0), MAX_INDOOR_PM25));
}

/** Volume-weighted average of several rooms' PM2.5, rounded. Returns 0 for an empty list. */
export function volumeWeightedAverage(rooms: ReadonlyArray<{ volumeM3: number; pm25: number }>): number {
  const volume = rooms.reduce((sum, r) => sum + r.volumeM3, 0);
  if (volume <= 0) return 0;
  return Math.round(rooms.reduce((sum, r) => sum + r.pm25 * r.volumeM3, 0) / volume);
}
