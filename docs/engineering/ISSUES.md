# Issues

## Open
Most severe first.

| ID | Issue | Severity | Plan |
|---|---|---|---|
| CC-1 | AI writing and images have never run on a real model; quality and token use are unknown | High, if AI is switched on | Trial within the free allowance, with the owner's approval |
| CC-3 | The demo video's narration wasn't transcribed | Low | Transcribe on request |
| CC-6 | English only. Captions can be edited into another language, but the reader and checker expect English | Low | Later |
| CC-17 | Captions are general for trades without their own lines, such as dental, payroll and children's shops, and seldom follow the goal. Some phrases lack "the" or "our" | Medium | 0.3.0 |
| CC-18 | Planning starts next month; the current month can't be chosen | Medium | 0.3.0 |
| CC-19 | Instructions such as "don't ask questions" can't be followed | Low: the brief page says so | AI trial (CC-1) |
| CC-20 | A new calendar replaces approved posts | Low: said beforehand, and Undo brings them back | 0.3.0 |
| CC-8 | Occasion dates cover India, the UK and a short worldwide list | Low | Add markets on demand |
| CC-9 | On the custom domain, Cloudflare injects a bot-detection script and its analytics beacon. The security policy blocks both, so the browser console shows errors | Low, not visible to visitors | Accepted. Allowing the beacon (`WEB_ANALYTICS`) would break the "no third-party requests" promise in SECURITY; the bot script can't be allowed without weakening the policy |
| CC-11 | The licence allows personal evaluation only and doesn't say who may use the posts people export | Low while it's a demo | Owner to decide, then update LICENSE and `/licence` |
| CC-14 | Playwright's Firefox build crashes (signal 11, inside Firefox's engine) when axe scans the brief page after a calendar has been made. It happens on 0.1.2 too. Other Firefox tests use that screen without trouble | Low: the scan is skipped in Firefox only | Try again after the Playwright update (Dependabot #1) |
| CC-15 | WebKit sometimes never finishes loading a page from Cloudflare's local dev server: about 1 load in 400. None in 1,300 loads from a plain Node server or 30 from the live site, so visitors aren't affected | Low: tests retry one stalled load and report it | Try again after the wrangler and Playwright updates |
| CC-16 | GitHub code scanning alerts 1 and 2. The alert pages need the owner's sign-in, so they were matched by reading the code. 0.2.1 fixed the local server's file paths. 0.2.2 fixed user text reaching an SVG parser, slow patterns and fixed test keys | Low: none could be exploited | Owner confirms both close after the push. If one doesn't, its title and file name say what's left |

## Fixed
Newest first.

| Fixed | Found | Issue | Cause | Guarded by |
|---|---|---|---|---|
| 0.2.4, 2 Jan 2027 | 2 Jan 2027, CI | BRK-11 and BRK-25 failed in the Safari profiles | The tests read the page before WebKit had scrolled or reported the resize. The app was right | BRK-11, BRK-25 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, simulated visitors | "No Sunday" planned only Sundays | The day was found before the "no" | RG-17 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, simulated visitors | A second tab overwrote newer work | The brief page ignored changes from other tabs | BRK-15 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, simulated visitors | An early tap put the brief in the web address | The form worked before its code had loaded | BRK-21 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, simulated visitors | Medical claims passed the check | No rule for them, and claims in the brief were trusted | RG-28 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, simulated visitors | Lost typing, double taps, phone Back, squashed weeks, lost keyboard focus, hidden fields, dropped offers: see [CHANGELOG](../../CHANGELOG.md) | Various | RG-18 to RG-31, BRK-16 to BRK-28 |
| 0.2.3, 2 Jan 2027 | 2 Jan 2027, dependency check | 9 known vulnerabilities in developer tools | Old versions held back by other tools | `npm audit` in CI, now at high |
| 0.2.1, 26 Dec 2026 | 26 Dec 2026, CI | RG-14 failed in CI but passed locally | The test wrote out a list nested 9,000 deep, which Node 24 can't do and the newer engine on the build Mac can | RG-14 sends it as text |
| 0.2.1, 26 Dec 2026 | 26 Dec 2026, code review | The local server never answered a malformed address | An unhandled error in the request handler | RG-15 |
| 0.2.0, 26 Dec 2026 | 26 Dec 2026, code review | CC-12: a saved calendar was deleted once its month began | The month was no longer in the list, and the error handler cleared storage | BRK-01, BRK-02 |
| 0.2.0, 26 Dec 2026 | 24 Dec 2026, code review | CC-4: Makar Sankranti was a day early (14 January, not 15) | Never checked against a calendar | RG-09 |
| 0.2.0, 26 Dec 2026 | 26 Dec 2026, probing | CC-13: rewrites repeated other posts, and many post counts were misread | Rewrites didn't know about the other posts; the count reader knew too few phrasings | RG-01 to RG-03, RG-07, BRK-08 |
| 0.2.0, 26 Dec 2026 | 24 Dec 2026, planned | CC-5: 2028 festival dates missing | Not published when first built | RG-09 |
| 0.2.0, 26 Dec 2026 | 24 Dec 2026, planned | CC-2: built-in captions were general | One set of lines for every business | RG-10 |
| 0.2.0, 26 Dec 2026 | 26 Dec 2026, probing | Brand names, sentences, whole-word checks, files, long names, undo, floods and body size: see [CHANGELOG](../../CHANGELOG.md) | Various | RG-04 to RG-14, BRK-03 to BRK-10 |
| 0.1.2, 26 Dec 2026 | 26 Dec 2026, new browser test | Coming back to a half-written brief could blank the reading (Chrome) or lose a typed brand name (Firefox, Safari) | Browsers put text back without telling the page | E2E-28 |
| 25 Dec 2026, settings | 24 Dec 2026, live check | CC-10: `VISITOR_HASH_KEY` wasn't set, so request limits were weaker | It had to be added as a runtime secret; the owner did so | Smoke test |
| 25 Dec 2026, workflow | 24 Dec 2026, smoke test | "Health has no build commit" straight after a deploy | One Cloudflare location still served the old version | Waits for five matches in a row |
| 0.1.1, 24 Dec 2026 | 24 Dec 2026, live check | Posters blank in Safari | Safari ignores a percentage height inside a button sized by `aspect-ratio` | E2E-26 |
| 0.1.1, 24 Dec 2026 | 24 Dec 2026, live check | Health reported the branch name | Dashboard deploys put it in `WORKERS_CI_COMMIT_SHA` | Smoke test |
| 0.1.1, 24 Dec 2026 | 24 Dec 2026, CI | E2E-22 timed out | Ten page states in a 20 s limit | Limit raised to 60 s |

Fixed before release: see [CHANGELOG](../../CHANGELOG.md).
