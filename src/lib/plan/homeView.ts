import type { TodayAir } from '#lib/air/today.ts';
import { applyFixes, type FixContext } from '#lib/fixes/catalogue.ts';
import { rankFixes, type RankedFix } from '#lib/fixes/rank.ts';
import { buildRoomStates } from '#lib/model/home.ts';
import { compareStates, type HomeImpact } from '#lib/model/impact.ts';
import type { HomeProfile } from '#lib/schemas/home.ts';

export interface HomeView {
  impact: HomeImpact;
  ranked: RankedFix[];
  ctx: FixContext;
  /** Ticked fixes that actually apply (stale ids from an older home are dropped). */
  activeFixIds: string[];
}

/**
 * Everything the Home page shows, computed in the browser with no network call:
 * the baseline per room, the effect of the ticked fixes, and every fix ranked for this family.
 */
export function homeView(home: HomeProfile, air: TodayAir, fixIds: readonly string[]): HomeView {
  const baseline = buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest });
  const ctx: FixContext = {
    cleanest: air.cleanest,
    purifierCadr: home.habits.purifierRoomId === null ? null : home.habits.purifierCadr
  };
  const ranked = rankFixes(baseline, ctx, home.people);
  const known = new Set(ranked.map((f) => f.id));
  const activeFixIds = fixIds.filter((id) => known.has(id));
  return {
    impact: compareStates(baseline, applyFixes(baseline, activeFixIds, ctx)),
    ranked,
    ctx,
    activeFixIds
  };
}
