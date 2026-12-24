# Security and privacy

## Report a problem
Contact Jayant Goswami through https://jayantgoswami.com. Please don't open a public issue for a vulnerability.

## Personal data
| Data | Where it goes |
|---|---|
| The brief, captions and approvals | Kept in the visitor's own browser. Sent to the server to create posts, used in memory, **never stored or logged** |
| IP address | Never stored. Turned into a keyed hash that changes daily, used for rate limits |
| Request log | Route, status, timing, country, browser class and the daily hash. Deleted after 30 days |

There are no cookies, accounts or third-party requests. If AI is switched on, the brief is also sent to Cloudflare Workers AI, and Turnstile loads from Cloudflare; update this page and the note under the form first.

**Encryption:** no personal data is stored, so there is nothing to encrypt at rest beyond Cloudflare's own disk encryption. If a later version stores briefs or accounts, add the keyring layer used in the portfolio (`lib/edge/pii.js`) in the same release. Log lines pass through a masking filter as a last defence.

## Threat model
| Threat | Defence | Test |
|---|---|---|
| Script injection through brief or AI text | Text is only inserted as text; poster SVG is escaped; CSP allows no inline script | UT-16, E2E-11 |
| Prompt injection in a brief | Brief is passed as data; output is checked by code, never trusted | AG-11, AG-12 |
| AI invents facts or offers | Checker compares each claim with the brief and sends it to a person | UT-12, AG-10 |
| Running up AI usage | Off by default; needs all prerequisites; bot check; per-visitor and site caps; **fails closed** | API-10 to API-14 |
| Cross-site requests | Origin check; same-origin resource policy | API-06, E2E-24 |
| Flooding | 40 POST requests per visitor per minute; 32 KB body limit | API-06, API-09 |
| SQL injection | Bound parameters only, in one module | `src/db/repo.js` |
| Spreadsheet formula injection in the CSV | Risky cells are prefixed | UT-19 |
| Clickjacking, sniffing | `frame-ancestors 'none'`, `nosniff` on every response | API-07 |
| Error details leaking | Plain message plus trace ID | API-16 |
| Secrets in the repo | gitleaks in the pre-commit hook and CI | CI |

**Accepted for now:** the rate limiter lets requests through if the database is down, because the default writer costs nothing. AI doesn't: it stops.

## AI spend
Workers AI isn't bound in this release, so it can't be called. If it is switched on with the default caps, the worst day is about 9,200 of the free plan's 10,000 daily neurons:

| Use | Cap per day | Neurons (estimate) |
|---|---|---|
| Calendars | 3 | 4,800 |
| Rewrites | 10 | 1,820 |
| Images | 45 | 2,600 |

These are calculations from published prices, not measurements. The allowance is shared by the whole Cloudflare account, so other Workers AI projects reduce it. On the free plan, calls fail once it's used and nothing is billed. **Stay on the free plan**; on a paid plan the same overrun would be charged.

## Secrets
Only `VISITOR_HASH_KEY`, plus `TURNSTILE_SECRET` if AI is on. Both live in Cloudflare's secret store. See [SETUP](docs/SETUP.md).
