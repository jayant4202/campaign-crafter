# Engineering documentation

For engineers who maintain, review or run Campaign Crafter. New here? Read [ARCHITECTURE](ARCHITECTURE.md), then [SETUP](SETUP.md).

| Document | What it covers |
|---|---|
| **Understand it** | |
| [ARCHITECTURE](ARCHITECTURE.md) | Components, agents, limits and the API |
| [DATA-DICTIONARY](DATA-DICTIONARY.md) | Every table and column, and how long data is kept |
| **Run it** | |
| [SETUP](SETUP.md) | Local setup, first deployment, every setting |
| [OPERATIONS](OPERATIONS.md) | Releases, faults, kill switches, yearly upkeep |
| [OBSERVABILITY](OBSERVABILITY.md) | Logs, traces and useful queries |
| [ROLLBACK](ROLLBACK.md) | When and how to undo a release |
| **Track it** | |
| [TESTING](TESTING.md) | Results by release (newest first), strategy, test catalogue |
| [ISSUES](ISSUES.md) | Open issues, and fixed ones (newest first) |
| [VERSION-HISTORY](VERSION-HISTORY.md) | Every release in detail with its rollback plan, newest first |

Security and privacy: [SECURITY](../../SECURITY.md), [PRIVACY](../../PRIVACY.md). Product reasoning: [DECISIONS](../product/DECISIONS.md).

## Code map
```
src/index.js        gateway: routing, headers, limits, logging, daily purge
src/config.js       the only reader of settings (defaults and safe ranges)
src/agents/         orchestrator, planner, copywriters, art director
src/db/repo.js      all SQL
src/lib/            HTTP, tracing, masking, visitor hash
public/             the site: brief and calendar, /privacy, /licence
public/js/shared/   rules used by both browser and server
migrations/         database changes, add only
scripts/            build, local server, smoke test
tests/              unit, API, browser and documentation tests
```
