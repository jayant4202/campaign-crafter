# Campaign Crafter

One brief in, a month of social posts out. Describe a brand and what it wants this month, and you get a calendar with a poster and a caption for every post, checked and ready for a person to edit and approve.

This is a working prototype, rebuilt from the demo video of the original Campaign Crafter proof of concept. Try it at https://campaign-crafter.apps.jayantgoswami.com.

![A month of posts for a sample cricket club, with one post open for review](docs/screens/calendar.png)

- **Version:** 0.2.0 ([what changed](CHANGELOG.md))
- **Cost to run:** nothing. The default writer uses no AI model, and everything fits Cloudflare's free plan.

## What it does
1. Reads the brief as you type and shows what it understood: posts per week, things to promote, audience, colours and dates.
2. Plans the month. "2 posts a week for two weeks, then 3, then 2" gives exactly 2 + 2 + 3 + 2.
3. Writes a caption and draws a poster for each post, in the brand's colours.
4. Checks every post. Anything it can't support from the brief is flagged for a person.
5. Lets you edit, move, rewrite and approve each post, then export a CSV or a PNG poster.

It never publishes anything. A person approves every post.

## Run it
You need Node 22.5 or later. There is nothing to install for the app itself.

```bash
npm start
```

Open http://localhost:8815. For tests and deployment, see [SETUP](docs/engineering/SETUP.md).

## Good to know
- The **built-in writer** reuses the brief's own words with prepared sentence patterns. It is dependable but not inventive.
- **AI writing and images** (Cloudflare Workers AI) are built and tested with a stand-in model only. They are off, and have never run against a real model.

## Documentation
| You are | Start with |
|---|---|
| In product, marketing or design | [Product docs](docs/product/README.md): overview, roadmap, decisions |
| An engineer, reviewer or operator | [Engineering docs](docs/engineering/README.md): architecture, setup, operations, testing, issues, releases |
| Not sure | [Documentation home](docs/README.md) |

## Licence and privacy
Proprietary software, © 2026 Jayant Goswami, all rights reserved. You may view the code and try the demo; anything else needs written permission. See [LICENSE](LICENSE), [PRIVACY](PRIVACY.md), [SECURITY](SECURITY.md) and [SOURCES](SOURCES.md).
