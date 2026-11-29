<div align="center">

# <img src="docs/readme/logo.svg" height="44" align="center" alt="" /> &nbsp;Aangan

### Clean air starts at home

**The windows are shut all November, and the flat still smells of smoke.**

**Because a lot of that smoke is made inside: the evening agarbatti, the mosquito coil in the bedroom, the morning broom.**

Aangan is a home-first air coach for Indian families and housing societies living through winter smog. You describe your home once. Aangan draws it as a floor plan, shades every room by its estimated PM2.5, and shows which fixes clean which room fastest, with the number changing as you tick them. A small, tested indoor-air model does every calculation. Gemini explains those numbers to your family, drafts messages for your society, and answers "what if?" questions by running the model itself.

![SvelteKit](https://img.shields.io/badge/SvelteKit_3-18211F?style=flat-square&logo=svelte&logoColor=white)
![Svelte](https://img.shields.io/badge/Svelte_5_runes-18211F?style=flat-square&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_strict-18211F?style=flat-square&logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_on_Vertex_AI-18211F?style=flat-square&logo=googlegemini&logoColor=white)
![Cloud Run](https://img.shields.io/badge/Cloud_Run-18211F?style=flat-square&logo=googlecloud&logoColor=white)
![Valibot](https://img.shields.io/badge/Valibot-18211F?style=flat-square)
![Unit tests](https://img.shields.io/badge/unit_tests-145_passing-9C3D22?style=flat-square)
![E2E](https://img.shields.io/badge/Playwright-56_passing-9C3D22?style=flat-square)
![Coverage](https://img.shields.io/badge/coverage-99.4%25_lines-9C3D22?style=flat-square)
![axe](https://img.shields.io/badge/axe-0_violations-9C3D22?style=flat-square)
[![CI](https://github.com/SrishtiRathi23/aangan/actions/workflows/ci.yml/badge.svg)](https://github.com/SrishtiRathi23/aangan/actions/workflows/ci.yml)

Built for **PromptWars Virtual Challenge 6**<br />
Problem statement: _Urban Air Quality Assistant_

**[Live demo → aangan-598370845591.asia-south1.run.app](https://aangan-598370845591.asia-south1.run.app)**

<br />

<img src="docs/readme/home.webp" alt="My home: the whole home drops from 624 to 401 µg/m³ with 2 fixes ticked, and a floor plan shades Living room 131, Bedroom 2 1389, Kitchen 193, Bedroom 1 142 and Puja corner 619" width="100%" />

</div>

| Production                                                                |                         Languages |           Automated verification |                   Accessibility |
| ------------------------------------------------------------------------- | --------------------------------: | -------------------------------: | ------------------------------: |
| [Cloud Run, asia-south1](https://aangan-598370845591.asia-south1.run.app) | **English · हिन्दी, every screen** | **145 unit + 56 browser checks** | **0 axe violations · 7 routes** |

**Deeper documents:** [Indoor model](docs/model.md) · [Security](docs/security.md) · [Accessibility](docs/accessibility.md) · [Design decisions](docs/decisions.md) · [Reporting a vulnerability](SECURITY.md)

**60-second judge path:** open the live site, press **Set up your home**, type any Indian town, then **Next**, **Next**, **Save and see today** (the defaults describe a 2BHK with gas cooking, agarbatti and a mosquito coil). On **My home**, tap a bedroom and tick **Use a net or plug-in repellent instead of the coil**: in our run the room fell from 1389 to 157 µg/m³. Press **Explain my home**, then on **Poocho** press _What if we stop the mosquito coil tonight?_ and Gemini runs the same model before it answers. Switch to **हिन्दी** at the top right.

---

## <img src="docs/readme/quickmap.svg" height="22" align="center" alt="" /> &nbsp;Evaluation quick map

| Area                            | Where to look                                                                                                                                                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Problem statement alignment** | [The brief, met](#the-brief-met): every phrase of the brief maps to a screen. The assistant: [`src/lib/server/ai/poocho.ts`](src/lib/server/ai/poocho.ts) and its tools [`tools.ts`](src/lib/server/ai/tools.ts)                                                  |
| **Code quality**                | Pure model in [`src/lib/model`](src/lib/model) and [`src/lib/fixes`](src/lib/fixes); Valibot schemas as the single source of types; strict TypeScript; ESLint caps files at 200 lines, functions at 45, complexity at 10 ([`eslint.config.js`](eslint.config.js)) |
| **Security**                    | [Security and privacy](#security-and-privacy): no API keys, nonce CSP, CSRF, rate limits, 4 KB bodies, prompt-injection fences, `npm audit` clean                                                                                                                 |
| **Efficiency**                  | [Efficiency](#efficiency): Lighthouse mobile 98 to 100 on the live site, 62 KiB of JavaScript, the model runs in the browser with no network call per tick                                                                                                        |
| **Testing**                     | [Verification](#verification): 145 Vitest tests at 99.4% lines, 56 Playwright runs with axe on desktop and Pixel 5, all in [CI](.github/workflows/ci.yml)                                                                                                         |
| **Accessibility**               | [Accessibility](#accessibility): WCAG 2.2 AA, keyboard floor plan with a table twin, full Hindi UI, 0 axe violations                                                                                                                                              |

## <img src="docs/readme/overview.svg" height="22" align="center" alt="" /> &nbsp;What Aangan is

| Step             | Who does it      | What happens                                                                                                                          |
| ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Describe**     | You              | Three short steps: where you live, who lives there (children, elders, pets, someone who gets breathless), and your rooms and habits   |
| **Measure**      | Code             | Live outdoor air for your spot, plus a tested model that estimates each room's PM2.5 from your cooking, incense, coil, broom and more |
| **Fix**          | You, then code   | Tick a fix and that room's number changes at once. Fixes are ranked for your family, source control before air cleaning               |
| **Explain**      | Gemini           | Words the numbers for your household in English or Hindi, and answers "what if?" by calling the model as a tool                       |
| **Act together** | Gemini, then you | Mohalla drafts a WhatsApp message, a printable notice and a checklist for your housing society                                        |

## <img src="docs/readme/brief.svg" height="22" align="center" alt="" /> &nbsp;The brief, met

> _Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices._

| The brief asks for                       | How Aangan delivers it                                                                                                                                               | Where                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **GenAI-powered assistant**              | **Poocho**: Gemini answers questions about this home and runs the room model through function calling. Gemini also explains each room and drafts Mohalla messages    | `src/lib/server/ai/`                                         |
| **Families**                             | The profile records children, elders, pets and anyone breathless on smoggy days; their rooms are ranked first                                                        | `src/routes/setup/` · `src/lib/fixes/rank.ts`                |
| **Communities**                          | **Mohalla**: a polite or firm WhatsApp message, a printable A4 notice and a 5-point society checklist, in English or Hindi; works without JavaScript                 | `src/routes/(app)/mohalla/`                                  |
| **Severe winter smog**                   | **Today** says why the smog is stuck (cold, still air; damp haze; wind) from live weather, and shows a severe-day protocol above 250 µg/m³                           | `src/lib/model/stagnation.ts`                                |
| **Low-emission daily routines**          | **Swaps**: a 7-day challenge (metro, carpool, bundled errands, no burning) with a tick grid, a streak and the CO2 you avoid                                          | `src/lib/fixes/swaps.ts`                                     |
| **Indoor air quality hacks**             | **My home**: 11 room-by-room fixes, from running the exhaust to a DIY box-fan filter and airing in the cleanest hour, each changing the room's number as you tick it | `src/lib/fixes/catalogue.ts`                                 |
| **Sustainable alternatives**             | Induction or LPG over solid fuel, nets over coils, agarbatti on festivals only, composting over burning, metro and carpool                                           | `src/lib/fixes/swaps.ts`                                     |
| **Tailored to location**                 | Place search across India or "Use my location"; live PM2.5, PM10, NO2, wind, temperature and humidity for that point                                                 | `src/lib/air/`                                               |
| **Tailored to lifestyle**                | Fixes and swaps are filtered and ranked by fuel, chimney, incense, coil, broom, purifier and commute                                                                 | `src/lib/fixes/rank.ts`                                      |
| **Clearly explaining the direct impact** | Every fix shows _before → after µg/m³_; the whole home shows how much cleaner; every swap shows kg of CO2 a week; outdoor air shows _× WHO guideline_                | `src/lib/model/impact.ts` · [`docs/model.md`](docs/model.md) |

## <img src="docs/readme/features.svg" height="22" align="center" alt="" /> &nbsp;Features

- **Today.** Live outdoor PM2.5 with its CPCB band, how many times the WHO guideline it is, why the smog is stuck today, the one hour worth opening the windows on a 24-hour meter, your top three changes, and a severe-day protocol.
- **My home.** A floor plan drawn from your rooms, each shaded by estimated PM2.5. Pick a room to see the fixes that clean it fastest. The whole-home total updates as you tick.
- **Explain my home.** One Gemini call explains every room's before and after for your household, naming the fixes you ticked and the best one still left.
- **Swaps.** Sustainable alternatives with their impact, and a 7-day challenge that keeps your streak in this browser.
- **Mohalla.** Pick the issue (leaf burning, garbage burning, cars idling at the gate, construction dust, firecrackers, or starting a society carpool) and the tone. Gemini drafts the message, the notice and the checklist. Copy, share or print.
- **Poocho.** Ask in plain words. Gemini decides which model tool to run, then answers with the numbers it got back.
- **How we estimate.** The formula, every constant, the sources, the limits, and **Clear my data**.

### <img src="docs/readme/gallery.svg" height="18" align="center" alt="" /> &nbsp;Screens

| Today                                                                                                                                   | Poocho                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/readme/today.webp" alt="Today: live PM2.5 for Ghaziabad, its band, times the WHO guideline and why the smog is stuck" /> | <img src="docs/readme/poocho.webp" alt="Poocho answering: stopping the coil takes Bedroom 2 from 1389 to 157 µg/m³ and the whole home from 401 to 219" /> |
| **Mohalla**                                                                                                                             | **Swaps**                                                                                                                                                 |
| <img src="docs/readme/mohalla.webp" alt="Mohalla: a drafted WhatsApp message, printable notice and society checklist" />                | <img src="docs/readme/swaps.webp" alt="Swaps: sustainable alternatives with CO2 a week and the 7-day challenge grid" />                                   |
| **Setup**                                                                                                                               |                                                                                                                                                           |
| <img src="docs/readme/setup.webp" alt="Setup step 3: rooms, cooking fuel, agarbatti, coil and broom habits" />                          |                                                                                                                                                           |

## <img src="docs/readme/different.svg" height="22" align="center" alt="" /> &nbsp;What makes it different

| Capability                                  | What is behind it                                                                                                                                                                 |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Room by room, not city-wide**             | Families in smog keep windows shut, so what they breathe is mostly indoor air. Aangan starts from the rooms, not from an AQI number (`src/lib/model/indoor.ts`)                   |
| **The model never comes from the AI**       | Every figure on screen is computed by tested TypeScript. Gemini only words it, and the prompts forbid new numbers (`src/lib/server/ai/prompts.ts`)                                |
| **Gemini runs the model, it doesn't guess** | Poocho gives Gemini three tools: `simulate_fixes`, `room_status` and `today_air`. Answers about "what if" come from the tool's result (`src/lib/server/ai/tools.ts`)              |
| **Ranking that follows public health**      | Rooms of a breathless member, children or elders first; source control (remove the smoke) before air cleaning; then the biggest drop; then the cheapest (`src/lib/fixes/rank.ts`) |
| **It always answers**                       | Every Gemini feature has a fallback built from the same numbers: a second model, a retry, then templates. AI can be switched off and the app still works                          |
| **Made for Indian homes**                   | Agarbatti, mosquito coils, a puja corner, the morning broom, LPG, piped gas, wood or dung. The whole UI is in Hindi too, because the person at home is often an elder             |
| **Private by construction**                 | The home profile lives in this browser. The server keeps nothing and logs only route, method, status and timing                                                                   |

## <img src="docs/readme/boundary.svg" height="22" align="center" alt="" /> &nbsp;Where AI stops and code starts

| Call                   | Gemini does                                                                | Code does                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/poocho`     | Decides which tool answers the question, then words the result in a stream | Runs the tools against the tested model, fences the question, caps the answer at 1,200 characters, falls back to the top fixes     |
| `?/explain` on My home | Explains each room's before and after for this family, as JSON             | Computes every room's numbers, the fixes ticked and the best next fix; validates the JSON with Valibot; template if anything fails |
| `?/draft` on Mohalla   | Drafts the message, notice and checklist in the chosen tone and language   | Validates the form, checks the JSON against a schema, caches it 30 minutes, template if anything fails                             |

**Models:** `gemini-3.5-flash` on the Vertex AI `global` endpoint, with `gemini-3.5-flash-lite` as the automatic fallback; both are set by environment variables. Prompts are versioned (`PROMPT_VERSION` in `src/lib/server/ai/prompts.ts`).

---

## <img src="docs/readme/architecture.svg" height="22" align="center" alt="" /> &nbsp;How it works

```text
         ╭────────────────────────────────────────────────────────────────╮
         │  BROWSER                                             Svelte 5  │
         │  setup → home profile in localStorage only                     │
         │  floor plan + room model run here, no network per tick         │
         │  Today and Mohalla also work with JavaScript off               │
         ╰────────────────────────────────┬───────────────────────────────╯
                                          │  page loads · form actions · one stream
                                          ▼
         ╭────────────────────────────────────────────────────────────────╮
         │  CLOUD RUN  asia-south1                    SvelteKit 3 · Node  │
         │  hooks: request id → 4 KB limit → rate limit                   │
         │  same origin → Valibot → nonce CSP + headers                   │
         ╰────┬───────────────────────────┬───────────────────────────┬───╯
              ▼                           ▼                           ▼
 ╭─────────────────────────╮ ╭─────────────────────────╮ ╭─────────────────────────╮
 │  OPEN-METEO             │ │  GEMINI 3.5 FLASH       │ │  TESTED MODEL           │
 │  PM2.5 · PM10 · NO2     │ │  Vertex AI, global      │ │  room mass balance      │
 │  wind · temp · humidity │ │  no API key: ADC        │ │  11 fixes · ranking     │
 │  parallel, 15 min cache │ │  Flash-Lite fallback    │ │  swaps and CO2          │
 │  retry on 429 or 5xx    │ │  15 s budget, then text │ │  also Gemini's tools    │
 │  last good copy for 3 h │ │  thinking: minimal      │ │  in the browser as well │
 ╰─────────────────────────╯ ╰─────────────────────────╯ ╰─────────────────────────╯
```

The life of one Poocho question, from the text box to the answer.

```text
            "What if we stop the mosquito coil tonight?"
                                  │
                                  ▼
      ╭──────────────────────────────────────────────────────╮
      │  POOCHO                         routes/(app)/poocho  │
      │  question + this home: rooms, people, habits         │
      │  profile read from localStorage, never stored        │
      ╰───────────────────────────┬──────────────────────────╯
                                  ▼
      ╭──────────────────────────────────────────────────────╮
      │  POST /api/poocho             Cloud Run · SvelteKit  │
      │  same origin → rate limit → 4 KB → Valibot           │
      │  question fenced in <question>, never obeyed         │
      ╰───────────────────────────┬──────────────────────────╯
                                  ▼
      ╭──────────────────────────────────────────────────────╮
      │  GEMINI ON VERTEX AI             keyless · tools on  │
      │  chooses a tool:  simulate_fixes(coilToNet)          │
      │  or room_status · today_air                          │
      ╰───────────────────────────┬──────────────────────────╯
                                  ▼
      ╭──────────────────────────────────────────────────────╮
      │  ROOM MODEL                   lib/model · lib/fixes  │
      │  tested TypeScript, not the model, does maths        │
      │  Bedroom 2:  1389 → 157 µg/m³                        │
      │  whole home:  401 → 219 µg/m³                        │
      ╰───────────────────────────┬──────────────────────────╯
                                  ▼
      ╭──────────────────────────────────────────────────────╮
      │  GEMINI, SECOND TURN             tools off · stream  │
      │  words those numbers for this family                 │
      ╰───────────────────────────┬──────────────────────────╯
                                  │
                ╭─────────────────┴─────────────────╮
                ▼                                   ▼
 ╭─────────────────────────────╮     ╭─────────────────────────────╮
 │  ANSWER           streamed  │     │  IF GEMINI FAILS            │
 │  capped at 1,200 characters │     │  error → Flash-Lite model   │
 │  numbers from the model     │     │  empty stream → retry once  │
 │  in English or Hindi        │     │  still nothing → top fixes  │
 ╰─────────────────────────────╯     ╰─────────────────────────────╯
```

`src/lib/model` and `src/lib/fixes` are pure TypeScript with no Svelte, network or storage, so the same code runs in the browser for the floor plan and on the server as Gemini's tools.

## <img src="docs/readme/model.svg" height="22" align="center" alt="" /> &nbsp;The indoor model

Each room is treated as one well-mixed box at steady state (`src/lib/model/indoor.ts`):

```text
               outdoor PM2.5, live for your area
                               │  leaks in:  P · a · C_out
                               ▼
        ╭────────────────────────────────────────────╮
        │  ONE ROOM          V = floor area × 2.9 m  │
        │  sources S, in µg per hour:                │ ──►  air out           a
        │    cooking · agarbatti · mosquito coil     │ ──►  settles on walls  k
        │    dry broom · smoking · candles           │ ──►  purifier          CADR / V
        ╰──────────────────────┬─────────────────────╯
                               ▼
      C_in  =  ( P·a·C_out + S/V )  /  ( a + k + CADR/V )
```

| Symbol | Meaning                                            | Value                                                                           |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| P      | Share of outdoor particles that get through cracks | 0.8                                                                             |
| a      | Air changes per hour with windows shut             | 0.5                                                                             |
| k      | Particles settling on surfaces, per hour           | 0.2                                                                             |
| V      | Room volume                                        | floor area × 2.9 m                                                              |
| S      | Source while it burns, µg per hour                 | gas cooking 5,000 · agarbatti 15,000 · mosquito coil 20,000 · dry broom 3,000 … |
| CADR   | Purifier clean-air delivery rate                   | from the profile, or a DIY box-fan filter                                       |

A fix changes one term: a net instead of the coil removes a source, a wet mop shrinks one, sealing gaps lowers `a`, a purifier adds `CADR`. Constants, sources and the assumptions behind them are in [docs/model.md](docs/model.md). The numbers are for ranking what matters in your home, not a sensor reading.

---

## <img src="docs/readme/security.svg" height="22" align="center" alt="" /> &nbsp;Security and privacy

| Control                  | Implementation                                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No API keys anywhere** | Cloud Run runs as a dedicated service account; Vertex AI is called keyless with Application Default Credentials (`src/lib/server/env.ts`)             |
| **Headers**              | Nonce-based CSP from SvelteKit, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP, `X-Frame-Options: DENY` (`src/hooks.server.ts`)        |
| **CSRF**                 | SvelteKit's origin check on form actions and a same-origin check on JSON endpoints, both tested in `tests/e2e/security.spec.ts`                       |
| **Rate limits**          | Token buckets per client and route group: Poocho 20 and AI actions 10 per 10 minutes, place search 30 and air 60 per minute; `429` with `Retry-After` |
| **Validation**           | Valibot on every input and every model answer; 4 KB body limit; generic error messages (`src/lib/server/http.ts`)                                     |
| **Prompt injection**     | User text is fenced in `<question>` and never treated as instructions; off-topic questions are refused; safety settings on every call                 |
| **Personal data**        | The home profile stays in this browser's storage; the server stores nothing; logs carry no user text; **Clear my data** wipes it                      |
| **Supply chain**         | Non-root container, pinned dependencies, `npm audit` with 0 vulnerabilities, a secret scan and a repo-size check in CI                                |

More in [docs/security.md](docs/security.md).

## <img src="docs/readme/efficiency.svg" height="22" align="center" alt="" /> &nbsp;Efficiency

Lighthouse, mobile, on the live site (29 Nov 2026):

| Page            | Performance | Accessibility | Best practices | SEO |   LCP |    TBT | CLS |            Transfer |
| --------------- | ----------: | ------------: | -------------: | --: | ----: | -----: | --: | ------------------: |
| Today           |         100 |           100 |            100 | 100 | 1.0 s |  50 ms |   0 | 174 KiB (62 KiB JS) |
| Setup           |         100 |           100 |            100 | 100 | 1.0 s |   0 ms |   0 |             170 KiB |
| Mohalla         |          98 |           100 |            100 | 100 | 1.0 s | 160 ms |   0 |             163 KiB |
| How we estimate |         100 |           100 |            100 | 100 | 1.0 s |  30 ms |   0 |             162 KiB |

- Server-rendered pages with no UI kit, chart library or CSS framework; the floor plan and meters are hand-drawn SVG.
- The indoor model runs in the browser, so ticking a fix never touches the network.
- Air and weather are fetched in parallel and cached 15 minutes per ~1 km cell; concurrent requests share one upstream call.
- **Explain my home** is one Gemini call for every room; JSON answers are cached 30 minutes; thinking is set to minimal; Poocho streams.
- Fonts are self-hosted and subset (Latin, Devanagari); assets are precompressed with Brotli and gzip; Cloud Run scales to zero.

## <img src="docs/readme/testing.svg" height="22" align="center" alt="" /> &nbsp;Verification

| Gate                      | Result                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| Unit, component and route | **145 passing** (Vitest), Gemini replaced by an injected fake, no network                  |
| Coverage on `src/lib`     | **99.4% lines · 88.6% branches · 98.2% functions**, thresholds enforced in CI              |
| Browser journeys          | **56 passing** on desktop Chrome and a Pixel 5 (Playwright), including JavaScript-off runs |
| Accessibility scan        | **0 violations** from axe on every route, the room sheet and the Hindi UI                  |
| Static checks             | `svelte-check` with zero warnings, ESLint with zero warnings, Prettier                     |
| Supply chain              | `npm audit` 0 vulnerabilities; secret scan and repo-size check                             |

| Folder (`src/lib`) | Lines | Branches | Functions |
| ------------------ | ----: | -------: | --------: |
| air                | 99.0% |    90.7% |     88.9% |
| fixes              |  100% |    94.4% |      100% |
| model              | 98.9% |    84.6% |     97.4% |
| plan               |  100% |    81.3% |      100% |
| server             |  100% |    95.7% |      100% |
| server/ai          | 99.4% |    82.3% |     98.6% |
| setup              |  100% |    86.4% |      100% |
| stores             | 94.7% |     100% |      100% |

What the tests pin down:

- **Model and fixes:** exact outputs of the room equation, every band edge, every stagnation rule, each fix on its own and in any order, the ranking rules, the CO2 maths.
- **Air:** Open-Meteo parsing, missing hours, retries on 429 and 5xx, the cache (expiry, eviction, shared in-flight calls, failures never cached) and the last-good copy.
- **AI:** valid JSON is used and cached; malformed JSON, a schema mismatch, an error or a timeout falls back; the tool round runs before a streamed answer with tools off; an empty stream is retried; the answer is capped; injected text stays inside `<question>`.
- **Routes and hooks:** valid, invalid (400), oversized (413), cross-site (403), rate limited (429), upstream down, security headers, the language cookie.
- **End to end:** setup → Today → a fix on My home → Swaps → Mohalla in Hindi → Poocho; "Use my location" allowed and blocked; Today and Mohalla with JavaScript off; no sideways scroll at 320 px.

```bash
npm run check && npm run lint && npm run test:coverage
npm run test:e2e        # builds, serves on :4174 with AI off and Open-Meteo stubbed, runs Playwright with axe
```

## <img src="docs/readme/accessibility.svg" height="22" align="center" alt="" /> &nbsp;Accessibility

- Skip link, landmarks, and a visible focus ring in the accent colour.
- Rooms on the floor plan are real buttons; their names are their visible text, with the band as a description. A table mirrors the plan.
- Colour is never the only signal: every room shows its number and band in text.
- 17 px body text for older readers, 44 px targets, contrast of at least 7:1 for body text.
- <img src="docs/readme/language.svg" height="16" align="center" alt="" /> The whole UI switches to Hindi with `lang="hi"` and a Devanagari font, and Gemini answers in the same language.
- Live regions announce changes once; `prefers-reduced-motion` is respected; the notice prints cleanly on A4.

Details in [docs/accessibility.md](docs/accessibility.md).

## <img src="docs/readme/design.svg" height="22" align="center" alt="" /> &nbsp;Design

| Choice                                                                                 | Why                                                           |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **One accent:** terracotta `#9C3D22`, only on things you can press                     | The room shades already carry the meaning                     |
| **Room shades:** six steps from pale `#EEF0EC` to brick `#6E2414`, matching CPCB bands | Dirty air reads as smoke-dark at a glance                     |
| **Ink on off-white:** `#18211F` on `#F5F6F4`, thin rules instead of cards              | Calm and readable for long numbers                            |
| **Public Sans with Noto Sans Devanagari**, 40 px page titles                           | One family across English and Hindi                           |
| **Top navigation** with an underline on the current page                               | Five tabs plus Edit my home and How we estimate, one tap away |

## <img src="docs/readme/techstack.svg" height="22" align="center" alt="" /> &nbsp;Tech stack

| Layer          | Technology                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------ |
| **AI**         | **Gemini 3.5 Flash on Vertex AI** via `@google/genai`: function calling, JSON schemas, streaming |
| **App**        | **SvelteKit 3** · **Svelte 5** runes · **TypeScript** strict · `adapter-node`                    |
| **Validation** | **Valibot**, one schema per input and model answer, types inferred from it                       |
| **Data**       | **Open-Meteo** Air Quality, Forecast and Geocoding (free, keyless)                               |
| **Storage**    | The browser's `localStorage`, nothing on the server                                              |
| **Testing**    | **Vitest** with coverage gates · **Playwright** with **axe-core**                                |
| **Quality**    | ESLint · `svelte-check` · Prettier · GitHub Actions                                              |
| **Hosting**    | **Cloud Run** (asia-south1), built by **Cloud Build**                                            |

## <img src="docs/readme/cloud.svg" height="22" align="center" alt="" /> &nbsp;Google services

| Service                                   | Used for                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Gemini on Vertex AI**                   | Poocho with function calling over the model; Explain my home and Mohalla with JSON schemas                   |
| **Cloud Run**                             | The SvelteKit server, as a least-privilege service account with no keys                                      |
| **Cloud Build** and **Artifact Registry** | Building and storing the container from source                                                               |
| **Cloud Logging**                         | One JSON line per request (route, method, status, timing) and per AI fallback (reason only), never user text |

## <img src="docs/readme/setup.svg" height="22" align="center" alt="" /> &nbsp;Setup and local development

Requires **Node.js 22.12+**.

```bash
git clone https://github.com/SrishtiRathi23/aangan.git
cd aangan
npm ci
cp .env.example .env
npm run dev          # http://localhost:5173 ; set AI_MODE=off to use the built-in fallbacks
```

To use Gemini locally, sign in with Application Default Credentials and fill in `.env` (see [.env.example](.env.example)):

```bash
gcloud auth application-default login
```

```env
AI_MODE=on
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=global
GEMINI_MODEL=gemini-3.5-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
```

Deploy to Cloud Run from source:

```bash
gcloud run deploy aangan --source . --region asia-south1 --allow-unauthenticated \
  --service-account <runtime-service-account-with-aiplatform.user> \
  --set-env-vars AI_MODE=on,GOOGLE_CLOUD_PROJECT=<project>,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.5-flash,GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
```

## <img src="docs/readme/structure.svg" height="22" align="center" alt="" /> &nbsp;Project structure

```text
aangan/
├── src/
│   ├── routes/
│   │   ├── setup/                     3 steps: where · who · your home
│   │   ├── (app)/
│   │   │   ├── today/                 live air, why it is stuck, best hour
│   │   │   ├── home/                  floor plan, room fixes, ?/explain
│   │   │   ├── swaps/                 alternatives and the 7-day challenge
│   │   │   ├── mohalla/               ?/draft: message, notice, checklist
│   │   │   └── poocho/                ask about the air at home
│   │   ├── how-we-estimate/           formula, constants, sources, clear my data
│   │   └── api/
│   │       ├── air/                   outdoor air and weather for a point
│   │       ├── places/                place search in India
│   │       └── poocho/                Gemini with tools, streamed
│   ├── lib/
│   │   ├── model/                     room equation, bands, stagnation, impact
│   │   ├── fixes/                     11 fixes, ranking, swaps and CO2
│   │   ├── air/                       Open-Meteo client, cache, WHO ratio
│   │   ├── server/
│   │   │   ├── ai/                    port, prompts, tools, explain, mohalla, poocho
│   │   │   └── env · http · errors · rateLimit
│   │   ├── schemas/                   Valibot schemas, the source of every type
│   │   ├── components/                FloorPlan, RoomSheet, Meter, SiteNav …
│   │   ├── i18n/                      English and Hindi strings
│   │   └── stores/ · setup/ · plan/   browser profile, geolocation, layout
│   └── hooks.server.ts                request id, limits, headers, language
├── tests/
│   ├── e2e/                           journeys, axe, security, location
│   └── demo/                          the captioned demo recording
├── docs/                              model, security, accessibility, decisions
├── Dockerfile                         non-root Node image for Cloud Run
└── vite.config.ts                     SvelteKit config, CSP
```

## <img src="docs/readme/api.svg" height="22" align="center" alt="" /> &nbsp;API reference

| Method | Endpoint             | Description                                                               |
| ------ | -------------------- | ------------------------------------------------------------------------- |
| `GET`  | `/api/air?lat=&lon=` | Outdoor PM2.5, PM10, NO2 and weather for a point                          |
| `GET`  | `/api/places?q=`     | Place search in India                                                     |
| `POST` | `/api/poocho`        | Question + home profile → a streamed answer, with tools run on the server |
| `POST` | `/home?/explain`     | Form action: home profile and ticked fixes → a room-by-room explanation   |
| `POST` | `/mohalla?/draft`    | Form action: issue, tone and language → message, notice and checklist     |

---

## <img src="docs/readme/demo.svg" height="22" align="center" alt="" /> &nbsp;Demo flow

1. **Setup.** Pick Ghaziabad, add an elder who gets breathless, choose gas cooking, daily agarbatti and a coil at night.
2. **Today.** Very Poor outdoor air, many times the WHO guideline, stuck under cold, still air. The best hour to air the flat is marked.
3. **My home.** Run the kitchen exhaust, then in the bedroom tick _Use a net or plug-in repellent instead of the coil_ and watch it fall; the whole-home total follows.
4. **Explain my home.** Gemini explains each room, naming the fix you ticked.
5. **Swaps and Mohalla.** Start the 7-day challenge, then draft a polite note about leaf burning, in Hindi.
6. **Poocho.** Ask _"What if we stop the mosquito coil tonight?"_. Gemini calls `simulate_fixes` and answers with the model's numbers.

## <img src="docs/readme/limits.svg" height="22" align="center" alt="" /> &nbsp;Honest limits

- The model is single-room and steady-state with typical emission rates: right for ranking what matters, not a sensor reading.
- Outdoor numbers are the Open-Meteo (CAMS) forecast for the grid cell, not a CPCB ground station; the app says so wherever they appear.
- Bands use CPCB PM2.5 breakpoints but are indicative, since CPCB uses 24-hour averages.
- The profile lives in one browser: no accounts or sync. Setup and My home need JavaScript; Today and Mohalla work without it.
- Rate limits are per Cloud Run instance; more instances would need a shared store.
- Nothing here is medical advice. Symptoms → a doctor; emergencies → 112.

---

<div align="center">

**Start with the room you sleep in.**

PromptWars Virtual Challenge 6 · Powered by Google Cloud and Gemini · [MIT License](LICENSE)

</div>
