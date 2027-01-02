# Testing

Latest results are first. Below them: [strategy](#strategy) and the [test catalogue](#catalogue).

## Results by release
Newest first.

### 0.2.4, 2 January 2027, before release
| Check | Result |
|---|---|
| Unit, agent, API, regression and documentation | 88 of 88 passed |
| Browser, five profiles, on Cloudflare's local runtime | 250 of 250 passed in one run |
| The repaired tests and two like them, both Safari profiles, 15 times each | 120 of 120 passed. Before the repair, BRK-25 failed 3 times in 50 on the same Mac |
| BRK-25 with the app's own fix removed | Fails, as it should |
| Frames until a focused field is in view, 120 tries in each profile | Chromium and Firefox 0, WebKit 1 or 2. It always got there |

**Not run yet:** CI on this version, real phones and screen readers, a real AI model.

### 0.2.3, 2 January 2027, before release
| Check | Result |
|---|---|
| Six simulated visitors on 0.2.2 ([PERSONAS](../product/PERSONAS.md)) | All reported. No way found to reach another visitor's data. Their faults are fixed or listed in [ISSUES](ISSUES.md) |
| Unit, agent, API, regression and documentation | 88 of 88 passed |
| Browser, five profiles, on Cloudflare's local runtime | 246 of 250 passed together. The other four, all Firefox, timed out or crashed while the Mac was overloaded; Firefox alone, one test at a time with a 90-second limit, passed 50 of 50 on the same code |
| Lighthouse, mobile, 3 runs | 100 in every category. Script 37 KB of a 90 KB budget, page 102 KB of 200 KB, as sent compressed |
| Smoke script on the local Node server | 27 of 27 passed |
| Known npm advisories (OSV database) | None in 454 packages; 0.2.2 had 9, all in developer tools |
| Time to plan a month with a long daily brief, build Mac | 20.1 ms before, 2.6 ms after |

**Found while testing this release:** "Write another version" followed quickly by "Start over" could remove the **Undo** button. An earlier full run failed on it in one browser only. BRK-07 now checks it in all five, and fails on the old code.

After release: live on `0d2ba5c`, and the production smoke test passed. **CI failed:** BRK-11 and BRK-25 in the Safari profiles, 247 of 250 passed. Fixed in 0.2.4.

**Not run:** real phones and screen readers, a real AI model, processor time on Cloudflare itself.

### 0.2.2, 26 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent, API, regression and documentation | 73 of 73 passed, also with Node 24's JSON behaviour |
| Browser, five profiles, on Cloudflare's local runtime | 180 of 180 passed |
| All 205 text patterns, each with thousands of hostile inputs | None hangs. Every pattern takes under 5 ms at 4,000 characters |
| Smoke script on the local Node server | 27 of 27 passed |
| Stalled links in WebKit | 2 in 726 on Cloudflare's local server, 0 in 816 on a plain Node server (CC-15) |

**Not run yet:** CI and CodeQL on this version, real phones and screen readers, a real AI model.

### 0.2.1, 26 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent, API, regression and documentation | 72 of 72 passed, also with Node 24's JSON behaviour. The pushed 0.2.0 fails RG-14 that way, as it did in CI |
| Browser, five profiles, on Cloudflare's local runtime | 180 of 180 passed |
| Stalled loads in WebKit, Cloudflare's local server | 3 in 1,233 |
| Stalled loads in WebKit, plain Node server | 0 in 1,300 |
| Stalled loads in WebKit, live site | 0 in 30 |
| Smoke script on the local Node server | 27 of 27 passed |

**Not run yet:** CI and CodeQL on this version (both run on push), real phones and screen readers, a real AI model.

### 0.2.0, 26 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent, API, regression and documentation | 71 of 71 passed |
| Browser, five profiles, on Cloudflare's local runtime | 180 of 180 passed (36 × 5) |
| The new tests run against 0.1.2 | All 14 unit tests and 9 of 14 browser tests fail there. The other five guard paths that held up |
| Unstable-test check | Six tests, 5 repeats, 5 profiles: 149 of 150. One WebKit page load stalled (CC-15); alone, that test passed 30 of 30 |
| Accessibility (axe, WCAG 2.2 AA) | 0 violations. The new editing screen isn't scanned in Firefox (CC-14) |
| Lighthouse, mobile, 3 runs | 100 in every category; script 82.5 KB of a 90 KB budget |
| Smoke script on the local Node server | 27 of 27 passed |
| Known npm advisories | None in 394 packages |

After release: live on `0f3e32e` and the production smoke test passed. **CI failed:** RG-14 on Node 24, and E2E-22 in WebKit. The "149 of 150" above was the same stall, wrongly put down to a busy machine. Both are fixed in 0.2.1.

**Not run:** real phones and screen readers, a real AI model, Turnstile with real keys.

**Found while fixing:** an early version of this release could overwrite a typed brand name (E2E-28 caught it, now also BRK-13), and went over the script budget. Both were fixed before release.

### 0.1.2, 26 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent, API and documentation | 57 of 57 passed |
| Browser, five profiles, on Cloudflare's local runtime | 110 of 110 passed (22 × 5) |
| Accessibility (axe, WCAG 2.2 AA) | 0 violations, now including Privacy and Licence |
| Smoke script on the local Node server | 27 of 27 passed |

After release: CI and the production smoke test passed on `0d66ca0`.

**Not run:** real phones and screen readers, a real AI model.

**Bug found and fixed:** returning to a half-written brief could blank the reading or lose a typed brand name (E2E-28).

### 0.1.1, 24 December 2026, before release
| Check | Result |
|---|---|
| Unit, agent and API | 52 of 52 passed |
| Browser, five profiles | 100 of 100 passed (20 × 5) |
| Smoke script on Cloudflare's local runtime | 24 of 25. The failure is expected: that runtime has no `VISITOR_HASH_KEY` |

After release: CI passed on `a5347e9`, and production reports that commit. The live smoke test passed 25 of 26; `VISITOR_HASH_KEY` wasn't set (CC-10). The owner set it on 25 December, and the smoke test then passed on `afeb2c0`.

### 0.1.0 on the live site, 24 December 2026
| Check | Result |
|---|---|
| CI on the released commit | All five jobs passed, including gitleaks, Semgrep, `npm audit` and Lighthouse |
| Smoke script against the custom domain | 24 of 24 passed |
| Sample brief to calendar, desktop Chrome and iPhone Safari profiles | 9 posts in both. **Posters blank in Safari** (fixed in 0.1.1) |
| Smoke workflow's wait for the commit | Can't pass: health reported the branch name (fixed in 0.1.1) |

### 0.1.0, 24 December 2026, before release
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

**Bugs the tests found and fixed:** see "Fixed before release" in the [CHANGELOG](../../CHANGELOG.md), plus a stray capital in audience names, a mismatch between tile names and their visible text, and a dialog role on the wrong element.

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
| RG-01 to RG-03 | `tests/unit/regression.test.mjs` | 45 ways to ask for posts; contradictions questioned; posts on the days asked for |
| RG-04 to RG-10 | same | Brand names, whole sentences, whole-word checks, no duplicate rewrites, emoji, festival dates, sector lines |
| RG-11 to RG-16 | same | Body limit, flood guard, months that have begun, hostile requests, local server files, reading time |
| RG-17 to RG-24 | same | Days to leave out, short briefs, discounts, contact details, markup in names, IPv6, HTTP methods, serious days |
| RG-25 to RG-31 | same | Harder schedules, audiences, every item promoted, restricted claims, instructions to leave out, quiet brands, advertising rules |
| BRK-01 to BRK-14 | `tests/e2e/break.spec.js` | Saved and damaged data, undo, files, server faults, impatient clicks, long names, two tabs, resizing, blocked storage, posters that can't load |
| BRK-15 to BRK-23 | same | Two tabs, damaged saves, drafts, double taps, phone Back, squashed weeks, early taps, long text, slow server |
| BRK-24 to BRK-28 | same | Keyboard focus, zoomed fields, lasting Undo, errors clearing, replacing approved posts, files that aren't text |
| E2E-01 to E2E-13 | `tests/e2e/journey.spec.js` | Brief to approved post, upload, undo, move, reload, CSV, PNG, server fault, HTML injection, AI image button, real font widths |
| E2E-20 to E2E-28 | `tests/e2e/quality.spec.js` | axe on 4 screens, keyboard, 320 to 1440 px, phone dialog, headers, no outside requests or cookies, posters visible, Privacy and Licence pages, brief kept after visiting Privacy |
| DOC-01 to DOC-05 | `tests/unit/docs.test.mjs` | Links resolve, every document is indexed, records run newest first, versions agree, header and footer match on every page |
