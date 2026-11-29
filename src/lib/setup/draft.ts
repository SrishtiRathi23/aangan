import { DEFAULT_CADR, ROOM_SIZES } from '#lib/model/constants.ts';
import { parseHome, type HomeProfile, type Place, type Room, type RoomType } from '#lib/schemas/home.ts';

export type SizeKey = keyof typeof ROOM_SIZES;

/** A home being set up: like a profile, but the place may still be missing. */
export type Draft = Omit<HomeProfile, 'place'> & { place: Place | null };

const MAX_ROOMS = 8;

/** Size key closest to a floor area. */
export function sizeKeyFor(sizeM2: number): SizeKey {
  if (sizeM2 <= ROOM_SIZES.small) return 'small';
  return sizeM2 <= ROOM_SIZES.medium ? 'medium' : 'large';
}

/** Next free id for a room type, e.g. `bedroom-2`. */
export function nextRoomId(rooms: readonly Room[], type: RoomType): string {
  let n = 1;
  while (rooms.some((r) => r.id === `${type}-${n}`)) n += 1;
  return `${type}-${n}`;
}

/** A sensible starting home (a typical 2BHK) so setup takes about a minute. */
export function defaultDraft(): Draft {
  return {
    version: 1,
    place: null,
    people: { adults: 2, children: 1, elders: 1, pets: false, sensitiveMember: false },
    rooms: [
      { id: 'kitchen-1', type: 'kitchen', sizeM2: ROOM_SIZES.small, hasWindow: true, hasExhaust: true },
      { id: 'living-1', type: 'living', sizeM2: ROOM_SIZES.large, hasWindow: true, hasExhaust: false },
      { id: 'bedroom-1', type: 'bedroom', sizeM2: ROOM_SIZES.medium, hasWindow: true, hasExhaust: false },
      { id: 'bedroom-2', type: 'bedroom', sizeM2: ROOM_SIZES.small, hasWindow: true, hasExhaust: false },
      { id: 'puja-1', type: 'puja', sizeM2: ROOM_SIZES.small, hasWindow: false, hasExhaust: false }
    ],
    habits: {
      incense: 'daily',
      mosquitoCoil: true,
      smokingIndoors: false,
      candles: false,
      broomSweeping: true,
      cookingFuel: 'lpg',
      chimney: false,
      purifierRoomId: null,
      purifierCadr: DEFAULT_CADR
    },
    travel: { mode: 'car', kmPerDay: 20, daysPerWeek: 5 }
  };
}

/** Add a room of a type (no-op at the 8-room limit). */
export function addRoom(draft: Draft, type: RoomType): Draft {
  if (draft.rooms.length >= MAX_ROOMS) return draft;
  const room: Room = {
    id: nextRoomId(draft.rooms, type),
    type,
    sizeM2: ROOM_SIZES.medium,
    hasWindow: true,
    hasExhaust: false
  };
  return { ...draft, rooms: [...draft.rooms, room] };
}

/** Remove a room, keeping at least one, and move the purifier out if it was there. */
export function removeRoom(draft: Draft, id: string): Draft {
  if (draft.rooms.length <= 1) return draft;
  const purifierRoomId = draft.habits.purifierRoomId === id ? null : draft.habits.purifierRoomId;
  return {
    ...draft,
    rooms: draft.rooms.filter((r) => r.id !== id),
    habits: { ...draft.habits, purifierRoomId }
  };
}

/** Change a room's type; its id changes too so ids stay readable and unique. */
export function retypeRoom(draft: Draft, id: string, type: RoomType): Draft {
  const others = draft.rooms.filter((r) => r.id !== id);
  const newId = nextRoomId(others, type);
  const rooms = draft.rooms.map((r) =>
    r.id === id ? { ...r, id: newId, type, hasExhaust: type === 'kitchen' && r.hasExhaust } : r
  );
  const purifierRoomId = draft.habits.purifierRoomId === id ? newId : draft.habits.purifierRoomId;
  return { ...draft, rooms, habits: { ...draft.habits, purifierRoomId } };
}

/** Turn a finished draft into a validated profile, or `null` if something is missing. */
export function finishDraft(draft: Draft): HomeProfile | null {
  return draft.place ? parseHome(draft) : null;
}
