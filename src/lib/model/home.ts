import type { HomeProfile, Room, RoomType } from '#lib/schemas/home.ts';
import { AIR_CHANGES, BUSY_HOUR_SHARE, CHIMNEY_CAPTURE, SOURCE_UG_PER_H } from './constants';
import type { CleanestHour } from './hours';
import { indoorPm25, roomVolume, volumeWeightedAverage, type RoomAir, type SourceKey } from './indoor';

/** Outdoor conditions the home model needs. */
export interface OutdoorContext {
  pm25Now: number;
  cleanest: CleanestHour | null;
}

/** One room's model inputs plus the facts fixes need to decide whether they apply. */
export interface RoomState extends RoomAir {
  id: string;
  type: RoomType;
  hasWindow: boolean;
  hasExhaust: boolean;
}

export interface RoomResult {
  id: string;
  type: RoomType;
  pm25: number;
  volumeM3: number;
}

const COOKING_RATE: Record<HomeProfile['habits']['cookingFuel'], number> = {
  lpg: SOURCE_UG_PER_H.gasCooking,
  png: SOURCE_UG_PER_H.gasCooking,
  induction: SOURCE_UG_PER_H.inductionCooking,
  biomass: SOURCE_UG_PER_H.biomassCooking,
  kerosene: SOURCE_UG_PER_H.keroseneCooking
};

/** First room of the preferred types, in order of preference, else the first room. */
function pickRoom(rooms: readonly Room[], preferred: readonly RoomType[]): Room | undefined {
  for (const type of preferred) {
    const match = rooms.find((r) => r.type === type);
    if (match) return match;
  }
  return rooms.find((r) => r.type !== 'balcony') ?? rooms[0];
}

/** Which room ids each habit's smoke ends up in. */
function sourcePlacement(home: HomeProfile): Map<string, Partial<Record<SourceKey, number>>> {
  const { rooms, habits } = home;
  const placed = new Map<string, Partial<Record<SourceKey, number>>>(rooms.map((r) => [r.id, {}]));
  const add = (room: Room | undefined, key: SourceKey, rate: number) => {
    const sources = room ? placed.get(room.id) : undefined;
    if (sources) sources[key] = rate * BUSY_HOUR_SHARE[key];
  };
  const cooking = COOKING_RATE[habits.cookingFuel] * (habits.chimney ? 1 - CHIMNEY_CAPTURE : 1);
  rooms.filter((r) => r.type === 'kitchen').forEach((r) => add(r, 'cooking', cooking));
  if (habits.incense !== 'never')
    add(pickRoom(rooms, ['puja', 'living']), 'incense', SOURCE_UG_PER_H.incense);
  if (habits.mosquitoCoil) {
    const bedrooms = rooms.filter((r) => r.type === 'bedroom');
    (bedrooms.length > 0 ? bedrooms : [pickRoom(rooms, ['living'])]).forEach((r) =>
      add(r, 'mosquitoCoil', SOURCE_UG_PER_H.mosquitoCoil)
    );
  }
  if (habits.smokingIndoors) add(pickRoom(rooms, ['living']), 'cigarette', SOURCE_UG_PER_H.cigarette);
  if (habits.candles) add(pickRoom(rooms, ['living', 'puja']), 'candles', SOURCE_UG_PER_H.candles);
  if (habits.broomSweeping) {
    rooms.filter((r) => r.type !== 'balcony').forEach((r) => add(r, 'dryBroom', SOURCE_UG_PER_H.dryBroom));
  }
  return placed;
}

/**
 * Turn a home profile and today's outdoor air into per-room model inputs (the baseline, before any fix).
 * Baseline assumption: windows shut, exhaust off, purifier running where the user put it.
 */
export function buildRoomStates(home: HomeProfile, outdoor: OutdoorContext): RoomState[] {
  const placed = sourcePlacement(home);
  return home.rooms.map((room) => ({
    id: room.id,
    type: room.type,
    hasWindow: room.hasWindow,
    hasExhaust: room.hasExhaust,
    outdoorPm25: outdoor.pm25Now,
    airChanges: room.type === 'balcony' ? AIR_CHANGES.balcony : AIR_CHANGES.shut,
    volumeM3: roomVolume(room.sizeM2),
    sources: { ...placed.get(room.id) },
    cadrM3PerH: home.habits.purifierRoomId === room.id ? home.habits.purifierCadr : 0
  }));
}

/** Run the indoor model for every room. */
export function evaluateRooms(states: readonly RoomState[]): RoomResult[] {
  return states.map((s) => ({ id: s.id, type: s.type, pm25: indoorPm25(s), volumeM3: s.volumeM3 }));
}

/** Volume-weighted whole-home PM2.5 for a set of room states. */
export function homeAverage(states: readonly RoomState[]): number {
  return volumeWeightedAverage(evaluateRooms(states));
}
