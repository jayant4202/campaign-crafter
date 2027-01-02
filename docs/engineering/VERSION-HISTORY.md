# Version history

Newest first. Each entry keeps its own rollback plan.

## 0.2.4: tests that wait for Safari (2 January 2027)
**Why:** 0.2.3 went live and works, but two of its browser tests failed in CI.

**For users:** nothing changes.

**For operators:** no new settings, secrets or database changes.

**For engineers:** WebKit scrolls to a focused field one or two frames after `focus()`, and reports a resize slightly late. Chromium and Firefox scrolled at once. After a resize or a focus, use `expect.poll` or a Playwright assertion that waits, never a single `evaluate`.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised:** nothing in the app. Four one-time checks of the same kind were replaced, so CI should need fewer retries.

**Known issues:** as in 0.2.3. See [ISSUES](ISSUES.md).

### Rollback
Return to 0.2.3 in Cloudflare → campaign-crafter → **Deployments → Rollback**. There are no side effects for visitors: only the version number changes. CI fails again if the commit is reverted. The portfolio needs no rollback.

## 0.2.3: tested by six simulated visitors (2 January 2027)
**Why:** the owner asked for people of every skill level to be simulated trying to use, and break, the app. No visitor could harm another, but several could lose their own work or get the wrong calendar.

**For users:** a description and a name are enough. Work is kept as it is typed. "No Sunday" means no Sunday. Instructions to leave something out are followed or questioned. Details are in the [CHANGELOG](../../CHANGELOG.md).

**For operators:** no new settings, secrets or database changes. Visitor hashes for IPv6 change once, so limits restart on release day. `HEAD /api/health` now works for uptime monitors. CI fails on high npm advisories, not only critical ones.

**For engineers:** `analyseBrief` also returns `contact`, `banned`, `noDates`, `quiet` and `tradeNote`. A campaign has an `advice` list, shown with the notice. The words for each occasion moved to `src/agents/occasionlines.js`. The checker loads with the posters, not with the brief page. Use `aria-disabled` for a busy button: `disabled` throws keyboard users off it. `E2E_PORT` moves the browser tests to another port when 8816 is taken.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised:** planning a full month with a long brief fell from about 20 ms to 3 ms on the build Mac, which matters because Cloudflare's free plan allows about 10 ms of processor time per request. Festival captions and the checker no longer download with the brief page, which makes room for the new features within the script budget.

**Known issues:** captions are still general for many trades (CC-17), and the current month can't be planned (CC-18). See [ISSUES](ISSUES.md).

### Rollback
Return to 0.2.2 in Cloudflare → campaign-crafter → **Deployments → Rollback**. Side effects: the faults above come back. Saved calendars open in both versions; an unfinished brief saved by 0.2.3 is ignored, not lost. The portfolio needs no rollback.

## 0.2.2: nothing typed is parsed (26 December 2026)
**Why:** GitHub code scanning has two open alerts.

**For users:** nothing looks different.

**For operators:** no new settings, secrets or database changes.

**For engineers:** `drawPoster` returns artwork only and takes no words. The page adds the words from `posterText`. `artwork()` in `app.js` is the only place that parses SVG: never pass it anything a person typed.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised:** a hostile 4,000-character brief took up to 26 ms in a single pattern; those patterns now take under 2 ms. The escaping helper is gone.

**Known issues:** as in 0.2.1. CC-16 is waiting for the owner's check. See [ISSUES](ISSUES.md).

### Rollback
Return to 0.2.1 in Cloudflare → campaign-crafter → **Deployments → Rollback**. Side effects: the weaknesses above come back. Saved calendars open in both versions. The portfolio needs no rollback.

## 0.2.1: a green CI and a safer test server (26 December 2026)
**Why:** 0.2.0 went live and works, but its CI run failed on two tests, and GitHub code scanning had an open alert.

**For users:** nothing changes.

**For operators:** no new settings, secrets or database changes.

**For engineers:** import `test` from `tests/e2e/helpers.js`, not from Playwright. It retries one stalled WebKit load and notes it in the report. Local runs under GitHub Desktop's Node can differ from CI's Node 24; `node --no-json-stringify-fast-path` copies the difference that caught us out.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised:** the local server lists its files once instead of resolving a path on every request. The live site's code is the same size.

