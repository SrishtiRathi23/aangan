import type { Translate } from '#lib/i18n/index.ts';
import type { RoomType } from '#lib/schemas/home.ts';

/**
 * Display name for a room: its type, numbered when the home has more than one of that type
 * ("Bedroom 2").
 */
export function roomName(
  room: { id: string; type: RoomType },
  rooms: ReadonlyArray<{ id: string; type: RoomType }>,
  t: Translate
): string {
  const same = rooms.filter((r) => r.type === room.type);
  const label = t(`room.${room.type}`);
  if (same.length < 2) return label;
  return `${label} ${same.findIndex((r) => r.id === room.id) + 1}`;
}
