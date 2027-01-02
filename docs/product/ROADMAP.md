# Roadmap

**Vision:** a small team can plan a month of honest, on-brand posts in ten minutes and trust what it's about to publish.

## Measures
| Measure | Target | Today |
|---|---|---|
| Calendars matching the requested count | 100% | 100% in tests |
| Time from sample to calendar | Under 2 s | Under 1 s locally |
| Posts approved per calendar | 70% | Not measured: approvals stay in the browser |
| Cost per month | ₹0 | ₹0 |

The original project's case study reports 65% less creation time. That is a result of the original, not of this prototype.

## Now: 0.2.4
- The faults six simulated visitors found are fixed ([PERSONAS](PERSONAS.md)).
- Instructions to leave something out are followed, or the person is told they weren't.
- Try the live site from a real phone and a VPN (owner).
- Decide who may use the posts people export (CC-11, owner).

## Next: 0.3.0
- **AI trial** on the free allowance: 3 briefs, read by a person, with token use measured (CC-1). Needs the owner's approval.
- Theme picker (Dark, Light, System), as on the portfolio. New prototypes start with it; this one predates the rule.
- The three waiting dependency updates, one at a time, each with green CI first.
- **Plan the current month**, using the days that are left (CC-18). Three of six visitors looked for it first.
- **Captions for more trades**: health, education, children's shops and finance, with a call to action that follows the goal (CC-17).
- More Indian and worldwide festivals, each from two sources (CC-8): Ugadi, Maha Shivratri, Ram Navami, Good Friday, Eid al-Adha, Guru Nanak Jayanti.
- Keep approved posts when the brief changes.
- Read a sample of sector captions with someone from each trade.

## Later
- Per-platform versions (Instagram, LinkedIn, X) with their own limits.
- Calendar file (`.ics`) export, all posters in one download, and poster file names in the CSV.
- Fill the whole form from a file with headings such as Goals and Audience.
- A share button for phones, and your own picture on a poster.
- Hindi captions.
- Shared workspaces with sign-in. This would store personal data, so it brings encryption and a privacy review.
- Paid tier after free trials, if there's demand.

## Bug fixes
See [ISSUES](../engineering/ISSUES.md).

## Risks
| Risk | Response |
|---|---|
| AI captions turn out no better than built-in ones | Keep AI off; add more sector lines |
| The free AI allowance is shared with other projects | Low caps, and automatic fallback |
| A festival date is wrong | "Check date" label; two sources per date, or marked as one |
| Users publish without reading | Blanks block approval; claims are flagged |

## Not planned
Posting to social accounts automatically. A person always publishes.
