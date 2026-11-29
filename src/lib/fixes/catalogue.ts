import { AIR_CHANGES, BUSY_HOUR_SHARE, DIY_FILTER_CADR, SOURCE_UG_PER_H } from '#lib/model/constants.ts';
import type { RoomState } from '#lib/model/home.ts';
import type { CleanestHour } from '#lib/model/hours.ts';

/** Fix kinds, in the order they are applied (later ones see earlier ones' changes). */
export const FIX_KINDS = [
  'runExhaust',
  'openKitchenWindow',
  'skipIncense',
  'coilToNet',
  'wetMop',
  'noSmoking',
  'skipCandles',
  'purifierHere',
  'diyFilter',
  'sealGaps',
  'airCleanHour'
] as const;

export type FixKind = (typeof FIX_KINDS)[number];
export type FixCost = 'free' | 'low' | 'medium';

export interface FixContext {
  cleanest: CleanestHour | null;
  /** CADR of the purifier the family already owns, or `null` when they have none. */
  purifierCadr: number | null;
}

interface FixDef {
  cost: FixCost;
  applies(room: RoomState, ctx: FixContext): boolean;
  apply(states: RoomState[], roomId: string, ctx: FixContext): RoomState[];
}

/** Apply a change to one room, leaving the others untouched. */
function mapRoom(states: RoomState[], id: string, change: (r: RoomState) => Partial<RoomState>): RoomState[] {
  return states.map((r) => (r.id === id ? { ...r, ...change(r) } : r));
}

/** Remove one indoor source from a room. */
function without(key: keyof RoomState['sources']) {
  return (states: RoomState[], id: string) =>
    mapRoom(states, id, (r) => ({
      sources: Object.fromEntries(
        Object.entries(r.sources).filter(([k]) => k !== key)
      ) as RoomState['sources']
    }));
}

const indoorRoom = (r: RoomState) => r.type !== 'balcony';

const FIXES: Record<FixKind, FixDef> = {
  runExhaust: {
    cost: 'free',
    applies: (r) => r.type === 'kitchen' && r.hasExhaust,
    apply: (s, id) => mapRoom(s, id, (r) => ({ airChanges: r.airChanges + AIR_CHANGES.exhaustBoost }))
  },
  openKitchenWindow: {
    cost: 'free',
    applies: (r) => r.type === 'kitchen' && !r.hasExhaust && r.hasWindow,
    apply: (s, id) => mapRoom(s, id, (r) => ({ airChanges: Math.max(r.airChanges, AIR_CHANGES.windowOpen) }))
  },
  skipIncense: { cost: 'free', applies: (r) => r.sources.incense !== undefined, apply: without('incense') },
  coilToNet: {
    cost: 'low',
    applies: (r) => r.sources.mosquitoCoil !== undefined,
    apply: without('mosquitoCoil')
  },
  wetMop: {
    cost: 'free',
    applies: (r) => r.sources.dryBroom !== undefined,
    apply: (s, id) =>
      mapRoom(s, id, (r) => {
        const { dryBroom: _swept, ...rest } = r.sources;
        return { sources: { ...rest, wetMop: SOURCE_UG_PER_H.wetMop * BUSY_HOUR_SHARE.wetMop } };
      })
  },
  noSmoking: { cost: 'free', applies: (r) => r.sources.cigarette !== undefined, apply: without('cigarette') },
  skipCandles: { cost: 'free', applies: (r) => r.sources.candles !== undefined, apply: without('candles') },
  purifierHere: {
    cost: 'free',
    applies: (r, ctx) => ctx.purifierCadr !== null && indoorRoom(r) && r.cadrM3PerH === 0,
    apply: (s, id, ctx) => s.map((r) => ({ ...r, cadrM3PerH: r.id === id ? (ctx.purifierCadr ?? 0) : 0 }))
  },
  diyFilter: {
    cost: 'low',
    applies: (r, ctx) => ctx.purifierCadr === null && (r.type === 'bedroom' || r.type === 'living'),
    apply: (s, id) => mapRoom(s, id, (r) => ({ cadrM3PerH: r.cadrM3PerH + DIY_FILTER_CADR }))
  },
  sealGaps: {
    cost: 'low',
    applies: (r) => r.hasWindow && indoorRoom(r) && r.airChanges === AIR_CHANGES.shut,
    apply: (s, id) => mapRoom(s, id, () => ({ airChanges: AIR_CHANGES.sealedGaps }))
  },
  airCleanHour: {
    cost: 'free',
    applies: (r, ctx) => r.hasWindow && indoorRoom(r) && ctx.cleanest?.worthAiring === true,
    apply: (s, id, ctx) =>
      mapRoom(s, id, (r) => ({
        airChanges: Math.max(r.airChanges, AIR_CHANGES.windowOpen),
        outdoorPm25: ctx.cleanest?.pm25 ?? r.outdoorPm25
      }))
  }
};

/** Build the stable id of a fix for one room, e.g. `runExhaust:kitchen-1`. */
export function fixId(kind: FixKind, roomId: string): string {
  return `${kind}:${roomId}`;
}

/** Split a fix id into kind and room, or `null` when it is not a known fix. */
export function parseFixId(id: string): { kind: FixKind; roomId: string } | null {
  const [kind, roomId] = id.split(':');
  if (!kind || !roomId || !(FIX_KINDS as readonly string[]).includes(kind)) return null;
  return { kind: kind as FixKind, roomId };
}

/** Cost tag of a fix kind. */
export function fixCost(kind: FixKind): FixCost {
  return FIXES[kind].cost;
}

/** Every fix that applies to the home right now (before any fix is ticked). */
export function availableFixes(states: readonly RoomState[], ctx: FixContext) {
  return states.flatMap((room) =>
    FIX_KINDS.filter((kind) => FIXES[kind].applies(room, ctx)).map((kind) => ({
      id: fixId(kind, room.id),
      kind,
      roomId: room.id,
      cost: FIXES[kind].cost
    }))
  );
}

/**
 * Apply ticked fixes in catalogue order. Unknown ids, missing rooms and fixes that no longer apply are ignored,
 * so the result is the same whatever order the user ticked them in.
 */
export function applyFixes(states: RoomState[], ids: readonly string[], ctx: FixContext): RoomState[] {
  const parsed = ids.map(parseFixId).filter((f) => f !== null);
  parsed.sort((a, b) => FIX_KINDS.indexOf(a.kind) - FIX_KINDS.indexOf(b.kind));
  return parsed.reduce((acc, { kind, roomId }) => {
    const room = acc.find((r) => r.id === roomId);
    return room && FIXES[kind].applies(room, ctx) ? FIXES[kind].apply(acc, roomId, ctx) : acc;
  }, states);
}
