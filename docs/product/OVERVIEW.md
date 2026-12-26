# Overview: what the video shows, and what we built

Source: `CampaignCrafter_Demo.mp4` (1 min 59 s, 1920 × 1080), looked at one frame per second. **The narration was not transcribed**, so anything said but not shown is missing here.

## How the original seems to have been built
| Observation | Evidence level |
|---|---|
| A form takes a company description (`.txt`), goals, audience, outcomes, number of posts, month and an optional palette | Seen |
| It returns a Monday to Sunday calendar; clicking a day opens the image, theme and caption | Seen |
| It is a Streamlit app | Inferred from the layout and "Deploy" menu |
| Several AI agents, built with AutoGen, did the work | Inferred from folder names in the file picker ("Autogen", "Digital_marketing") |
| Images came from a DALL·E-style model | Inferred from their look |

## What the demo got wrong, and the fix here
| In the video | Here |
|---|---|
| 2 + 2 + 3 + 2 posts were asked for (9); 10 were made | Counts are read by code and checked before writing |
| A September calendar promoted the start of an IPL season that had ended | Nothing is stated that the brief doesn't say |
| Garbled words inside images ("CRICKT AICIKET ACADEMY") | Poster words are real text |
| Invented contests and prizes | Offers and claims not in the brief are flagged |
| No way to edit, approve or export | Edit, move, rewrite, approve, CSV and PNG |
| No sign of what the tool had understood | A live reading beside the form |

## Who it's for
Small marketing teams and agencies who plan a month at a time and must review everything before it goes out.

## Deliberately different
- The samples are fictional brands. The original demo used a real team's name.
- The default writer uses no AI model, so the demo is free, instant and can't invent facts. The price is plainer, more general captions than the video shows.
