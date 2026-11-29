import * as v from 'valibot';
import { CHALLENGE_DAYS, SWAP_IDS, type SwapId } from '#lib/fixes/swaps.ts';
import { HomeSchema, type HomeProfile } from '#lib/schemas/home.ts';
import { clearStored, readStored, STORAGE_KEYS, writeStored } from './storage';

const FixesSchema = v.pipe(v.array(v.pipe(v.string(), v.maxLength(48))), v.maxLength(60));

const ChallengeSchema = v.object({
  swapIds: v.pipe(v.array(v.picklist(SWAP_IDS)), v.minLength(1), v.maxLength(3)),
  startedOn: v.pipe(v.string(), v.isoDate()),
  ticks: v.array(v.pipe(v.array(v.boolean()), v.length(CHALLENGE_DAYS)))
});

export type Challenge = v.InferOutput<typeof ChallengeSchema>;

/**
 * The family's home, ticked fixes and swap challenge, kept only in this browser (localStorage).
 * Nothing here is sent to the server except when the user asks for an explanation or asks Poocho.
 */
class HomeStore {
  home = $state<HomeProfile | null>(null);
  fixIds = $state<string[]>([]);
  challenge = $state<Challenge | null>(null);
  ready = $state(false);

  /** Load from localStorage (browser only). Safe to call more than once. */
  load(): void {
    this.home = readStored(STORAGE_KEYS.home, HomeSchema);
    this.fixIds = readStored(STORAGE_KEYS.fixes, FixesSchema) ?? [];
    this.challenge = readStored(STORAGE_KEYS.challenge, ChallengeSchema);
    this.ready = true;
  }

  saveHome(home: HomeProfile): void {
    this.home = home;
    this.fixIds = [];
    writeStored(STORAGE_KEYS.home, home);
    writeStored(STORAGE_KEYS.fixes, []);
  }

  toggleFix(id: string, on: boolean): void {
    const next = on ? [...new Set([...this.fixIds, id])] : this.fixIds.filter((f) => f !== id);
    this.fixIds = next;
    writeStored(STORAGE_KEYS.fixes, next);
  }

  startChallenge(swapIds: SwapId[], today: string): void {
    this.challenge = {
      swapIds,
      startedOn: today,
      ticks: swapIds.map(() => Array(CHALLENGE_DAYS).fill(false))
    };
    writeStored(STORAGE_KEYS.challenge, this.challenge);
  }

  tick(row: number, day: number, on: boolean): void {
    if (!this.challenge) return;
    const ticks = this.challenge.ticks.map((r, i) => (i === row ? r.map((d, j) => (j === day ? on : d)) : r));
    this.challenge = { ...this.challenge, ticks };
    writeStored(STORAGE_KEYS.challenge, this.challenge);
  }

  endChallenge(): void {
    this.challenge = null;
    writeStored(STORAGE_KEYS.challenge, null);
  }

  clear(): void {
    clearStored();
    this.home = null;
    this.fixIds = [];
    this.challenge = null;
  }
}

export const store = new HomeStore();

/** Link to Today for a saved home (Today reads its place from the query, so it also works without JS). */
export function todayHref(home: HomeProfile | null): string {
  if (!home) return '/today';
  const { lat, lon, name } = home.place;
  return `/today?lat=${lat}&lon=${lon}&place=${encodeURIComponent(name)}`;
}
