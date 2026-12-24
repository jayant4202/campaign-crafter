// Art director: turns each post into a poster specification. The browser draws it (public/js/shared/art.js),
// so words are always real text and never misspelt inside a picture.
import { hash } from "../../public/js/shared/text.js";
import { parsePalette } from "../../public/js/shared/palette.js";
import { OCCASIONS } from "../../public/js/shared/occasions.js";
import { LAYOUTS } from "../../public/js/shared/art.js";

const SUBJECTS = [
  ["ball", /\b(cricket|football|soccer|tennis|sports?|team|league|stadium|athlet\w*|match)\b/i],
  ["cup", /\b(coffee|tea|caf[eé]|roast\w*|brew\w*|espresso|beans?)\b/i],
  ["plate", /\b(food|restaurant|kitchen|meals?|snacks?|bak\w+|recipes?|dining)\b/i],
  ["bike", /\b(bikes?|bicycles?|cycl\w+)\b/i],
  ["tee", /\b(fashion|cloth\w*|apparel|merch\w*|jerseys?|wear)\b/i],
  ["coin", /\b(bank\w*|financ\w*|loans?|payments?|invest\w*|insur\w*|money|savings?)\b/i],
  ["book", /\b(school|academy|course\w*|learn\w*|educat\w*|train\w*|books?|classes|workshops?)\b/i],
  ["leaf", /\b(garden\w*|plants?|organic|sustainab\w*|farm\w*|green)\b/i],
  ["heart", /\b(health\w*|clinic|care|wellness|charity|fitness|gym|yoga)\b/i],
  ["globe", /\b(travel\w*|tours?|hotels?|trips?|holidays?)\b/i],
  ["bulb", /\b(software|app|tech\w*|platform|digital|ai|cloud|data|saas)\b/i],
];
const score = (text, re) => (text.match(new RegExp(re.source, "gi")) ?? []).length;
/** The subject mentioned most often; `skip` lets an offer look different from the brand’s main motif. */
const subjectOf = (text, skip) => SUBJECTS.filter(([id]) => id !== skip).map(([id, re]) => ({ id, n: score(text, re) })).filter((s) => s.n).sort((a, b) => b.n - a.n)[0]?.id;
const BY_ANGLE = { question: "speech", story: "camera", behind: "camera", thanks: "heart", challenge: "star", tip: "bulb", ask: "speech", audience: "hands" };

export function direct(posts, profile, paletteText) {
  const seed = hash(profile.brand);
  const palette = parsePalette(paletteText, seed);
  const main = subjectOf(profile.corpus) ?? "spark";
  let previous = -1;
  const art = posts.map((p, i) => {
    let motif = BY_ANGLE[p.angle] ?? main;
    if (p.occasion) motif = OCCASIONS.find((x) => x.id === p.occasion.id).motif;
    else if (p.angle === "offer" || p.angle === "nudge") motif = subjectOf(p.theme, main) ?? main;
    let layout = (seed + i * 3 + p.day) % LAYOUTS.length;
    if (layout === previous) layout = (layout + 1) % LAYOUTS.length;
    previous = layout;
    return { ...p, art: { motif, layout: LAYOUTS[layout], tone: i % 4, seed: hash(p.id + profile.brand) % 1000 } };
  });
  return { posts: art, palette };
}

/** Prompt for the optional image model. No words, no logos, no real people. */
export function imagePrompt(post, profile, colors) {
  return `Flat editorial illustration for a social media post. Subject: ${post.scene || post.headline}. Brand context: ${profile.offers.join(", ") || "local business"}. Colour palette: ${colors.slice(0, 3).join(", ")}. Clean composition with one clear focal point. Absolutely no text, letters, numbers, logos, flags, uniforms with badges, deities or recognisable people.`.slice(0, 900);
}
