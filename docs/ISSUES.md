# Known issues

| ID | Issue | Severity | Plan |
|---|---|---|---|
| CC-1 | AI writing and images have never run on a real model; quality and token use are unknown | High, if AI is switched on | Trial within the free allowance, with the owner's approval |
| CC-2 | Built-in captions are general. They mention the brand and offers but know nothing about cricket or coffee | Medium | AI mode, or sector phrase packs |
| CC-3 | The demo video's narration wasn't transcribed | Low | Transcribe on request |
| CC-4 | Makar Sankranti 2027 (14 January) hasn't been checked against a source. The app labels it "check date" | Low | Check before release |
| CC-5 | Most movable 2028 festivals are missing. The form says so | Medium from February 2027 | Add by the end of January 2027 |
| CC-6 | English only. Captions can be edited into another language, but the reader and checker expect English | Low | Later |
| CC-8 | Occasion dates cover India, the UK and a short worldwide list | Low | Add markets on demand |
| CC-9 | On the custom domain, Cloudflare injects a bot-detection script and its analytics beacon. The security policy blocks both, so the browser console shows errors | Low, not visible to visitors | Accepted. Allowing the beacon (`WEB_ANALYTICS`) would break the "no third-party requests" promise in SECURITY; the bot script can't be allowed without weakening the policy |
| CC-10 | `VISITOR_HASH_KEY` isn't set in production, so request limits are weaker | Medium | Owner: add it as a runtime secret |

| Fixed | Found | Issue | Cause | Guarded by |
|---|---|---|---|---|
| 0.1.1 | 24 Dec 2026, live check | Posters blank in Safari | Safari ignores a percentage height inside a button sized by `aspect-ratio` | E2E-26 |
| 0.1.1 | 24 Dec 2026, live check | Health reported the branch name | Dashboard deploys put it in `WORKERS_CI_COMMIT_SHA` | Smoke test |
| 0.1.1 | 24 Dec 2026, CI | E2E-22 timed out | Ten page states in a 20 s limit | Limit raised to 60 s |
| Workflow, after 0.1.1 | 24 Dec 2026, smoke test | "Health has no build commit" straight after a deploy | One Cloudflare location still served the old version | Waits for five matches in a row |

Fixed before release: see [CHANGELOG](../CHANGELOG.md).
