# Architecture decisions

Short records of the choices that shape the code. Each says what was decided, why, and what it costs.

## 1. SvelteKit 3 with server rendering and form actions

**Decision.** SvelteKit 3 (Svelte 5 runes, Vite 8) on `@sveltejs/adapter-node`.
**Why.** Pages render on the server, so Today and Mohalla work with JavaScript off, and the client bundle stays small. Form actions give CSRF protection and progressive enhancement for free. Version 3 was chosen over 2.x because 2.x carries a high-severity advisory that `npm audit --audit-level=high` rejects.
**Cost.** SvelteKit 3 moved config into the Vite plugin and `$lib` to `#lib` subpath imports (with explicit file extensions).

## 2. A small mass-balance model instead of AI estimates

**Decision.** Every number comes from `src/lib/model` and `src/lib/fixes`: pure functions with no I/O, fully unit tested.
**Why.** Numbers must be reproducible and explainable ("How we estimate" shows the formula). A language model would invent plausible but untestable figures.
**Cost.** The model is approximate (steady state, typical emission rates). The UI and docs say so.

## 3. Gemini explains and acts through tools; it never computes

**Decision.** Gemini words the model's numbers ("Explain my home"), drafts community messages (Mohalla) and answers questions (Poocho). In Poocho, Gemini can call three tools (`simulate_fixes`, `room_status`, `today_air`) that run the same tested model on the server.
**Why.** The assistant can answer "what if we skip the coil tonight?" with real numbers, while the numbers stay deterministic. One tool round, then the final answer streams with tools disabled.
**Cost.** Two Gemini calls for a "what if" question. Each has a 15-second budget (with the model fallback inside it) and a fallback built from the model's own top fixes.

## 4. Vertex AI with the service account, no API key

**Decision.** `@google/genai` with `vertexai: true`, authenticated by Application Default Credentials (the Cloud Run service account, `roles/aiplatform.user`). Model `gemini-3.5-flash` with `gemini-3.5-flash-lite` as a one-shot fallback when the first model errors (quota, overload), on Vertex AI's `global` endpoint, thinking level minimal.
**Why.** No secret exists to leak: nothing in the repo, the image or the environment is a key. On 29 Nov 2026 the regional `asia-south1` endpoint was overloaded (46 s answers, then 429 "resource exhausted") while `global` answered a Mohalla-sized JSON request in about 2 s with Flash-Lite and 3–6 s with Flash, so the app routes Gemini through `global` and keeps a second model ready. Flash was chosen over Flash-Lite as the main model because in repeated live tests Lite sometimes returned an empty or wrong final answer after a tool call, while Flash answered every time.
**Cost.** Local development needs `gcloud auth application-default login`; without a project configured, AI switches off and templates are used.

## 5. Valibot for every boundary

**Decision.** Valibot schemas validate the home profile, every query string, API body and form action, Open-Meteo responses and Gemini's JSON. Types come from the schemas (`InferOutput`).
**Why.** One source of truth for types and validation, and a much smaller bundle than the alternatives. Unknown fields are stripped.

## 6. No database; the home lives in the browser

**Decision.** The home profile, ticked fixes and the swap challenge are stored in `localStorage` (wrapped in try/catch, validated on read, with "Clear my data"). The server stores nothing.
**Why.** Privacy: a family's health details never sit on a server. No accounts, no data to breach.
**Cost.** Setup and Home need JavaScript; the profile does not follow the user across devices. Today (from the URL) and Mohalla (stateless form) work without JavaScript.

## 7. Streaming for Poocho

**Decision.** `/api/poocho` returns a `ReadableStream` of plain text, capped at 1,200 characters on the server. The screen-reader live region announces the answer once, when it is complete.
**Why.** The first words appear quickly, and assistive technology is not flooded with partial tokens.

## 8. Open-Meteo for outdoor air

**Decision.** Open-Meteo Air Quality (CAMS) and Forecast APIs, fetched in parallel, cached 15 minutes per ~1 km cell with single-flight loading; place search cached 24 hours.
**Why.** Free, keyless, covers every Indian location with hourly data.
**Cost.** Model data, not ground stations. The UI labels it as such everywhere it appears.

## Prompt versions

| Version      | Change                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-11-29.2 | Explain gets each room's ticked fixes and best next fix, and may not suggest anything else.                                                      |
| 2026-11-29.1 | First release: explain, Mohalla and Poocho system instructions; Poocho told to use room names and that the sensitivity flag is not an emergency. |
