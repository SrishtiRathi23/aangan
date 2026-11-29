import type { RoomState } from '#lib/model/home.ts';
import { evaluateRooms } from '#lib/model/home.ts';
import { compareStates } from '#lib/model/impact.ts';
import type { People, RoomType } from '#lib/schemas/home.ts';
import { applyFixes, availableFixes, type FixContext, type FixCost, type FixKind } from './catalogue';

export interface RankedFix {
  id: string;
  kind: FixKind;
  roomId: string;
  roomType: RoomType;
  cost: FixCost;
  /** Room PM2.5 before and after this fix alone, µg/m³. */
  before: number;
  after: number;
  /** Whole-home change from this fix alone, µg/m³ (positive = cleaner). */
  homeDrop: number;
}

const COST_ORDER: Record<FixCost, number> = { free: 0, low: 1, medium: 2 };
const PRIORITY_ROOMS: readonly RoomType[] = ['kitchen', 'bedroom'];

/**
 * Public-health order of controls: remove or capture the smoke at its source first,
 * then clean or exchange the air. Lower tier ranks first.
 */
const TIER: Record<FixKind, number> = {
  skipIncense: 0,
  coilToNet: 0,
  noSmoking: 0,
  skipCandles: 0,
  wetMop: 0,
  runExhaust: 0,
  openKitchenWindow: 0,
  purifierHere: 1,
  diyFilter: 1,
  sealGaps: 1,
  airCleanHour: 1
};

/** True when someone at home needs extra care: a breathless member, an elder or a child. */
export function needsExtraCare(people: People): boolean {
  return people.sensitiveMember || people.elders > 0 || people.children > 0;
}

/**
 * Sort order: priority rooms first for sensitive homes, then source control before air cleaning,
 * then biggest room drop, then cheapest.
 */
function compareFixes(sensitive: boolean) {
  const group = (f: RankedFix) => (sensitive && PRIORITY_ROOMS.includes(f.roomType) ? 0 : 1);
  return (a: RankedFix, b: RankedFix) =>
    group(a) - group(b) ||
    TIER[a.kind] - TIER[b.kind] ||
    b.before - b.after - (a.before - a.after) ||
    COST_ORDER[a.cost] - COST_ORDER[b.cost] ||
    a.id.localeCompare(b.id);
}

/**
 * Score each available fix on its own against the baseline and rank them for this household.
 * Fixes that do not lower their room by at least 1 µg/m³ are dropped.
 */
export function rankFixes(states: RoomState[], ctx: FixContext, people: People): RankedFix[] {
  const baseline = new Map(evaluateRooms(states).map((r) => [r.id, r]));
  const ranked = availableFixes(states, ctx).flatMap((fix) => {
    const impact = compareStates(states, applyFixes(states, [fix.id], ctx));
    const room = impact.rooms.find((r) => r.id === fix.roomId);
    const base = baseline.get(fix.roomId);
    if (!room || !base || room.before - room.after < 1) return [];
    return [
      {
        ...fix,
        roomType: base.type,
        before: room.before,
        after: room.after,
        homeDrop: impact.home.before - impact.home.after
      }
    ];
  });
  return ranked.sort(compareFixes(needsExtraCare(people)));
}
