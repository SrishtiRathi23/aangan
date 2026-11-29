# Security controls

What protects Aangan, and where to find it in the code. The reporting policy is in [`SECURITY.md`](../SECURITY.md).

## Secrets

- **No API key exists.** Gemini runs on Vertex AI with the Cloud Run service account (`src/lib/server/ai/port.ts`, `createVertexPort`). The only settings are project, region and model name, validated with Valibot in `src/lib/server/env.ts`; invalid values switch AI off rather than crash.
- Server code lives under `src/lib/server` and is never bundled for the browser.
- `.env*` is git-ignored; `.env.example` has no values. CI runs `scripts/check-repo.mjs`, which fails on anything that looks like a Google key, private key, service-account JSON or token.

## Input validation

- Every query string, JSON body and form action is parsed with a Valibot schema (`src/lib/schemas`). Unknown fields are stripped; failures return a generic `400` that never echoes the input (`src/lib/server/errors.ts`).
- Bodies are capped at 4 KB three times over: `BODY_SIZE_LIMIT=4096` in the container, a `content-length` check in `src/hooks.server.ts`, and a byte count of the actual body in `readJson` (`src/lib/server/http.ts`). Oversized requests get `413`.
- Place search accepts letters (any script), spaces and `, . ' -` only.
- The server never trusts numbers from the browser: "Explain my home" and Poocho rebuild the model from the profile and the server's own outdoor data.

## Cross-site requests

- Form actions use SvelteKit's built-in Origin check with no extra trusted origins (`vite.config.ts`, `csrf`). JSON endpoints call `assertSameOrigin`. Both are tested: `tests/e2e/security.spec.ts` sends cross-site posts and expects `403`.
- On Cloud Run, `PROTOCOL_HEADER=x-forwarded-proto` makes the origin `https://…`, so same-site posts pass and cross-site posts fail.

## Headers

- **CSP** from SvelteKit with a per-request **nonce** on every script: `default-src 'self'; script-src 'self' 'nonce-…'; connect-src 'self'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. Styles allow inline `style` attributes (room positions on the floor plan).
- `src/hooks.server.ts` adds HSTS (2 years, preload), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (geolocation self only; camera, microphone, payment, USB off), `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy: same-origin`, and `X-Frame-Options: DENY`.

## Abuse and cost control

- Token-bucket rate limits per client IP and route group (`src/lib/server/rateLimit.ts`): Poocho 20 per 10 minutes, Explain/Mohalla 10 per 10 minutes, place search 30 per minute, air 60 per minute. Over the limit returns `429` with `Retry-After`. Buckets are per instance and capped at 10,000 keys; a multi-instance deployment would move them to Memorystore.
- Gemini calls time out after 15 seconds (one fallback model is tried inside that budget); output tokens are capped; Poocho's streamed answer is cut at 1,200 characters on the server. Successful JSON results are cached for 30 minutes by SHA-256 of the input.
- Cloud Run runs at most 3 instances.

## Prompt injection and model output

- The user's question goes inside `<question>` tags after angle brackets are removed, so it cannot close the tag (`sanitiseQuestion`, tested with "ignore previous instructions").
- System instructions treat all input as data and require an off-topic refusal ("I can only help with air at home and in the neighbourhood").
- Gemini's JSON is validated with Valibot; room ids it invents are dropped. Tool arguments are validated before the model runs, and unknown tools return an error object.
- Safety settings block harassment, hate, sexual and dangerous content at the low threshold.
- Model text is rendered as text only: there is no `{@html}` anywhere (ESLint rule `svelte/no-at-html-tags` is set to error). Mohalla drafts appear in a read-only `<textarea>`.

## Privacy

- The home profile, ticked fixes and challenge stay in `localStorage`; "Clear my data" removes them.
- Logs hold request id, method, route, status and duration only: no IP, body, question, place or profile (`src/hooks.server.ts`).
- Coordinates from "Use my location" are rounded to 3 decimals (~100 m) in the browser; cache keys round to 2 decimals (~1 km).

## Container and supply chain

- Multi-stage Dockerfile on `node:22-alpine`; dev dependencies pruned; runs as the unprivileged `node` user.
- Exact dependency versions; `npm audit --audit-level=high` runs in CI and currently reports 0 vulnerabilities.
