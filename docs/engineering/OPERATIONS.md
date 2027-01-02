# Operations

## Releases
1. Update the version in `package.json`, then add an entry **at the top** of CHANGELOG, VERSION-HISTORY (with Rollback) and the results in TESTING. Update ROADMAP and ISSUES. If what we collect changes, update PRIVACY and `/privacy`.
2. Commit and push to `campaign-crafter-main` in GitHub Desktop. Check CI: a red gate doesn't stop the deploy, so fix it or roll back.
3. Cloudflare deploys. The smoke workflow waits for the new commit, then checks the live site.
4. Tag `vX.Y.Z`.

## Is it healthy?
`GET /api/health` returns `ok`, `degraded` (database failing, or AI asked for but not ready) or `down` (HTTP 503: the agents can't produce the known 2 + 2 + 3 + 2 plan). `visitorKey` is `set` or `missing`; it doesn't change the status, but the smoke test fails without it.

## When something breaks
| Sign | Likely cause | Do |
|---|---|---|
| `down` | A bad release | Roll back |
| `database: failing` | D1 outage, or migrations not applied | Check Cloudflare status; run `npm run deploy` |
| `visitorKey: missing` | The secret was never added, or was added as a build variable. Request limits are weaker without it | Add `VISITOR_HASH_KEY` under Settings → Variables and Secrets |
| `ai: blocked` | Missing key or binding | See `aiMissing` in the health response |
| Visitors see "a lot of requests" | Shared office IP, or a flood | Raise `API_REQUESTS_PER_VISITOR_PER_MINUTE` (code `rate_limited`) or `API_BURST_PER_VISITOR_PER_MINUTE` (code `burst`, in Workers Logs only), or add a Cloudflare rule |
| A visitor quotes a reference | | Look it up ([OBSERVABILITY](OBSERVABILITY.md)) |

## Kill switches
- **All AI:** set `GENERATION_MODE` to `built-in`. The site keeps working.
- **One kind of AI:** set its `..._PER_DAY` to 0.
- **Whole site:** disable the route in Cloudflare.

## Yearly upkeep
Add next year's movable festival dates to `public/js/shared/occasions.js` (a new occasion also needs its words in `src/agents/occasionlines.js`), from two published calendars, and record them in [SOURCES](../../SOURCES.md). The form offers 12 months ahead. Dates now run to the end of 2028, so add the 2029 dates by the end of January 2028. A missing year is reported on the form, not guessed.
