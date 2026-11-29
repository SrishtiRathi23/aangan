import * as v from 'valibot';

export const ROOM_TYPES = ['kitchen', 'bedroom', 'living', 'puja', 'study', 'balcony'] as const;
export const COOKING_FUELS = ['lpg', 'png', 'induction', 'biomass', 'kerosene'] as const;
export const INCENSE_FREQUENCIES = ['never', 'weekly', 'daily'] as const;
export const TRAVEL_MODES = ['car', 'two_wheeler', 'bus', 'metro', 'walk_cycle', 'wfh'] as const;
export const LANGS = ['en', 'hi'] as const;

export type RoomType = (typeof ROOM_TYPES)[number];
export type CookingFuel = (typeof COOKING_FUELS)[number];
export type TravelMode = (typeof TRAVEL_MODES)[number];
export type Lang = (typeof LANGS)[number];

/** Whole number in an inclusive range. */
const intIn = (min: number, max: number) => v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max));

export const PlaceSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80)),
  lat: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  lon: v.pipe(v.number(), v.minValue(-180), v.maxValue(180))
});

export const RoomSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,24}$/)),
  type: v.picklist(ROOM_TYPES),
  sizeM2: intIn(4, 40),
  hasWindow: v.boolean(),
  hasExhaust: v.boolean()
});

export const PeopleSchema = v.object({
  adults: intIn(1, 10),
  children: intIn(0, 10),
  elders: intIn(0, 10),
  pets: v.boolean(),
  /** "Someone at home gets breathless on smoggy days". Never logged, never stored on the server. */
  sensitiveMember: v.boolean()
});

export const HabitsSchema = v.object({
  incense: v.picklist(INCENSE_FREQUENCIES),
  mosquitoCoil: v.boolean(),
  smokingIndoors: v.boolean(),
  candles: v.boolean(),
  broomSweeping: v.boolean(),
  cookingFuel: v.picklist(COOKING_FUELS),
  chimney: v.boolean(),
  purifierRoomId: v.nullable(v.pipe(v.string(), v.maxLength(24))),
  purifierCadr: intIn(100, 600)
});

export const TravelSchema = v.object({
  mode: v.picklist(TRAVEL_MODES),
  kmPerDay: intIn(0, 100),
  daysPerWeek: intIn(0, 7)
});

/**
 * The home profile. Unknown keys are stripped (valibot `object`), room ids must be unique,
 * and the purifier must sit in a room that exists.
 */
export const HomeSchema = v.pipe(
  v.object({
    version: v.literal(1),
    place: PlaceSchema,
    people: PeopleSchema,
    rooms: v.pipe(v.array(RoomSchema), v.minLength(1), v.maxLength(8)),
    habits: HabitsSchema,
    travel: TravelSchema
  }),
  v.check(
    (home) => new Set(home.rooms.map((r) => r.id)).size === home.rooms.length,
    'Room ids must be unique.'
  ),
  v.check(
    (home) =>
      home.habits.purifierRoomId === null || home.rooms.some((r) => r.id === home.habits.purifierRoomId),
    'The purifier must be in one of your rooms.'
  )
);

export type Place = v.InferOutput<typeof PlaceSchema>;
export type Room = v.InferOutput<typeof RoomSchema>;
export type People = v.InferOutput<typeof PeopleSchema>;
export type Habits = v.InferOutput<typeof HabitsSchema>;
export type Travel = v.InferOutput<typeof TravelSchema>;
export type HomeProfile = v.InferOutput<typeof HomeSchema>;

/** Parse unknown data into a home profile, or `null` when it does not fit the schema. */
export function parseHome(data: unknown): HomeProfile | null {
  const result = v.safeParse(HomeSchema, data);
  return result.success ? result.output : null;
}
