# Security policy

## Reporting a vulnerability

Please do not open a public issue. Email **srishtirathi723@gmail.com** with "Aangan security" in the subject, the steps to reproduce, and the impact you expect. You will get a reply within 3 days, and a fix or a plan within 14 days for anything confirmed. Please give us that time before disclosing.

## Supported versions

Only the latest commit on `main` (the version deployed on Cloud Run) receives fixes.

## Threat model

| Asset                                                       | Threat                                            | Mitigation                                                                                                                                                            |
| ----------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Family health details (breathless member, elders, children) | Leaking from a server or logs                     | Stored only in the browser's `localStorage`; never stored on the server; logs contain route, status and timing only                                                   |
| Gemini quota and cost                                       | Automated abuse of AI endpoints                   | Per-IP token-bucket rate limits with `429` + `Retry-After`, 8 s timeouts, output caps, 30-minute caching, max 3 instances                                             |
| Cloud credentials                                           | Key leak from the repo or the client              | No API key exists: Vertex AI uses the Cloud Run service account; server code never reaches the browser; CI secret scan                                                |
| Users of the site                                           | Cross-site scripting                              | Nonce-based CSP, no `{@html}` (lint-enforced), model output rendered as text                                                                                          |
| Users of the site                                           | Cross-site request forgery                        | SvelteKit Origin check on form actions, same-origin check on JSON endpoints, both tested                                                                              |
| The assistant                                               | Prompt injection ("ignore previous instructions") | Question isolated in `<question>` tags with brackets stripped, instructions treat input as data, off-topic refusal, schema-validated output, tool arguments validated |
| The server                                                  | Oversized or malformed input                      | 4 KB body limit, Valibot validation with unknown fields stripped, generic error messages                                                                              |
| Dependencies                                                | Known vulnerabilities                             | Exact versions, `npm audit --audit-level=high` in CI (0 vulnerabilities at release)                                                                                   |

Details and file pointers: [`docs/security.md`](docs/security.md).
