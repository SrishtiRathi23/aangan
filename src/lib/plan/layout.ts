/** A room's rectangle on the floor plan, in plan units (width 100). */
export interface PlanRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which wall gets the door gap (the side facing the corridor). */
  door: 'top' | 'bottom';
}

export interface PlanLayout {
  rects: PlanRect[];
  width: number;
  height: number;
}

const WIDTH = 100;
const PLAN_HEIGHT = 60;
const CORRIDOR = 5;

/** Rows for a home: 1 row up to 3 rooms, 2 rows up to 6, otherwise 3. */
export function rowCount(rooms: number): number {
  if (rooms <= 3) return 1;
  return rooms <= 6 ? 2 : 3;
}

/** Split rooms into rows of balanced total area, keeping the original order inside each row. */
export function splitRows<T extends { id: string; sizeM2: number }>(rooms: readonly T[]): T[][] {
  const rows: T[][] = Array.from({ length: rowCount(rooms.length) }, () => []);
  const areas = rows.map(() => 0);
  const order = [...rooms].sort((a, b) => b.sizeM2 - a.sizeM2);
  for (const room of order) {
    const target = areas.indexOf(Math.min(...areas));
    rows[target]?.push(room);
    areas[target] = (areas[target] ?? 0) + room.sizeM2;
  }
  return rows.map((row) => rooms.filter((r) => row.includes(r))).filter((row) => row.length > 0);
}

/**
 * Lay rooms out like a simple flat plan: rows of rectangles whose widths follow floor area
 * (blended with an equal share so small rooms stay readable), separated by a corridor.
 * Rows above the last corridor have doors on their bottom wall; the last row on its top wall.
 */
export function layoutPlan(rooms: ReadonlyArray<{ id: string; sizeM2: number }>): PlanLayout {
  const rows = splitRows(rooms);
  const total = rooms.reduce((s, r) => s + r.sizeM2, 0) || 1;
  const usable = PLAN_HEIGHT - CORRIDOR * (rows.length - 1);
  const rects: PlanRect[] = [];
  let y = 0;
  rows.forEach((row, rowIndex) => {
    const rowArea = row.reduce((s, r) => s + r.sizeM2, 0);
    const h = Math.max(usable * (rowArea / total), usable / rows.length / 2);
    let x = 0;
    for (const room of row) {
      const share = 0.5 * (room.sizeM2 / rowArea) + 0.5 / row.length;
      const w = WIDTH * share;
      const door = rowIndex === rows.length - 1 && rows.length > 1 ? 'top' : 'bottom';
      rects.push({ id: room.id, x, y, w, h, door });
      x += w;
    }
    y += h + CORRIDOR;
  });
  return { rects, width: WIDTH, height: Math.max(y - CORRIDOR, 1) };
}