**Known issues:** as in 0.2.0, with CC-16 still to be confirmed. See [ISSUES](ISSUES.md).

### Rollback
Return to 0.2.0 in Cloudflare → campaign-crafter → **Deployments → Rollback**. There are no side effects for visitors: only the version number changes. CI fails again if the commit is reverted. The portfolio needs no rollback.

## 0.2.0: tested to destruction, and captions that know the trade (26 December 2026)
**Why:** the owner asked for a round of trying to break the product. It found one way to lose work, one wrong festival date on the live site, and many smaller faults.

**For users:** saved work is safe when a month begins, and anything replaced can be undone. Post counts are read in far more ways. Captions suit ten kinds of business. Festivals cover 2027 and 2028.

**For operators:** one new setting, `API_BURST_PER_VISITOR_PER_MINUTE` (default 120), already in `wrangler.jsonc`. No new secrets and no database change. AI is still off.

**For engineers:** new files are `src/agents/sectors.js` and `src/lib/burst.js`. `/api/posts/redraft` accepts an optional `avoid` list of themes. `art.js` is loaded on demand.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised**
| Measure | 0.1.2 | 0.2.0 |
|---|---|---|
| Script on the first page, uncompressed | 86.3 KB | 82.5 KB |
| First page in total | 164.2 KB | 160.5 KB |
| Lighthouse, mobile, 3 runs | 100 in every category | 100 in every category |
| Duplicate rewrites in a full month | 61 of 93 | 0 of 720 |
| Rows read by a health check | The whole counter table | One at most |

**Known issues:** CC-1, CC-3, CC-6, CC-8, CC-9, CC-11, CC-14 and CC-15 in [ISSUES](ISSUES.md).

### Rollback
Return to 0.1.2 in Cloudflare → campaign-crafter → **Deployments → Rollback**. Side effects: the faults above come back, including the lost calendar when its month begins and the wrong Makar Sankranti date. The new setting is ignored. The database and secret are untouched, and calendars saved by 0.2.0 still open. The portfolio needs no rollback.

## 0.1.2: privacy, licence and clearer documentation (26 December 2026)
**Why:** the portfolio and Lending Atlas both link to privacy and licence pages; Campaign Crafter didn't. The documents were one flat list, hard to use for anyone who isn't an engineer.

**For users:** Privacy and Licence are in the footer of every page. Text typed into the brief survives a visit to them, and "What we've understood" stays in step with it.

**For product and engineering:** start at [the documentation home](../README.md). Product and engineering have their own sections, and records run newest first.

**For operators:** no new settings, secrets or database changes. Every document except the README, CHANGELOG and SECURITY has moved, so old links to files in `docs/` no longer work.

**Quality:** see the top of [TESTING](TESTING.md).

**Optimised:** removed the CI fallback for a missing `package-lock.json` and its upload step. The two new pages load no script.

**Known issues:** CC-1 to CC-9 and CC-11 in [ISSUES](ISSUES.md).

### Rollback
Return to 0.1.1 in Cloudflare → campaign-crafter → **Deployments → Rollback**. Side effects: `/privacy` and `/licence` return 404 and their footer links disappear. The smoke test then fails on those two pages until the commit is reverted too. Data, the secret and saved calendars are untouched. The portfolio links only to the home page, so it needs no rollback.


## 0.1.1: Safari fix (24 December 2026)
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
| Threat model | Pass | [SECURITY](../../SECURITY.md) |
| Portfolio card, its tests and docs | Pass | Live in portfolio 2.1.0, 25 December 2026 |
| Tried from a phone and a VPN | Not done | Owner |
| Rollback plan | Pass | Below; the portfolio has its own |

### Rollback
There is no earlier version. To withdraw it, disable the `campaign-crafter.apps.jayantgoswami.com` route in Cloudflare. Side effects: the site stops; calendars stay in visitors' browsers; the database and secret remain and cost nothing. No portfolio change is needed, as nothing links to it yet. General procedure: [ROLLBACK](ROLLBACK.md).
