# How Aangan estimates indoor air

Every number in Aangan comes from small, pure TypeScript functions in `src/lib/model` and `src/lib/fixes`, covered by unit tests. Gemini never produces a number; it only explains the numbers it is given.

## 1. The room equation

`src/lib/model/indoor.ts` solves a steady-state mass balance for one room during the hour it is in use:

```
C_in = (P · a · C_out + S / V) / (a + k + CADR / V)
```

In words: indoor PM2.5 = (outdoor air leaking in + indoor smoke) ÷ (air changes + settling + purifier cleaning). The result is rounded to a whole µg/m³ and clamped to 0–3,000.

| Symbol | Meaning                               | Value (approximate)                                                                                                                                                                              | Where                             |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| C_out  | Outdoor PM2.5                         | Live, Open-Meteo (CAMS model)                                                                                                                                                                    | `src/lib/air/openMeteo.ts`        |
| P      | Penetration factor                    | 0.8                                                                                                                                                                                              | `PENETRATION`                     |
| a      | Air changes per hour                  | 0.5 windows shut · 0.3 gaps sealed · 3 window open · +5 exhaust fan · 10 balcony                                                                                                                 | `AIR_CHANGES`                     |
| k      | Deposition (settling)                 | 0.2 per hour                                                                                                                                                                                     | `DEPOSITION_PER_H`                |
| V      | Room volume                           | floor area × 2.9 m                                                                                                                                                                               | `CEILING_HEIGHT_M`                |
| S      | Indoor source while burning           | gas cooking 5,000 · induction 800 · wood/dung/coal 100,000 · kerosene 30,000 · agarbatti 15,000 · mosquito coil 20,000 · cigarette 10,000 · candles 2,000 · dry broom 3,000 · wet mop 300 (µg/h) | `SOURCE_UG_PER_H`                 |
| —      | Share of the busy hour a source burns | agarbatti 0.5 · cigarette 0.25 · sweeping 0.25 · cooking, coil, candles 1                                                                                                                        | `BUSY_HOUR_SHARE`                 |
| —      | Chimney capture                       | 60% of cooking smoke                                                                                                                                                                             | `CHIMNEY_CAPTURE`                 |
| CADR   | Purifier clean air delivery rate      | user value, default 250 m³/h · DIY box-fan filter 150 m³/h                                                                                                                                       | `DEFAULT_CADR`, `DIY_FILTER_CADR` |

All constants live in `src/lib/model/constants.ts`, each with a one-line source note.

Worked example (tested in `src/lib/model/model.test.ts`): a 10 m² room (29 m³), windows shut, outdoor 200 µg/m³, gas cooking with no chimney → (0.8 × 0.5 × 200 + 5000/29) / 0.7 ≈ **361 µg/m³**.

## 2. From a home profile to rooms

`buildRoomStates` (`src/lib/model/home.ts`) places each habit in a room:

- cooking → every kitchen (reduced by the chimney if there is one);
- agarbatti/dhoop → the puja corner, else the living room;
- mosquito coil → every bedroom, else the living room;
- cigarettes and candles → the living room;
- dry broom → every room except the balcony;
- the purifier → the room the family chose.

The whole-home figure is the volume-weighted average of all rooms.

## 3. Fixes (indoor air hacks)

`src/lib/fixes/catalogue.ts` defines 11 fixes as pure transforms on the room states. Each applies only where it makes sense:

| Fix                                              | Applies when                                           | Change                             |
| ------------------------------------------------ | ------------------------------------------------------ | ---------------------------------- |
| Run the exhaust fan while cooking                | kitchen with an exhaust                                | a + 5                              |
| Open the kitchen window while cooking            | kitchen, window, no exhaust                            | a = 3                              |
| Skip agarbatti / light it by an open window      | room with incense                                      | remove source                      |
| Net or plug-in repellent instead of the coil     | room with a coil                                       | remove source                      |
| Wet mop instead of dry sweeping                  | room with a broom                                      | 3,000 → 300 µg/h                   |
| No smoking indoors / skip candles                | room with that source                                  | remove source                      |
| Move the purifier here                           | family owns a purifier                                 | CADR moves to this room            |
| DIY box-fan filter                               | no purifier; bedroom or living room                    | CADR + 150                         |
| Seal window gaps                                 | room with a window, windows shut                       | a = 0.3                            |
| Air the room for 15 minutes in the cleanest hour | the cleanest hour is at least 30% below the day median | a = 3 with the cleaner outdoor air |

Fixes are applied in a fixed order, so the result does not depend on the order the user ticks them (tested).

## 4. Ranking

`src/lib/fixes/rank.ts` scores each fix on its own and orders them:

1. If someone at home is breathless on smoggy days, or there are children or elders, kitchen and bedroom fixes come first.
2. **Source control before air cleaning**, as public-health guidance does: removing smoke at the source ranks above purifiers, sealing or airing.
3. Biggest drop in that room.
4. Cheapest (free, then low cost).

Fixes that lower a room by less than 1 µg/m³ are not offered.

## 5. Outdoor air explained

| What                | Rule                                                                                                                                   | File                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Band                | CPCB PM2.5 breakpoints 30 / 60 / 90 / 120 / 250 µg/m³, labelled "indicative"                                                           | `src/lib/model/bands.ts`      |
| × WHO               | PM2.5 ÷ 15 µg/m³ (WHO 2021, 24 h)                                                                                                      | `src/lib/air/who.ts`          |
| Cigarettes          | PM2.5 ÷ 22, whole numbers, with the Berkeley Earth caveat, not for children                                                            | `src/lib/air/who.ts`          |
| Why it is stuck     | wind > 12 km/h: clearing · wind < 6 and < 15 °C: cold, still air · humidity ≥ 85% and < 18 °C: damp haze · wind < 6: calm · else mixed | `src/lib/model/stagnation.ts` |
| Cleanest hour       | lowest PM2.5 between 7 am and 9 pm; airing advised only if ≤ 70% of the day median                                                     | `src/lib/model/hours.ts`      |
| Severe-day protocol | outdoor PM2.5 > 250 µg/m³                                                                                                              | `src/lib/air/today.ts`        |

## 6. Swaps and CO2

`src/lib/fixes/swaps.ts`: tailpipe CO2 per passenger-km is car 0.17, two-wheeler 0.05, bus 0.03, metro 0.03 kg. Car → metro saves `km/day × days/week × (0.17 − 0.03)` kg a week; a carpool of 3 saves two thirds of the car's CO2; bundling errands saves 10 km a week. Swaps whose gain is smoke rather than CO2 (coil → net, daily agarbatti → festivals only, broom → mop, solid fuel → LPG, burning leaves → compost) say so instead of showing a CO2 number. In the 7-day challenge each ticked day counts one seventh of the weekly saving.

## 7. Limits

- Single-room, steady-state model: it ranks which habits matter most; it is not a sensor reading.
- Emission rates are order-of-magnitude values from indoor-source studies.
- Outdoor data is a model forecast for the grid cell (Open-Meteo CAMS), not a CPCB ground station, so it can differ from station numbers.
- Bands are indicative (CPCB uses 24-hour averages).
- Nothing here is medical advice.
