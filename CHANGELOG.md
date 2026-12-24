# Changelog
Format: [Keep a Changelog](https://keepachangelog.com). Details per version are in [VERSION-HISTORY](docs/VERSION-HISTORY.md).

## [0.1.0] - Unreleased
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
