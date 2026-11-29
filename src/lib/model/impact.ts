import type { RoomType } from '#lib/schemas/home.ts';
import { evaluateRooms, homeAverage, type RoomState } from './home';

export interface RoomDelta {
  id: string;
  type: RoomType;
  before: number;
  after: number;
  /** Percentage drop, whole number (negative when the room gets worse). */
  pct: number;
}

export interface HomeImpact {
  rooms: RoomDelta[];
  home: { before: number; after: number; pct: number };
}

/** Whole-number percentage drop from `before` to `after` (0 when `before` is 0). */
export function percentDrop(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.round(((before - after) / before) * 100);
}

/** Compare every room and the whole home between two model states (e.g. before and after fixes). */
export function compareStates(before: readonly RoomState[], after: readonly RoomState[]): HomeImpact {
  const afterById = new Map(evaluateRooms(after).map((r) => [r.id, r.pm25]));
  const rooms = evaluateRooms(before).map((r) => {
    const next = afterById.get(r.id) ?? r.pm25;
    return { id: r.id, type: r.type, before: r.pm25, after: next, pct: percentDrop(r.pm25, next) };
  });
  const homeBefore = homeAverage(before);
  const homeAfter = homeAverage(after);
  return { rooms, home: { before: homeBefore, after: homeAfter, pct: percentDrop(homeBefore, homeAfter) } };
}
