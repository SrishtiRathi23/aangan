import { describe, expect, it } from 'vitest';
import { en } from '#lib/i18n/en.ts';
import { hi } from '#lib/i18n/hi.ts';
import { fill, hourLabel, shortDate, toLang, translator } from '#lib/i18n/index.ts';
import {
  addRoom,
  defaultDraft,
  finishDraft,
  nextRoomId,
  removeRoom,
  retypeRoom,
  sizeKeyFor
} from '#lib/setup/draft.ts';
import { sampleAir, sampleHome } from '#lib/test/fixtures.ts';
import { homeView } from './homeView';
import { layoutPlan, rowCount, splitRows } from './layout';
import { roomName } from './names';

describe('floor plan layout', () => {
  it('uses 1, 2 or 3 rows by room count', () => {
    expect([1, 3, 4, 6, 7, 8].map(rowCount)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('balances row areas and keeps the original order inside a row', () => {
    const rooms = sampleHome().rooms;
    const rows = splitRows(rooms);
    expect(rows).toHaveLength(2);
    expect(rows.flat()).toHaveLength(rooms.length);
    rows.forEach((row) => {
      const order = row.map((r) => rooms.indexOf(r));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    });
  });

  it('fills each row edge to edge with doors facing the corridor', () => {
    const plan = layoutPlan(sampleHome().rooms);
    const rowsByY = new Map<number, number>();
    plan.rects.forEach((r) => rowsByY.set(r.y, (rowsByY.get(r.y) ?? 0) + r.w));
    [...rowsByY.values()].forEach((width) => expect(width).toBeCloseTo(100));
    const lastY = Math.max(...plan.rects.map((r) => r.y));
    expect(plan.rects.filter((r) => r.y === lastY).every((r) => r.door === 'top')).toBe(true);
    expect(plan.rects.filter((r) => r.y !== lastY).every((r) => r.door === 'bottom')).toBe(true);
    expect(layoutPlan([{ id: 'a', sizeM2: 10 }]).rects[0]).toMatchObject({ x: 0, w: 100, door: 'bottom' });
  });
});

describe('room names and home view', () => {
  it('numbers rooms only when a type repeats', () => {
    const t = translator('en');
    const rooms = [
      { id: 'bedroom-1', type: 'bedroom' as const },
      { id: 'bedroom-2', type: 'bedroom' as const },
      { id: 'kitchen-1', type: 'kitchen' as const }
    ];
    expect(roomName(rooms[1]!, rooms, t)).toBe('Bedroom 2');
    expect(roomName(rooms[2]!, rooms, t)).toBe('Kitchen');
  });

  it('computes impact for ticked fixes and drops stale fix ids', () => {
    const view = homeView(sampleHome(), sampleAir(), ['coilToNet:bedroom-1', 'coilToNet:gone-1']);
    expect(view.activeFixIds).toEqual(['coilToNet:bedroom-1']);
    expect(view.impact.home.after).toBeLessThan(view.impact.home.before);
    expect(view.ranked.length).toBeGreaterThan(3);
  });
});

describe('setup draft', () => {
  it('starts from a sensible 2BHK and finishes only with a place', () => {
    const draft = defaultDraft();
    expect(finishDraft(draft)).toBeNull();
    expect(finishDraft({ ...draft, place: { name: 'Noida', lat: 28.5, lon: 77.3 } })?.rooms).toHaveLength(5);
  });

  it('adds, removes and retypes rooms with readable unique ids', () => {
    let draft = defaultDraft();
    expect(nextRoomId(draft.rooms, 'bedroom')).toBe('bedroom-3');
    draft = addRoom(draft, 'study');
    expect(draft.rooms.at(-1)?.id).toBe('study-1');
    draft = { ...draft, habits: { ...draft.habits, purifierRoomId: 'study-1' } };
    draft = retypeRoom(draft, 'study-1', 'bedroom');
    expect(draft.habits.purifierRoomId).toBe('bedroom-3');
    draft = removeRoom(draft, 'bedroom-3');
    expect(draft.habits.purifierRoomId).toBeNull();
    const full = Array.from({ length: 4 }).reduce<typeof draft>((d) => addRoom(d, 'bedroom'), draft);
    expect(addRoom(full, 'bedroom').rooms).toHaveLength(8);
    const single = { ...draft, rooms: draft.rooms.slice(0, 1) };
    expect(removeRoom(single, single.rooms[0]!.id).rooms).toHaveLength(1);
    expect([6, 10, 30].map(sizeKeyFor)).toEqual(['small', 'medium', 'large']);
  });
});

describe('i18n', () => {
  it('has a Hindi string for every English key', () => {
    expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort());
    Object.values(hi).forEach((text) => expect(text.trim().length).toBeGreaterThan(0));
  });

  it('fills placeholders and formats Indian dates and hours', () => {
    expect(fill('{a} and {b}', { a: 1 })).toBe('1 and {b}');
    expect(translator('hi')('nav.today')).toBe('आज');
    expect(toLang('hi')).toBe('hi');
    expect(toLang('fr')).toBe('en');
    expect(shortDate(new Date('2026-11-28T06:00:00Z'), 'en')).toBe('28 Nov');
    expect(hourLabel(14, 'en')).toMatch(/2\s?pm/i);
  });
});
