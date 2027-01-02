# Rollback

## When
Roll back if `/api/health` is `down`, visitors can't create a calendar, or personal data is exposed. For AI trouble only, use the kill switch in [OPERATIONS](OPERATIONS.md) instead.

## How
1. Cloudflare → **Workers & Pages → campaign-crafter → Deployments** → the last good version → **Rollback**. This takes effect in seconds. Or:

```bash
npx wrangler rollback
```

2. In GitHub Desktop, revert the bad commit and push, or the next push redeploys it.

## What a rollback does not undo
- Database changes. Migrations only add, so the older version keeps working.
- Secrets, Turnstile and other dashboard settings.
- Calendars saved in visitors' browsers.
- The portfolio's link. Hide its card separately if the site is down.

## Check it worked
`/api/health` shows the older version and `"status":"ok"`, then:

```bash
npm run smoke
```

## Record it
Add the date, versions, cause and follow-up to [ISSUES](ISSUES.md) and to that version's entry in [VERSION-HISTORY](VERSION-HISTORY.md).

## Versions to return to
0.2.4 can return to 0.2.3, 0.2.3 to 0.2.2, 0.2.2 to 0.2.1, 0.2.1 to 0.2.0, 0.2.0 to 0.1.2, 0.1.2 to 0.1.1, and 0.1.1 to 0.1.0. There is no earlier version than 0.1.0. To withdraw it, disable the `campaign-crafter.apps.jayantgoswami.com` route.
