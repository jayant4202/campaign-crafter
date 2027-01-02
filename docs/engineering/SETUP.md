# Setup

## Run locally
Needs Node 22.5 or later.

```bash
npm start
```

This runs the real Worker on Node with an in-memory database, at http://localhost:8815.

To use Cloudflare's own runtime and run the tests:

```bash
npm install
```

```bash
npx playwright install chromium firefox webkit
```

```bash
npm run test:unit
```

```bash
npm run test:e2e
```

Turn on the pre-commit hook once per clone:

```bash
git config core.hooksPath .githooks
```

If you change a dependency, commit `package-lock.json` with it: CI installs exactly what it lists.

## First deployment
Everything happens in GitHub Desktop, GitHub and the Cloudflare dashboard. No Node needed. Do the steps in this order: a deploy with the placeholder database ID fails with code 7404.

1. **Database.** Done for production (ID in `wrangler.jsonc`). To recreate it: Cloudflare → **Storage & databases → D1 → Create**, name `campaign-crafter`. Copy its ID into `database_id` in `wrangler.jsonc`. The tables are created by the first deploy.
2. **Repository.** On github.com, create `campaign-crafter` with a README, no .gitignore and no licence (both are in this folder).
3. **Branch.** On GitHub, **Settings → General → Default branch → rename** `main` to `campaign-crafter-main`.
4. **Upload.** Clone it in GitHub Desktop to an empty folder, copy the clone's hidden `.git` folder into this one, then **File → Add Local Repository** → this folder. Commit everything (this README replaces GitHub's) and push. Check on GitHub that `.github` is there and `node_modules` isn't. Remove the spare clone.
5. **Cloudflare.** **Workers & Pages → Create application → GitHub**, choose `campaign-crafter`:

| Setting | Value |
|---|---|
| Project name | `campaign-crafter` (must match `wrangler.jsonc`) |
| Production branch | `campaign-crafter-main` |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |

   The build command is required: Workers Builds ignores the `build` entry in `wrangler.jsonc`. If the migrations step fails with an authentication error, add **Account · D1 · Edit** to the token under **Settings → Builds → API token**, then retry.
6. **Secret.** Copy a random value, then add it as `VISITOR_HASH_KEY`, type **Secret**, under **Settings → Variables and Secrets**. Not under build variables: the running app can't see those.

```bash
openssl rand -base64 32 | pbcopy
```

7. **Domain.** Under **Settings → Domains & Routes**, confirm `campaign-crafter.apps.jayantgoswami.com`. The deploy creates it.
8. **Check.** Open `/api/health`: `"status":"ok"` and your commit. In GitHub → **Actions → Production smoke test → Run workflow**. The run from the first push fails if Cloudflare wasn't connected within 15 minutes.
9. **Protect the branch.** GitHub → **Settings → Rules → Rulesets**, target `campaign-crafter-main`: *Restrict deletions* and *Block force pushes*. Leave *Require signed commits* and *Require status checks* off, or direct pushes from GitHub Desktop are refused. So check CI after each push: a red gate doesn't stop the deploy.

## Settings
All are Worker variables, read and clamped in `src/config.js`.

| Variable | Default | Range | Meaning |
|---|---|---|---|
| ENVIRONMENT | `production` | | Adds `upgrade-insecure-requests` in production |
| GENERATION_MODE | `built-in` | `built-in`, `workers-ai` | Who writes |
| MAX_POSTS_PER_MONTH | 31 | 1–31 | Largest calendar |
| MONTHS_AHEAD | 12 | 1–12 | Months offered |
| OCCASION_SHARE_PERCENT | 50 | 0–100 | Most of a week that can be occasions |
| MAX_BODY_BYTES | 32768 | 4096–131072 | Request size |
| API_REQUESTS_PER_VISITOR_PER_MINUTE | 40 | 1–10000 | Rate limit for POST requests, counted in the database |
| E2E_PORT (local tests only, a shell variable) | 8816 | Any free port | Where the browser tests run |
| API_BURST_PER_VISITOR_PER_MINUTE | 120 | 10–100000 | Flood guard for all API requests, counted in memory by each instance |
| LOG_RETENTION_DAYS | 30 | 1–365 | Log lifetime |
| ALLOWED_ORIGINS | empty | comma list | Extra sites allowed to call the API |
| WEB_ANALYTICS | false | | Allows Cloudflare Web Analytics in the CSP |
| REQUIRE_TURNSTILE | true | | Bot check before AI |
| TURNSTILE_SITE_KEY | empty | | Public key |
| TEXT_MODEL | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | | |
| IMAGE_MODEL | `@cf/black-forest-labs/flux-1-schnell` | | |
| AI_MAX_OUTPUT_TOKENS | 3500 | 256–6000 | Per call |
| AI_IMAGE_STEPS | 4 | 1–8 | |
| AI_POSTS_PER_CAMPAIGN | 16 | 1–31 | The rest use the built-in writer |
| AI_TIMEOUT_MS | 45000 | 1000–120000 | |
| MAX_REWRITES | 1 | 0–3 | Checker rounds |
| AI_CAMPAIGNS_PER_VISITOR_PER_DAY / AI_CAMPAIGNS_PER_DAY | 1 / 3 | 0–20 / 0–500 | |
| AI_REWRITES_PER_VISITOR_PER_DAY / AI_REWRITES_PER_DAY | 4 / 10 | 0–100 / 0–2000 | |
| AI_IMAGES_PER_VISITOR_PER_DAY / AI_IMAGES_PER_DAY | 12 / 45 | 0–200 / 0–5000 | |

**Secrets:** `VISITOR_HASH_KEY` (always), `TURNSTILE_SECRET` (AI only). **Bindings:** `DB`, `ASSETS`, and `AI` (AI only).

`npm run dev:e2e` sets `ENVIRONMENT=test` and a high rate limit. Production uses the defaults above.

## Switching AI on (not done yet)
Do a trial first; quality on a real model is unknown. Stay on the free plan.
1. Create a Turnstile widget for the site. Put its site key in `wrangler.jsonc`.
2. Set its secret:

```bash
npx wrangler secret put TURNSTILE_SECRET
```

3. In `wrangler.jsonc`, uncomment `"ai"` and set `GENERATION_MODE` to `workers-ai`.
4. Update the `/privacy` page, PRIVACY.md, SECURITY.md and the note under the form, then release.
5. `/api/health` should show `"ai":"on"`. `"blocked"` lists what's missing.
