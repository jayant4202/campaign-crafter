# Changelog
Format: [Keep a Changelog](https://keepachangelog.com). Details per version are in [VERSION-HISTORY](docs/VERSION-HISTORY.md).

## [Unreleased]
### Fixed
- The smoke test could check an old copy of the site just after a deploy. It now waits for five matching answers in a row. Workflow only; the app is unchanged.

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
