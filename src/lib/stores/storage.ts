import * as v from 'valibot';

/** localStorage keys. Bump the suffix when a stored shape changes. */
export const STORAGE_KEYS = {
  home: 'aangan.home.v1',
  fixes: 'aangan.fixes.v1',
  challenge: 'aangan.challenge.v1'
} as const;

/** The browser's localStorage, or `null` when it is blocked (private mode, disabled site data, SSR). */
function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Read and validate a stored value; anything missing, corrupt or out of date returns `null`. */
export function readStored<S extends v.GenericSchema>(key: string, schema: S): v.InferOutput<S> | null {
  try {
    const raw = storage()?.getItem(key);
    if (!raw) return null;
    const parsed = v.safeParse(schema, JSON.parse(raw));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
}

/** Store a value as JSON. Returns `false` when storage is unavailable or full; the app keeps working in memory. */
export function writeStored(key: string, value: unknown): boolean {
  try {
    const store = storage();
    if (!store) return false;
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Remove every Aangan key from this browser. */
export function clearStored(): void {
  try {
    const store = storage();
    Object.values(STORAGE_KEYS).forEach((key) => store?.removeItem(key));
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
