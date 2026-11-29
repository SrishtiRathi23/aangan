import * as v from 'valibot';
import { HomeSchema, LANGS } from './home';

/** A decimal string from a query parameter, turned into a bounded number. */
const coordinate = (limit: number) =>
  v.pipe(v.string(), v.trim(), v.decimal(), v.transform(Number), v.minValue(-limit), v.maxValue(limit));

export const LatLonQuery = v.object({ lat: coordinate(90), lon: coordinate(180) });

/** Place names: letters (any script), spaces, commas, dots, apostrophes and hyphens. */
export const PlacesQuery = v.object({
  q: v.pipe(v.string(), v.trim(), v.minLength(2), v.maxLength(80), v.regex(/^[\p{L}\p{M}\s,.'-]+$/u))
});

const FixIds = v.pipe(v.array(v.pipe(v.string(), v.maxLength(48))), v.maxLength(60));

export const ExplainRequest = v.object({
  home: HomeSchema,
  fixIds: FixIds,
  lang: v.picklist(LANGS)
});

export const PoochoRequest = v.object({
  question: v.pipe(v.string(), v.trim(), v.minLength(3), v.maxLength(400)),
  home: v.nullable(HomeSchema),
  fixIds: FixIds,
  lang: v.picklist(LANGS)
});

export const MOHALLA_ISSUES = [
  'leaf_burning',
  'garbage_burning',
  'idling_cars',
  'construction_dust',
  'firecrackers',
  'carpool'
] as const;
export const TONES = ['polite', 'firm'] as const;

export const MohallaRequest = v.object({
  issue: v.picklist(MOHALLA_ISSUES),
  tone: v.picklist(TONES),
  lang: v.picklist(LANGS)
});

export type ExplainInput = v.InferOutput<typeof ExplainRequest>;
export type PoochoInput = v.InferOutput<typeof PoochoRequest>;
export type MohallaInput = v.InferOutput<typeof MohallaRequest>;
export type MohallaIssue = (typeof MOHALLA_ISSUES)[number];
export type Tone = (typeof TONES)[number];
