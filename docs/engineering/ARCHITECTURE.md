# Architecture

```mermaid
flowchart LR
  B[Browser: form, calendar, posters] -->|POST brief| G[Gateway: trace, headers, origin, limits]
  G --> O[Orchestrator]
  O --> A[Brief analyst] --> P[Planner] --> C1{Checker: plan}
  C1 --> W[Copywriter] --> C2{Checker: copy}
  C2 -->|send back with reasons| W
  C2 --> D[Art director] --> C3{Checker: final}
  C3 --> H[Person edits and approves]
  G --> DB[(D1: request log, runs, counters)]
  W -. optional .-> AI[Workers AI]
```

One Cloudflare Worker serves the page and the API. The app has no third-party runtime code.

## Agents
| Agent | Role | File |
|---|---|---|
| Brief analyst | Reads goals, audiences, offers and post counts from plain text | `public/js/shared/brief.js`, `cadence.js` |
| Planner | Maker: picks days and gives each post a job | `src/agents/planner.js` |
| Sector lines | Extra captions for ten kinds of business, chosen from the words in the description | `src/agents/sectors.js` |
| Copywriter | Maker: built-in patterns, or an AI model | `copywriter.js`, `aiwriter.js` |
| Art director | Maker: picks artwork, layout and tone | `artdirector.js` |
| Checker | Checks the plan, each draft and the final set. Plain code, so it can't be argued with | `public/js/shared/checker.js` |
| Orchestrator | Runs the order, retries and fallbacks, and records each step | `orchestrator.js` |

A maker never approves its own work. In AI mode a rejected draft goes back once with reasons, then the built-in writer replaces it. If the model fails, the visitor still gets a full calendar.

Why it works this way: [DECISIONS](../product/DECISIONS.md).

## Limits and scale
Workers scale by themselves. D1 is the shared part: about three writes per calendar. The free plan's daily D1 and Worker request limits are the ceiling; if D1 is unavailable the built-in writer still works. Adding a store later means a new migration, not a change to existing tables.

## Pages
`/` is the app. `/privacy` and `/licence` are plain HTML with no script. All are files in `public/`, served through the Worker so they carry the same security headers and trace ID.

## API
| Route | Does |
|---|---|
| `GET /api/health` | Status, version, commit, canary |
| `GET /api/config` | Public settings |
| `POST /api/campaigns` | Brief to calendar |
| `POST /api/posts/redraft` | Another version of one post |
| `POST /api/images` | AI image; 404 while AI is off |

Errors are `{ "error": { "code", "message", "fields"?, "traceId" } }`.
