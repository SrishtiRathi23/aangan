import { Type, type FunctionDeclaration } from '@google/genai';
import * as v from 'valibot';
import { applyFixes, availableFixes, parseFixId } from '#lib/fixes/catalogue.ts';
import { evaluateRooms } from '#lib/model/home.ts';
import { compareStates } from '#lib/model/impact.ts';
import { impactWith, type HomeModel } from './homeContext';

/** Functions Gemini may call. Each one runs the tested indoor model; none of them touch the network. */
export const POOCHO_TOOLS: FunctionDeclaration[] = [
  {
    name: 'simulate_fixes',
    description:
      'Run the indoor air model with extra fixes added to the ones already ticked. Use for "what if" questions. Fix ids come from the context rooms[].fixIds.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        fixIds: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Fix ids such as coilToNet:bedroom-1'
        }
      },
      required: ['fixIds']
    }
  },
  {
    name: 'room_status',
    description:
      'Estimated PM2.5 of one room now and with the ticked fixes, plus every fix that would lower it.',
    parameters: {
      type: Type.OBJECT,
      properties: { roomId: { type: Type.STRING } },
      required: ['roomId']
    }
  },
  {
    name: 'today_air',
    description:
      "Today's outdoor PM2.5, band, weather, why smog is stuck, and the cleanest hour to air the home.",
    parameters: { type: Type.OBJECT, properties: {} }
  }
];

const SimulateArgs = v.object({
  fixIds: v.pipe(v.array(v.pipe(v.string(), v.maxLength(48))), v.maxLength(12))
});
const RoomArgs = v.object({ roomId: v.pipe(v.string(), v.maxLength(24)) });

/** Simulate extra fixes on top of the ticked ones. */
function simulate(model: HomeModel, ticked: readonly string[], args: unknown) {
  const parsed = v.safeParse(SimulateArgs, args);
  if (!parsed.success) return { error: 'fixIds must be a list of fix ids' };
  const extra = parsed.output.fixIds.filter((id) => parseFixId(id) !== null);
  const before = impactWith(model, ticked);
  const after = impactWith(model, [...new Set([...ticked, ...extra])]);
  return {
    applied: extra,
    home: { now: before.home.after, withExtraFixes: after.home.after },
    rooms: after.rooms
      .map((r, i) => ({
        roomId: r.id,
        type: r.type,
        now: before.rooms[i]?.after ?? r.before,
        withExtraFixes: r.after
      }))
      .filter((r) => r.now !== r.withExtraFixes)
  };
}

/** Status of one room, with the effect of each fix available for it. */
function roomStatus(model: HomeModel, ticked: readonly string[], args: unknown) {
  const parsed = v.safeParse(RoomArgs, args);
  const room = parsed.success ? model.baseline.find((r) => r.id === parsed.output.roomId) : undefined;
  if (!room) return { error: 'unknown roomId' };
  const current = applyFixes(model.baseline, ticked, model.ctx);
  const nowPm = evaluateRooms(current).find((r) => r.id === room.id)?.pm25;
  const fixes = availableFixes(model.baseline, model.ctx)
    .filter((f) => f.roomId === room.id)
    .map((f) => {
      const impact = compareStates(model.baseline, applyFixes(model.baseline, [f.id], model.ctx));
      return { fixId: f.id, cost: f.cost, roomAfter: impact.rooms.find((r) => r.id === room.id)?.after };
    });
  return {
    roomId: room.id,
    type: room.type,
    baseline: evaluateRooms([room])[0]?.pm25,
    withTickedFixes: nowPm,
    fixes
  };
}

/** Today's outdoor air summary. */
function todayAir(model: HomeModel) {
  const { air } = model;
  return {
    pm25: air.pm25,
    band: air.band,
    whoMultiple: air.whoMultiple,
    weather: air.weather,
    stuck: air.stuck,
    cleanestHour: air.cleanest,
    source: 'Open-Meteo CAMS model forecast, not a ground station'
  };
}

/** Execute one tool call against the home model. Unknown tools return an error object, never throw. */
export function runTool(
  name: string,
  args: unknown,
  model: HomeModel,
  ticked: readonly string[]
): Record<string, unknown> {
  switch (name) {
    case 'simulate_fixes':
      return simulate(model, ticked, args);
    case 'room_status':
      return roomStatus(model, ticked, args);
    case 'today_air':
      return todayAir(model);
    default:
      return { error: `unknown tool ${name}` };
  }
}
