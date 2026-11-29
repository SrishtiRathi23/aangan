import type { HomeProfile, Lang } from '#lib/schemas/home.ts';

export interface AskInput {
  question: string;
  home: HomeProfile | null;
  fixIds: readonly string[];
  lang: Lang;
}

export type AskResult = { ok: true } | { ok: false; retryAfterS?: number };

/**
 * POST a question to /api/poocho and feed the streamed answer to `onChunk` as it arrives.
 * Never throws: network and server errors come back as `{ ok: false }`.
 */
export async function askPoocho(
  input: AskInput,
  onChunk: (text: string) => void,
  fetchFn: typeof fetch = fetch
): Promise<AskResult> {
  let res: Response;
  try {
    res = await fetchFn('/api/poocho', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input)
    });
  } catch {
    return { ok: false };
  }
  if (!res.ok || !res.body) {
    const retry = Number(res.headers.get('retry-after'));
    return Number.isFinite(retry) && retry > 0 ? { ok: false, retryAfterS: retry } : { ok: false };
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onChunk(decoder.decode(value, { stream: true }));
  }
  return { ok: true };
}
