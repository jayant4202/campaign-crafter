# Documentation

Pick the section that matches your job. Each has its own index.

| Section | For | Contents |
|---|---|---|
| [Product](product/README.md) | Product managers, marketers, anyone deciding what it should do | Overview, roadmap, personas, decisions |
| [Engineering](engineering/README.md) | Engineers, reviewers, operators | Architecture, setup, operations, testing, issues, version history, rollback |

At the repository root: [README](../README.md), [CHANGELOG](../CHANGELOG.md), [SECURITY](../SECURITY.md), [PRIVACY](../PRIVACY.md), [SOURCES](../SOURCES.md), [LICENSE](../LICENSE).

## In a hurry
| Question | Read |
|---|---|
| What changed in the last release? | Top of [CHANGELOG](../CHANGELOG.md); the detail is at the top of [VERSION-HISTORY](engineering/VERSION-HISTORY.md) |
| What's next, and why? | [ROADMAP](product/ROADMAP.md) |
| Is it tested? | Top of [TESTING](engineering/TESTING.md) |
| What's broken? | [ISSUES](engineering/ISSUES.md) |
| The site is down | [OPERATIONS](engineering/OPERATIONS.md), then [ROLLBACK](engineering/ROLLBACK.md) |

## How these documents are ordered
| Kind | Order | Documents |
|---|---|---|
| Records of what happened | **Newest first** | CHANGELOG, VERSION-HISTORY, results in TESTING, fixed list in ISSUES, DECISIONS |
| Plans | Soonest first: now, next, later | ROADMAP |
| Open problems | Most severe first | Open list in ISSUES |
| Reference | By topic, always describing the current version | Everything else |

Old entries in a record aren't rewritten; add a new one on top. `tests/unit/docs.test.mjs` fails the build if a link breaks, a document is missing from its index, or versions are out of order.
