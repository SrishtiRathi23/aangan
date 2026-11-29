import type { TodayAir } from '#lib/air/today.ts';
import type { FixContext } from '#lib/fixes/catalogue.ts';
import { applyFixes } from '#lib/fixes/catalogue.ts';
import { buildRoomStates, type RoomState } from '#lib/model/home.ts';
import { compareStates, type HomeImpact } from '#lib/model/impact.ts';
import type { HomeProfile } from '#lib/schemas/home.ts';

/** The home model, evaluated server-side for one request (the client never sends numbers). */
export interface HomeModel {
  home: HomeProfile;
  air: TodayAir;
  baseline: RoomState[];
  ctx: FixContext;
}

/** Build the baseline model for a home from today's outdoor air. */
export function buildHomeModel(home: HomeProfile, air: TodayAir): HomeModel {
  return {
    home,
    air,
    baseline: buildRoomStates(home, { pm25Now: air.pm25, cleanest: air.cleanest }),
    ctx: {
      cleanest: air.cleanest,
      purifierCadr: home.habits.purifierRoomId === null ? null : home.habits.purifierCadr
    }
  };
}

/** Before/after for every room and the whole home with these fixes ticked. */
export function impactWith(model: HomeModel, fixIds: readonly string[]): HomeImpact {
  return compareStates(model.baseline, applyFixes(model.baseline, fixIds, model.ctx));
}

/** Who lives here, without numbers that could identify anyone. */
export function householdSummary(home: HomeProfile) {
  const { people } = home;
  return {
    adults: people.adults,
    children: people.children,
    elders: people.elders,
    pets: people.pets,
    /** Someone gets breathless on smoggy days (a standing sensitivity, not a current emergency). */
    sensitiveOnSmoggyDays: people.sensitiveMember
  };
}
