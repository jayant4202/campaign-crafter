# Version history

## 0.1.1: Safari fix (not released yet)
**Why:** checking 0.1.0 on the live site in an iPhone profile showed a calendar with no posters.

**For users:** posters appear in Safari. It had drawn each one 1080 px tall inside its small tile, so the visible part was empty.

**For operators:** health reports a real commit ID, and `visitorKey` as `set` or `missing`. No new settings and no database change.

**Quality:** 52 unit and API tests and 100 browser tests pass locally. The new test E2E-26 measures every poster in five browser profiles; the old tests only checked that posters existed.

**Optimised:** nothing measurable. Page weight is unchanged.

**Known issues:** CC-1 to CC-9 in [ISSUES](ISSUES.md).

### Rollback
Return to 0.1.0 in Cloudflare → campaign-crafter → **Deployments → Rollback**. Side effects: Safari posters go blank again, and health shows the branch name. Data, the secret and calendars are untouched. The portfolio doesn't link here yet, so only this side rolls back.

## 0.1.0: first working prototype (24 December 2026)
**Why:** the original Campaign Crafter exists as a demo video. This makes it something people can try.

**For users:** a brief becomes a month of posts in under a second. Counts match the request, every post can be edited, and nothing unsupported slips by without a flag.

**For operators:** one Worker, one D1 database, one secret (`VISITOR_HASH_KEY`). AI is off and not bound.

**Quality:** 52 unit and API tests, 95 browser tests and 24 smoke checks pass locally. See [TESTING](TESTING.md) for what hasn't been run.

**Optimised:** first release, so this is the baseline: 106 KB page, 40 KB script, no third-party runtime code. Unused code copied from sibling projects was removed.

**Known issues:** CC-1 to CC-8 in [ISSUES](ISSUES.md).

**Launch checklist** (portfolio `docs/PROTOTYPES.md`)

| Item | Status | Evidence, or what's left |
|---|---|---|
| Security headers | Pass | Live smoke test, 24 December 2026 |
| No secrets in the repository or page | Pass | gitleaks passed in CI |
| Spend and rate limits fail closed | Partial | API-09 to API-14 with a stand-in model |
| Turnstile on the first paid action | Partial | Built and tested; needs keys. No paid action in this release |
| Personal data encrypted, or none stored | Pass | API-04 |
| Threat model | Pass | [SECURITY](../SECURITY.md) |
| Portfolio card, its tests and docs | Not done | Next, once 0.1.1 is live |
| Tried from a phone and a VPN | Not done | Owner, once 0.1.1 is live |
| Rollback plan | Partial | This project's is below; the portfolio's comes with its card |

### Rollback
There is no earlier version. To withdraw it, disable the `campaign-crafter.apps.jayantgoswami.com` route in Cloudflare. Side effects: the site stops; calendars stay in visitors' browsers; the database and secret remain and cost nothing. No portfolio change is needed, as nothing links to it yet. General procedure: [ROLLBACK](ROLLBACK.md).
