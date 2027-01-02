# Decisions

Newest first. Add new ones at the top.

| Date | Decision | Why | Cost, or when to revisit |
|---|---|---|---|
| 2 Jan 2027 | Only the description and brand name are required | A first-timer met five red errors after one honest sentence | Thinner briefs give plainer posts |
| 2 Jan 2027 | Without contact details in the brief, posts say "Send us a message" instead of "[add link]" | Most small sellers have no website, and the blank stopped them approving | Marketers add their own link |
| 2 Jan 2027 | Cures, guarantees and named rivals are questioned even when the brief says them | The brief isn't proof | One more tap for honest brands |
| 2 Jan 2027 | Brands that speak to people in grief get quiet posts and no festivals | A cheerful template can hurt | Ten lines only, so a month above about 10 posts repeats |
| 2 Jan 2027 | The `workers.dev` address stays on | The live tests use it, because Cloudflare's bot check blocks them on the custom domain | It serves the same public site |
| 26 Dec 2026 | Ask when a post count contradicts itself | A wrong guess gives a wrong calendar; a question takes seconds | One more step for unclear requests |
| 26 Dec 2026 | Sector captions are fixed lines, labelled as general advice | Free, and they can't invent facts about a brand | New sectors are added by hand (`src/agents/sectors.js`) |
| 26 Dec 2026 | Refuse floods in memory, before the database | Protects the free plan's daily database allowance | Each Cloudflare instance counts alone, so it's a ceiling, not an exact limit |
| 26 Dec 2026 | Privacy and Licence are plain pages at `/privacy` and `/licence`, as on the portfolio | They can be linked to directly and work without JavaScript | The header and footer are repeated in three files; a test keeps them the same |
| 24 Dec 2026 | Block the scripts Cloudflare adds to the page | Keeps the promise that no third-party script runs | Errors in the browser console, and no visitor statistics ([CC-9](../engineering/ISSUES.md)) |
| 24 Dec 2026 | The built-in writer is the default; AI is off | Free, instant, and it can't invent facts | Captions are plainer. Revisit after the AI trial |
| 24 Dec 2026 | Browser and server share the same rules (`public/js/shared`) | The live reading, the server and the check after an edit can't disagree | The rules are visible to anyone |
| 24 Dec 2026 | The server recomputes the plan for a rewrite | It never trusts a post sent by the browser | A little more work per request |
| 24 Dec 2026 | Posters are drawn in code | Correct spelling, exact brand colours, no image cost | Less variety than photographs |
| 24 Dec 2026 | Briefs stay in the visitor's browser | Nothing sensitive to protect on the server | No sharing between people or devices. Revisit with shared workspaces |
| 24 Dec 2026 | Movable festivals are listed per year, never calculated | A missing year is reported, not guessed | Yearly upkeep ([OPERATIONS](../engineering/OPERATIONS.md)) |
