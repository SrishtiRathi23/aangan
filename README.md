# Aangan

**Aangan shows how smoggy each room of your home is today, and the cheapest ways to make it cleaner, for you and your street.**

[![CI](https://github.com/SrishtiRathi23/aangan/actions/workflows/ci.yml/badge.svg)](https://github.com/SrishtiRathi23/aangan/actions/workflows/ci.yml)

Live: **https://aangan-598370845591.asia-south1.run.app** · Vertical: **Urban Air Quality Assistant (PromptWars Challenge 6)** · Licence: MIT

![Aangan floor plan: each room shaded by estimated indoor PM2.5; ticking "net instead of the coil" drops Bedroom 1 from 886 to 65 µg/m³](docs/screens/floor-plan.webp)

## Evaluation quick map

Where to find the evidence for each scoring area. Impact levels are as read from the submission page's flags.

| Area                            | Impact | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Problem statement alignment** | High   | Every phrase of the brief maps to a feature: [How Aangan answers the brief](#how-aangan-answers-the-brief). GenAI assistant with tool calling: [`src/lib/server/ai/poocho.ts`](src/lib/server/ai/poocho.ts), [`tools.ts`](src/lib/server/ai/tools.ts)                                                                                                                                                                                             |
| **Code quality**                | High   | Pure, tested model in [`src/lib/model`](src/lib/model) and [`src/lib/fixes`](src/lib/fixes); Valibot schemas as the single source of types ([`src/lib/schemas`](src/lib/schemas)); strict TypeScript with `noUncheckedIndexedAccess`; ESLint enforces no `any`, ≤ 200 lines per file, ≤ 45 lines per function, complexity ≤ 10 ([`eslint.config.js`](eslint.config.js)); JSDoc on exported functions; [architecture decisions](docs/decisions.md) |
| **Security**                    | Medium | No API key anywhere (Vertex AI via service account); nonce CSP + headers; CSRF and same-origin checks; rate limits with `429`; 4 KB body limit; prompt-injection guards; no `{@html}`; CI secret scan and `npm audit` (0 vulnerabilities). See [`docs/security.md`](docs/security.md), [`SECURITY.md`](SECURITY.md)                                                                                                                               |
| **Efficiency**                  | Medium | Lighthouse mobile **100** performance on the live site; 59 KiB of JavaScript on Today; the indoor model runs in the browser with no network call per tick; parallel, cached (15 min, single-flight) air and weather fetches; one Gemini call for all rooms; 30-minute AI cache; streamed answers                                                                                                                                                  |
| **Testing**                     | Low    | **140** unit, component and route tests (99.5% lines, 89% branches, thresholds enforced) + **56** Playwright runs (desktop and Pixel 5) incl. axe, no-JS and security tests; all in [CI](.github/workflows/ci.yml)                                                                                                                                                                                                                                |
| **Accessibility**               | Low    | WCAG 2.2 AA: axe 0 violations on 7 routes + room sheet + Hindi; Lighthouse accessibility 100; keyboard floor plan; full Hindi UI; text alternatives for every chart. See [`docs/accessibility.md`](docs/accessibility.md)                                                                                                                                                                                                                         |

## Chosen vertical and personas

**Urban Air Quality Assistant**: "Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices."

- **Kavita, 44, Ghaziabad.** 2BHK on the 6th floor; mother-in-law (70) gets breathless on smoggy days; son 15; a dog. Gas stove without a chimney, daily agarbatti, a mosquito coil at night, broom sweeping. She keeps the windows shut, yet the flat smells smoky. She wants to know what to change first.
- **Arjun, 29, RWA secretary.** Wants a ready message and checklist for the society notice board about leaf burning.

## How Aangan answers the brief

| Brief                                | Aangan feature                                                                                                                                                                                                                                            | Code                                                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| GenAI-powered assistant              | **Poocho**: Gemini answers questions about the home and, through function calling, runs the tested room model ("what if we stop the coil?" → `simulate_fixes` → "Bedroom 886 → 65"). Gemini also explains each room's numbers and drafts Mohalla messages | [`src/lib/server/ai/`](src/lib/server/ai)                                                                             |
| Families                             | Home profile: adults, children, elders, pets, someone breathless on smoggy days; their rooms are ranked first                                                                                                                                             | [`src/routes/setup/`](src/routes/setup), [`src/lib/fixes/rank.ts`](src/lib/fixes/rank.ts)                             |
| Communities                          | **Mohalla**: polite or firm WhatsApp message, printable A4 notice and 5-point society checklist, in English or Hindi; works without JavaScript                                                                                                            | [`src/routes/(app)/mohalla/`](<src/routes/(app)/mohalla>)                                                             |
| Severe winter smog                   | **Today** explains why smog is stuck (cold, still air; damp haze; wind) from live weather, and shows a severe-day protocol above 250 µg/m³                                                                                                                | [`src/lib/model/stagnation.ts`](src/lib/model/stagnation.ts), [`src/routes/(app)/today/`](<src/routes/(app)/today>)   |
| Low-emission daily routines          | **Swaps** 7-day challenge: car → metro, carpool, bundled errands, no burning, with a tick grid and running CO2 total                                                                                                                                      | [`src/lib/fixes/swaps.ts`](src/lib/fixes/swaps.ts)                                                                    |
| Indoor air quality hacks             | **My home** floor plan: 11 room-by-room fixes (exhaust, net instead of coil, wet mop, purifier placement, DIY box-fan filter, airing in the cleanest hour…) that change the room's number as you tick them                                                | [`src/lib/fixes/catalogue.ts`](src/lib/fixes/catalogue.ts), [`FloorPlan.svelte`](src/lib/components/FloorPlan.svelte) |
| Sustainable alternatives             | Swap table: induction/LPG over solid fuel, nets or plug-ins over coils, agarbatti on festivals only, composting over burning, metro and carpool                                                                                                           | [`src/lib/fixes/swaps.ts`](src/lib/fixes/swaps.ts)                                                                    |
| Tailored to location                 | Place search (India) or "Use my location"; live PM2.5, PM10, NO2, wind, temperature and humidity for that point                                                                                                                                           | [`src/lib/air/`](src/lib/air)                                                                                         |
| Tailored to lifestyle                | Fixes and swaps are filtered and ranked by the profile (fuel, chimney, incense, coil, broom, purifier, commute)                                                                                                                                           | [`src/lib/fixes/rank.ts`](src/lib/fixes/rank.ts)                                                                      |
| Clearly explaining the direct impact | Every fix: "886 → 65 µg/m³ (−821)"; whole home before → after; every swap: kg CO2 a week or "less smoke, not CO2"; outdoor air as "× WHO guideline" and an approximate cigarette count; a "How we estimate" page with the formula                         | [`src/lib/model/impact.ts`](src/lib/model/impact.ts), [`docs/model.md`](docs/model.md)                                |

## Approach and logic

1. **Home first.** Families in smog keep windows shut, so most of what they breathe is indoor air, often made worse by their own agarbatti, coils, cooking and sweeping. Aangan starts from the rooms, not from a city-wide AQI.
2. **The model computes; Gemini explains and acts.** A small steady-state mass-balance model gives every number. Gemini words those numbers for the household, drafts community messages, and in Poocho decides which model tool to run. It never invents a figure.
3. **Ranking that follows public-health practice.** For households with a breathless member, children or elders, kitchen and bedroom fixes come first; then source control (remove the smoke) before air cleaning (purifiers, sealing, airing); then the biggest drop; then the cheapest.
4. **It always works.** Every Gemini feature has a fallback built from the same numbers (templates for explanations and Mohalla; the model's own top fixes for Poocho), used on timeout (15 s), error, invalid JSON or when AI is switched off.

## How it works

```
Browser (Svelte 5)                          Cloud Run, asia-south1 (Node, SvelteKit 3)
──────────────────                          ──────────────────────────────────────────
Setup → home profile in localStorage        hooks.server.ts: request id · 4 KB limit · rate limit
Home: floor plan + model in the browser     · lang cookie · security headers (CSP from SvelteKit)
  (no network per tick)
                                            /today load ─┐
Today (SSR, works without JS) ────────────► /api/air ────┼─► src/lib/air: Open-Meteo air + weather
                                            /api/places ─┘   (parallel, 15 min cache, single-flight)
"Explain my home" (form action) ──────────► ?/explain ──┐
Mohalla (form action, works without JS) ──► ?/draft ────┼─► src/lib/server/ai ──► Gemini 3.5 Flash
Poocho (streamed) ────────────────────────► /api/poocho ┘   Valibot-checked JSON    (Vertex AI, ADC)
                                                         tools → src/lib/model + src/lib/fixes
```

| Route                     | What it does                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/setup`                  | 3 steps: Where · Who · Your home (rooms, habits, travel)                                                                                         |
| `/today?lat=&lon=&place=` | Outdoor band, PM2.5, × WHO, cigarette comparison, why it is stuck, best airing hour with a 24-hour meter, top three changes, severe-day protocol |
| `/home`                   | Floor plan, room sheet with fixes, whole-home total, "Explain my home"                                                                           |
| `/swaps`                  | Swap table and the 7-day challenge                                                                                                               |
| `/mohalla`                | Community message, notice and checklist                                                                                                          |
| `/poocho`                 | Ask about the air at home                                                                                                                        |
| `/how-we-estimate`        | Formula, constants, sources, limits, privacy, "Clear my data"                                                                                    |

**Model** (details in [`docs/model.md`](docs/model.md)): `C_in = (P·a·C_out + S/V) / (a + k + CADR/V)` per room, with P = 0.8, a = 0.5 air changes per hour with windows shut, k = 0.2 per hour, V = floor area × 2.9 m, and approximate source rates (gas cooking 5,000 µg/h, agarbatti 15,000, mosquito coil 20,000, dry broom 3,000 …).

## Assumptions and limits

- Single-room, steady-state model with typical emission rates: good for ranking what matters, not a sensor reading.
- Outdoor data is the Open-Meteo model forecast (CAMS) for the grid cell, not a CPCB ground station; the app says so wherever it shows outdoor numbers.
- Bands use CPCB PM2.5 breakpoints but are indicative (CPCB uses 24-hour averages).
- The cigarette comparison is a rough rule of thumb (PM2.5 ÷ 22), shown with that caveat.
- Rate limits are per Cloud Run instance; a multi-instance deployment would share them through Memorystore.
- Setup and Home need JavaScript because the profile lives only in the browser; Today and Mohalla work without it.
- Nothing in Aangan is medical advice; symptoms → doctor, emergencies → 112.

## Security

- No secrets: Gemini on Vertex AI with the Cloud Run service account; settings validated in [`src/lib/server/env.ts`](src/lib/server/env.ts).
- Validation of every input with Valibot; 4 KB body limit; generic errors ([`src/lib/server/http.ts`](src/lib/server/http.ts), [`errors.ts`](src/lib/server/errors.ts)).
- Nonce CSP ([`vite.config.ts`](vite.config.ts)) and HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP, X-Frame-Options ([`src/hooks.server.ts`](src/hooks.server.ts)).
- CSRF: SvelteKit Origin check for form actions plus a same-origin check for JSON endpoints, tested in [`tests/e2e/security.spec.ts`](tests/e2e/security.spec.ts).
- Rate limits with `429` + `Retry-After` ([`src/lib/server/rateLimit.ts`](src/lib/server/rateLimit.ts)); prompt-injection guards and safety settings ([`prompts.ts`](src/lib/server/ai/prompts.ts), [`port.ts`](src/lib/server/ai/port.ts)).
- Non-root container ([`Dockerfile`](Dockerfile)); CI secret scan and repo-size check ([`scripts/check-repo.mjs`](scripts/check-repo.mjs)); `npm audit --audit-level=high` reports 0 vulnerabilities.

## Efficiency

Lighthouse 13.6, mobile, live site, 29 Nov 2026:

| Page            | Performance | Accessibility | Best practices | SEO | LCP   | TBT  | CLS  | Total transfer      |
| --------------- | ----------- | ------------- | -------------- | --- | ----- | ---- | ---- | ------------------- |
| Today           | 100         | 100           | 100            | 100 | 1.0 s | 0 ms | 0    | 169 KiB (59 KiB JS) |
| Mohalla         | 100         | 100           | 100            | 100 | 0.9 s | 0 ms | 0    | 162 KiB             |
| How we estimate | 100         | 100           | 100            | 100 | 0.9 s | 0 ms | 0.01 | 162 KiB             |

- Server-rendered pages; no UI kit, chart library or CSS framework; hand-drawn SVG.
- The indoor model runs in the browser on every tick with no network call.
- Air and weather fetched in parallel and cached 15 minutes per ~1 km cell, with concurrent requests sharing one upstream call ([`src/lib/air/cache.ts`](src/lib/air/cache.ts)); place search cached 24 hours.
- "Explain my home" makes one Gemini call for all rooms; JSON results cached 30 minutes; thinking set to minimal; Poocho streams.
- Brotli and gzip precompressed assets; fonts self-hosted and subset (Latin, Devanagari).

## Testing

```bash
npm test                 # 140 unit, component and route tests
npm run test:coverage    # same, with coverage thresholds (lines 90, branches 85)
npm run test:e2e         # 56 Playwright runs: desktop Chrome + Pixel 5
```

| Folder (`src/lib`) | Statements | Branches  | Functions | Lines     |
| ------------------ | ---------- | --------- | --------- | --------- |
| air                | 96.7%      | 89.2%     | 88.0%     | 98.7%     |
| fixes              | 100%       | 94.4%     | 100%      | 100%      |
| model              | 98.4%      | 84.6%     | 97.4%     | 98.9%     |
| plan               | 100%       | 81.3%     | 100%      | 100%      |
| server             | 100%       | 97.8%     | 100%      | 100%      |
| server/ai          | 98.9%      | 83.5%     | 98.2%     | 100%      |
| setup              | 100%       | 83.3%     | 100%      | 100%      |
| stores             | 95.5%      | 100%      | 100%      | 94.7%     |
| **All**            | **98.9%**  | **89.0%** | **98.1%** | **99.5%** |

What the tests cover:

- **Model and fixes:** exact outputs of the room equation, every band edge, every stagnation rule, each fix transform, order independence, ranking rules, CO2 maths.
- **Air:** Open-Meteo parsing, null hours, HTTP/network/shape failures, the cache (TTL, eviction, single-flight, failures not cached).
- **AI (injected fake Gemini, no network):** structured JSON success and caching; malformed JSON, schema mismatch, error and timeout → template; tool round then streamed answer with tools off; answer cap at 1,200 characters; injection text stays inside `<question>`; off-topic and 112 rules in the instructions.
- **Routes and hooks:** valid, invalid (400), oversized (413), cross-site (403), rate limited (429 + Retry-After), Open-Meteo down (502 or graceful answer), security headers, language cookie.
- **Components:** floor plan names and descriptions, room sheet ticks, meter summary, step indicator, stepper bounds.
- **End-to-end:** the full journey (setup → Today → Home fix → Swaps → Mohalla in Hindi → Poocho), language switch, Clear my data, "Use my location" allowed and blocked, Today and Mohalla with JavaScript off, CSP nonce and headers, CSRF, body limit, axe on every route, no horizontal scroll at 320 px, current-page marking in the top navigation.

## Accessibility

See [`docs/accessibility.md`](docs/accessibility.md). In short: skip link and landmarks; rooms are real buttons whose names are their visible text plus a band description; a hidden data table mirrors the plan; colour is never the only signal; live regions announce changes once; 17 px body text and 44 px targets; full Hindi UI with `lang="hi"`; reduced motion respected; axe reports 0 violations and Lighthouse accessibility is 100.

## Run locally

```bash
npm ci
cp .env.example .env            # set GOOGLE_CLOUD_PROJECT to enable Gemini (or AI_MODE=off)
gcloud auth application-default login
npm run dev                     # http://localhost:5173
npm run check && npm run lint && npm test
npm run test:e2e                # builds and serves on :4174 with AI off
npm run demo:video              # records the captioned demo against the live site into demo-output/
```

Deploy (Cloud Run, source build):

```bash
gcloud run deploy aangan --source . --region asia-south1 --allow-unauthenticated \
  --service-account <runtime-sa-with-aiplatform.user> \
  --set-env-vars AI_MODE=on,GOOGLE_CLOUD_PROJECT=<project>,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.5-flash,GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
```

## Google services and Gen AI used

- **Gemini 3.5 Flash on Vertex AI** (global endpoint; Gemini 3.5 Flash-Lite as an automatic fallback model; `@google/genai`, `vertexai: true`, Application Default Credentials):
  1. **Poocho:** function calling over the room model (`simulate_fixes`, `room_status`, `today_air`), then a streamed answer in English or Hindi.
  2. **Explain my home:** structured JSON (`responseJsonSchema`) explaining each room's before/after numbers for this household.
  3. **Mohalla:** structured JSON with a WhatsApp message, notice and 5-item checklist in English or Hindi.
- **Cloud Run** (asia-south1) hosts the app; **Cloud Build** and **Artifact Registry** build and store the container.
- Outdoor data: Open-Meteo Air Quality, Forecast and Geocoding APIs (free, keyless).

## Licence

MIT, see [`LICENSE`](LICENSE).
