# Testing

## Strategy
| Layer | Tool | Covers |
|---|---|---|
| Unit | `node:test` | Post counts, dates, palettes, brief reader, checker, posters, CSV |
| Agents | `node:test`, stand-in AI model | Order, rejection and rewrite, fallback, caps |
| API | `node:test`, real Worker and SQLite | Validation, security, limits, spend, logging, privacy |
| Browser | Playwright on Cloudflare's local runtime | The journey, accessibility, phones, headers, in 5 browser profiles |
| Speed | Lighthouse, mobile | Scores and size budgets |
| Live | `scripts/smoke.sh` | Health, commit, headers, refusals, one real calendar |

Run `npm run test:unit`, `npm run test:e2e`, `npm run lighthouse`, `npm run smoke`. CI runs all but the last on every push; the smoke test runs after each deploy and daily.

## Catalogue
| IDs | File | What must hold |
|---|---|---|
| UT-01 to UT-04 | `tests/unit/shared.test.mjs` | The demo's sentence gives 2 + 2 + 3 + 2; other phrasings; refusals; calendar maths |
| UT-05, UT-06 | same | Occasion dates by market; missing years reported; every entry drawable |
| UT-07 to UT-10 | same | Readable palettes; brief reading; validation |
| UT-11 to UT-15 | same | Checker flags and rejections; moved occasions; plan errors |
| UT-16 to UT-19 | same | Safe posters; words fit; helpers; CSV formulas |
| AG-01 to AG-05 | `tests/unit/agents.test.mjs` | Exact counts for 3 samples × 12 months × 3 markets; 31-post month; nothing invented; rewrites |
| AG-06 to AG-14 | same | AI loop, fallback, outage, caps, prompt fencing, configuration |
| API-01 to API-09 | `tests/unit/api.test.mjs` | Health, tracing, privacy, validation, refusals, headers, rate limit |
| API-10 to API-14 | same | AI caps, fail-closed, bot check, images |
| API-15 to API-19 | same | Rewrites, fault messages, purge, masking, pseudonyms |
| E2E-01 to E2E-13 | `tests/e2e/journey.spec.js` | Brief to approved post, upload, undo, move, reload, CSV, PNG, server fault, HTML injection, AI image button, real font widths |
| E2E-20 to E2E-26 | `tests/e2e/quality.spec.js` | axe on 4 screens, keyboard, 320 to 1440 px, phone dialog, headers, no outside requests or cookies, posters visible |

## Results: 0.1.1, 24 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent and API | 52 of 52 passed |
| Browser, five profiles | 100 of 100 passed (20 × 5) |
| Smoke script on Cloudflare's local runtime | 24 of 25. The failure is expected: that runtime has no `VISITOR_HASH_KEY` |

After release: CI passed on `a5347e9`, and production reports that commit. The live smoke test passed 25 of 26; `VISITOR_HASH_KEY` isn't set (CC-10).

## Results: 0.1.0 on the live site, 24 December 2026
| Check | Result |
|---|---|
| CI on the released commit | All five jobs passed, including gitleaks, Semgrep, `npm audit` and Lighthouse |
| Smoke script against the custom domain | 24 of 24 passed |
| Sample brief to calendar, desktop Chrome and iPhone Safari profiles | 9 posts in both. **Posters blank in Safari** (fixed in 0.1.1) |
| Smoke workflow's wait for the commit | Can't pass: health reported the branch name (fixed in 0.1.1) |

## Results: 0.1.0, 24 December 2026, before release
Run on one Mac, against local servers. Live results are above.

| Check | Result |
|---|---|
| Unit, agent and API | 52 of 52 passed |
| Browser: Chromium, Firefox, WebKit, Pixel 7, iPhone 14 profiles | 95 of 95 passed (19 × 5) |
| Accessibility (axe, WCAG 2.2 AA) | 0 violations on 4 screens, all 5 profiles |
| Smoke script on Cloudflare's local runtime | 24 of 24 passed |
| Worker bundle, dry run | Built |
| Lighthouse 13.6, mobile, 3 runs | Performance 85, 100, 100; everything else 100. The first run was a cold browser start (580 ms blocking) |
| Page weight | 106 KB, of which 40 KB is script (budgets 200 and 90) |

**Not run yet**
- Workers AI with a real model. Every AI test uses a stand-in.
- Turnstile with real keys.
- CI itself, gitleaks, Semgrep and `npm audit`: these tools aren't on the build machine. They run on the first push.
- `lhci` locally. The same budgets were checked through the Lighthouse library.
- Real phones and screen readers.

**Bugs the tests found and fixed:** see "Fixed before release" in the [CHANGELOG](../CHANGELOG.md), plus a stray capital in audience names, a mismatch between tile names and their visible text, and a dialog role on the wrong element.
