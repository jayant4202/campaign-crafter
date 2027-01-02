# Security

## Report a problem
Contact Jayant Goswami through https://jayantgoswami.com. Please don't open a public issue for a vulnerability.

## Personal data
| Data | Where it goes |
|---|---|
| The brief, captions and approvals | Kept in the visitor's own browser. Sent to the server to create posts, used in memory, **never stored or logged** |
| IP address | Never stored. Turned into a keyed hash that changes daily, used for rate limits |
| Request log | Route, status, timing, country, browser class and the daily hash. Deleted after 30 days |

There are no cookies, accounts or third-party requests. The full notice, and what must change before AI is switched on, is in [PRIVACY](PRIVACY.md).

**Encryption:** no personal data is stored, so there is nothing to encrypt at rest beyond Cloudflare's own disk encryption. If a later version stores briefs or accounts, add the keyring layer used in the portfolio (`lib/edge/pii.js`) in the same release. Log lines pass through a masking filter as a last defence.

## Threat model
| Threat | Defence | Test |
|---|---|---|
| Script injection through brief or AI text | Text is only inserted as text; nothing typed is parsed as SVG; CSP allows no inline script | UT-16, E2E-11 |
| Prompt injection in a brief | Brief is passed as data; output is checked by code, never trusted | AG-11, AG-12 |
| AI invents facts or offers | Checker compares each claim with the brief and sends it to a person | UT-12, AG-10 |
| Running up AI usage | Off by default; needs all prerequisites; bot check; per-visitor and site caps; **fails closed** | API-10 to API-14 |
| Cross-site requests | Origin check; same-origin resource policy | API-06, E2E-24 |
| Flooding | 40 POST requests per visitor per minute, counted in the database. Before that, 120 API requests per visitor per minute, counted in memory by each Cloudflare instance. Bodies are cut off at 32 KB while being read | API-06, API-09, RG-11, RG-12 |
| Avoiding limits by changing IPv6 address | A whole /64 network counts as one visitor | RG-22 |
| A brief leaking into the web address | The form can't be sent until the page's code has loaded, and never as a link | BRK-21 |
| Vulnerable developer tools | Fixed versions pinned in `package.json` under `overrides`; CI fails on high advisories | `npm audit` |
| Malformed input | Only text is accepted as text; lists, objects and deep nesting are refused | RG-08, RG-14 |
| SQL injection | Bound parameters only, in one module | `src/db/repo.js` |
| Spreadsheet formula injection in the CSV | Risky cells are prefixed | UT-19 |
| Clickjacking, sniffing | `frame-ancestors 'none'`, `nosniff` on every response | API-07 |
| Error details leaking | Plain message plus trace ID | API-16 |
| Tampered build tools | CI actions pinned to commit IDs; the gitleaks download is checked against its SHA-256 | CI |
| Reading files through the local test server | Serves only files listed at start; never deployed | RG-15 |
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
Only `VISITOR_HASH_KEY`, plus `TURNSTILE_SECRET` if AI is on. Both live in Cloudflare's secret store. See [SETUP](docs/engineering/SETUP.md).
