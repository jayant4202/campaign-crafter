# Version history

## 0.1.0: first working prototype (not released yet)
**Why:** the original Campaign Crafter exists as a demo video. This makes it something people can try.

**For users:** a brief becomes a month of posts in under a second. Counts match the request, every post can be edited, and nothing unsupported slips by without a flag.

**For operators:** one Worker, one D1 database, one secret (`VISITOR_HASH_KEY`). AI is off and not bound.

**Quality:** 52 unit and API tests, 95 browser tests and 24 smoke checks pass locally. See [TESTING](TESTING.md) for what hasn't been run.

**Optimised:** first release, so this is the baseline: 106 KB page, 40 KB script, no third-party runtime code. Unused code copied from sibling projects was removed.

**Known issues:** CC-1 to CC-8 in [ISSUES](ISSUES.md).

**Launch checklist** (portfolio `docs/PROTOTYPES.md`)

| Item | Status | Evidence, or what's left |
|---|---|---|
| Security headers | Partial | Tested locally; check live |
| No secrets in the repository or page | Partial | Pattern search clean; gitleaks runs in CI |
| Spend and rate limits fail closed | Partial | API-09 to API-14 with a stand-in model |
| Turnstile on the first paid action | Partial | Built and tested; needs keys. No paid action in this release |
| Personal data encrypted, or none stored | Pass | API-04 |
| Threat model | Pass | [SECURITY](../SECURITY.md) |
| Portfolio card, its tests and docs | Not done | After the site is live |
| Tried from a phone and a VPN | Not done | After the site is live |
| Rollback plan | Partial | This project's is below; the portfolio's comes with its card |

### Rollback
There is no earlier version. To withdraw it, disable the `campaign-crafter.apps.jayantgoswami.com` route in Cloudflare. Side effects: the site stops; calendars stay in visitors' browsers; the database and secret remain and cost nothing. No portfolio change is needed, as nothing links to it yet. General procedure: [ROLLBACK](ROLLBACK.md).
