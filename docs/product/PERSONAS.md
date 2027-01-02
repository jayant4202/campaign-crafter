# Personas for hands-on testing

Simulated visitors, from someone who only points and taps to someone who reads the source for fun. Before a release that changes pages or wording, an AI agent plays each one in a real browser, start to finish, and reports what broke and what worked but confused them. They find faults well. They can't tell us whether real customers like the product.

| Persona | Who they are | Device | What they came for |
|---|---|---|---|
| Shanta, 67 | Sells pickles from home. Uses her phone for messages and little else | Small phone, large text | One picture with her pickle on it |
| Imran, 41 | Gym owner between two classes | Phone, patchy signal | A month of posts in three minutes |
| Priya, 28 | Social media manager with four clients | Laptop | A calendar she can hand over today |
| Vikram, 46 | Head of brand, sceptical of AI tools | Laptop | To find the claim that would embarrass him |
| Meera, 38, and Joseph, 59 | Meera uses a screen reader and never a mouse. Joseph has low vision and a tremor | Laptop, zoomed to 400% | To do everything everyone else can |
| Dev, 31 | Reverse engineer | Laptop, developer tools open | To break it, or read someone else's data |

## How each one behaves
- **Shanta** fills in the first box and presses the biggest button. Taps twice to be sure. Presses Back when lost. Stops at words like "outcomes" and "CSV".
- **Imran** types the way he talks, mixing Hindi and English. Taps before the page has loaded, switches apps, loses signal and comes back later.
- **Priya** pastes real briefs, uploads files of every kind, changes her mind after approving and exports everything.
- **Vikram** gives instructions about what *not* to say, tries regulated and sensitive trades, types false claims, and compares what each page says.
- **Meera and Joseph** tab through everything, listen for what changed, zoom in, and need time to reach a button.
- **Dev** edits saved data, opens two tabs, forges requests, tries to get round limits and reads the security page for untrue promises.

## Running a round
1. Give each agent its own copy of the app on its own port, this page, and nothing about known faults.
2. Ask for the steps, what happened, what the persona expected, a screenshot, and whether it happened twice.
3. Reproduce each finding, and check it against [DECISIONS](DECISIONS.md), before changing anything.
4. Add a test for each fault that is fixed. Put the rest in [ISSUES](../engineering/ISSUES.md) or the [ROADMAP](ROADMAP.md).

## Rounds
Newest first.

| Date | Version | What they said | Outcome |
|---|---|---|---|
| 2 Jan 2027 | 0.2.2 | Shanta gave up at five red errors. Imran got only Sundays after saying "no sunday". Priya would rewrite most captions. Vikram got a green tick for a medical cure. Meera lost her place after every rewrite. Dev harmed nobody else, but lost his own work with two tabs | Most fixed in 0.2.3; captions for more trades, the current month and more festivals are planned for 0.3.0 |
