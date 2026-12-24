# Campaign Crafter

One brief in, a month of social posts out. Describe a brand and what it wants this month, and you get a calendar with a poster and a caption for every post, checked and ready for a person to edit and approve.

This is a working prototype, rebuilt from the demo video of the original Campaign Crafter proof of concept. It is not deployed yet.

![A month of posts for a sample cricket club, with one post open for review](docs/screens/calendar.png)

- **Version:** 0.1.0
- **Planned address:** https://campaign-crafter.apps.jayantgoswami.com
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

Open http://localhost:8815. For tests and deployment, see [SETUP](docs/SETUP.md).

## Good to know
- The **built-in writer** reuses the brief's own words with prepared sentence patterns. It is dependable but not inventive.
- **AI writing and images** (Cloudflare Workers AI) are built and tested with a stand-in model only. They are off, and have never run against a real model.

## Docs
| You need | Read |
|---|---|
| What the original video shows and what we changed | [PRODUCT](docs/PRODUCT.md) |
| How it works | [ARCHITECTURE](docs/ARCHITECTURE.md), [DATA-DICTIONARY](docs/DATA-DICTIONARY.md) |
| Run, configure and deploy it | [SETUP](docs/SETUP.md), [OPERATIONS](docs/OPERATIONS.md), [OBSERVABILITY](docs/OBSERVABILITY.md) |
| Undo a release | [ROLLBACK](docs/ROLLBACK.md) |
| Evidence that it works | [TESTING](docs/TESTING.md), [ISSUES](docs/ISSUES.md) |
| What's next and what changed | [ROADMAP](docs/ROADMAP.md), [VERSION-HISTORY](docs/VERSION-HISTORY.md), [CHANGELOG](CHANGELOG.md) |
| Security, privacy, licences | [SECURITY](SECURITY.md), [SOURCES](docs/SOURCES.md), [LICENSE](LICENSE) |
