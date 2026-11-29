import type { Lang } from '#lib/schemas/home.ts';
import { en, type MessageKey, type Messages } from './en';
import { hi } from './hi';

export type { MessageKey, Messages };

const DICTS: Record<Lang, Messages> = { en, hi };

/** Translator for one language: `t('today.pm', { pm: 212 })`. Unknown placeholders are left as-is. */
export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** Fill `{name}` placeholders in a message. */
export function fill(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/** Build a translator for a language (English for anything unknown). */
export function translator(lang: Lang): Translate {
  const dict = DICTS[lang] ?? en;
  return (key, vars) => fill(dict[key], vars);
}

/** Normalise any value to a supported language code. */
export function toLang(value: unknown): Lang {
  return value === 'hi' ? 'hi' : 'en';
}

/** Indian-style short date, e.g. "28 Nov", in the user's language. */
export function shortDate(date: Date, lang: Lang, timeZone = 'Asia/Kolkata'): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone
  }).format(date);
}

/** Hour of day as "2 pm" / "दोपहर 2 बजे" style text. */
export function hourLabel(hour: number, lang: Lang): string {
  const date = new Date(Date.UTC(2026, 0, 1, hour));
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    hour12: true,
    timeZone: 'UTC'
  }).format(date);
}
