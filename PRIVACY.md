# Privacy

Campaign Crafter is a public demo with no accounts. This is the detailed notice; visitors see a shorter one at [/privacy](https://campaign-crafter.apps.jayantgoswami.com/privacy). Change both together. Controls are in [SECURITY](SECURITY.md), and every stored column is in the [data dictionary](docs/engineering/DATA-DICTIONARY.md).

## What is handled, and why
| Data | Why | Protection | Kept for |
|---|---|---|---|
| Brief: brand, goals, audience, colours, dates | To create the calendar | Used in memory; **never stored or logged** on the server | Not kept |
| Unfinished brief, calendar, edits and approvals in the browser | So work is there on the next visit | Stays on the visitor's device | Until "Start over", or the visitor clears site data |
| IP address | Request limits | Never stored or logged by the app. Only a keyed hash that changes daily. For IPv6, only the network part (/64) is hashed | Hash: 30 days in the request log |
| Request details: time, route, result, duration, country, client type | Reliability and security | No query strings, bodies or IP addresses; text is masked | 30 days (`LOG_RETENTION_DAYS`) |
| Totals per calendar: month, market, number of posts | To check counts are right | No brief text | 30 days |

Cloudflare hosts the site. It processes IP addresses and connection details to deliver and protect it, and keeps the app's technical logs for the period set by the hosting account.

There are no cookies, ads or third-party scripts. Cloudflare Web Analytics is off (`WEB_ANALYTICS`). Nothing is sold or used to profile anyone.

## AI
AI writing and images are off, and no model is connected. If they are switched on, the brief goes to Cloudflare Workers AI and a Cloudflare Turnstile check loads. Update this file, the `/privacy` page, the note under the form and SECURITY **before** that release.

## Your choices
- Leave personal details about customers or staff out of the brief.
- Use "Start over" to remove the saved brief and calendar from the browser.

## Contact
Through https://jayantgoswami.com.
