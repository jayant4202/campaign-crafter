# Changelog
Newest first. Format: [Keep a Changelog](https://keepachangelog.com). Details per version are in [VERSION-HISTORY](docs/engineering/VERSION-HISTORY.md).

## [0.2.2] - 2026-12-26
Nothing looks different for visitors.

### Security
- Poster words and colour swatches are added to the page as elements. Nothing a person types is parsed as SVG any more.
- Poster colours are rebuilt from numbers, so only a real colour can reach the artwork.
- Reading a brief takes time in step with its length. Some patterns slowed down faster than the text grew.
- The local test server and the tests make up a new key for each run instead of using a fixed one.

### Fixed
- A saved calendar with a damaged poster setting could break the page.

### Removed
- The SVG escaping helper, which nothing needs now.

## [0.2.1] - 2026-12-26
Nothing changes for visitors.

### Security
- The local test server picks from a fixed list of files, so a request can never name a path on disk. It isn't part of the live site.

### Fixed
- The local test server stopped answering after a malformed address.
- A unit test failed in CI only, on Node 24.
- Browser tests failed in CI when WebKit stalled while loading a page from Cloudflare's local server.

### Added
- CI names each failed unit test on the run's summary page.

## [0.2.0] - 2026-12-26
### Added
- Captions written for ten kinds of business, such as sport, coffee, food, fashion and travel. General tips are labelled as not coming from the brief.
- Festival dates for 2028.
- **Back to your calendar** on the brief page, and **Undo** after a sample, a file or a new calendar replaces your work.
- Two tabs now show the same calendar instead of overwriting each other.
- 28 tests for the faults below: 14 unit and 14 in five browsers.

### Changed
- The number of posts is understood in far more ways, such as "10 posts, only on weekdays", "3x per week" and "on the 1st and 15th". A request that contradicts itself gets a question, not a guess.
- The poster code loads with the first calendar, so the brief page loads 4 KB less script.

### Removed
- "Based on the original proof of concept" from the footer.

### Fixed
- **A saved calendar was deleted** when its month began.
- Makar Sankranti was a day early. It is 15 January in 2027 and 2028.
- "Another version" often repeated a post already in the calendar, which blocked approval.
- Brand names lost their first digits ("24 Seven Fitness") or, in Hindi, their vowel signs in hashtags.
- The line about the brand could stop at "Dr.".
- The checker passed a number or offer if it was only part of another word: "free" passed because of "freedom".
- Damaged saved data, a long brand name on a phone, Windows text files, and starting over during a rewrite.
- Posts can be rewritten after their month begins.

### Security
- A flood of requests is refused in memory, before it costs a database read or write.
- A request body is cut off at the limit while it's read, not after.
- Lists and objects sent in place of text are refused. A deeply nested one caused a server error.
- CI actions are pinned to exact commits, and the gitleaks download is verified.

## [0.1.2] - 2026-12-26
### Added
- Privacy and Licence pages, linked from the footer of every page. Privacy is also linked under the brief form.
- `PRIVACY.md`, and a documentation home with separate product and engineering sections.
- A test that fails the build if a documentation link breaks, a document is missing from its index, or versions are out of order.

### Changed
- Documents that record events now run newest first. Reference documents stay by topic.
- `SOURCES.md` moved to the repository root. Other documents moved to `docs/product/` or `docs/engineering/`.
- CI always installs from `package-lock.json`.

### Fixed
- After visiting another page and coming back, a half-written brief kept its text, but "What we've understood" could be blank and a typed brand name could be lost.
- The smoke test could check an old copy of the site just after a deploy. It now waits for five matching answers in a row. Workflow only, live since 25 December.

## [0.1.1] - 2026-12-24
### Fixed
- Calendar posters were blank in Safari on iPhone, iPad and Mac.
- `/api/health` reported the branch name instead of the commit after a deploy started from the Cloudflare dashboard, so the smoke test could never pass.
- A browser test timed out now and then on busy CI machines.

### Added
- `/api/health` reports whether `VISITOR_HASH_KEY` is set, and the smoke test fails if it isn't.
- A test in every browser that each poster can be seen.

## [0.1.0] - 2026-12-24
### Added
- Brief form with live reading of post counts, brand, offers, audience, colours and dates. Accepts a `.txt` file.
- Planner that matches the requested number of posts exactly, week by week.
- Built-in copywriter, code-drawn posters, and a checker that flags unsupported numbers, offers, claims and links.
- Calendar with edit, move, rewrite, undo, approve, CSV export and PNG download.
- Optional Workers AI writer and images, off by default, with daily caps that fail closed.
- Traced requests, 30-day audit log, daily purge, health canary.
- CI gates, smoke test, docs and rollback plan.

### Fixed before release
- Database failure made `/api/health` return 500 instead of "degraded".
- The build restarted itself for ever under `wrangler dev`.
- Two Mother's Day entries shared an ID, so one could be drawn as the other.
- Long words ran off the edge of posters.
- About 1 in 2,000 span IDs were masked as card numbers in logs.
- Moving an occasion post off its date raised no warning.
