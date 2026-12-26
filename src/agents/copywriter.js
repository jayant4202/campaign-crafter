// Built-in copywriter: writes from the visitor's own words plus the occasion lines. It never invents
// facts, prices or dates. Where a person must supply one, it leaves a [blank] that the checker flags.
// Each angle has several versions, so "Write another version" gives something different.
import { hash, joinList, pick, toTag, upperFirst } from "../../public/js/shared/text.js";
import { MONTHS } from "../../public/js/shared/dates.js";
import { OCCASIONS } from "../../public/js/shared/occasions.js";
import { SECTORS } from "./sectors.js";

const A = {
  intro: [
    (c) => ["Here’s what’s coming up", `What’s coming up at ${c.brand} this ${c.month}`, `${c.month} is here, and we’ve planned it with ${c.audience} in mind. Expect a closer look at ${c.offers}, a few questions for you and some dates worth celebrating.${c.about}`, "What would you like to see more of? Tell us in the comments."],
    (c) => ["Hello from all of us", `New here? Meet ${c.brand}`, `If you’ve just found us, welcome. If you’ve been around a while, thank you for staying.${c.about}\n\nThis month we’re sharing more about ${c.offers} and hearing more from you.`, "Say hello below and tell us how you found us."],
    (c) => ["A fresh month starts here", `${c.month} at ${c.brand} starts now`, `New month, new plans. We’re making space for ${c.audience}: things to try, stories to share and a proper look at ${c.offers}.`, "What’s first on your list this month?"],
  ],
  offer: [
    (c) => [`Meet ${c.offer}`, `A closer look at ${c.offer} from ${c.brand}`, `Let’s talk about ${c.offer}. We put real care into this, and we made it with ${c.audience} in mind.\n\nHave a look, ask us anything, and see if it’s right for you.`, "Details here: [add link]"],
    (c) => ["Made with you in mind", `Why we care so much about ${c.offer}`, `Ask anyone at ${c.brand} what they’re proud of and ${c.offer} will come up quickly. It’s one of the clearest ways we show up for ${c.audience}.`, "Want to know more? Start here: [add link]"],
    (c) => [`Ready for ${c.offer}?`, `${upperFirst(c.offer)}: your questions, answered`, `Thinking about ${c.offer}? Send us the question you’d ask a friend who already knows ${c.brand}. We’ll answer every one in plain words.`, "Ask below, or read more: [add link]"],
  ],
  question: [
    (c) => ["Quick question", `One quick question from ${c.brand}`, `We’d love your help. When you think of ${c.brand}, what’s the first word that comes to mind?\n\nThere are no wrong answers, and we read all of them.`, "One word. Go."],
    (c) => ["This or that?", `This or that, ${c.brand} edition`, `Early start or late finish? Plan it all or see what happens? Bring a friend or go solo?\n\nWe have strong opinions at ${c.brand}, and we suspect ${c.audience} do too.`, "Pick your three and post them below."],
    (c) => ["You choose", `Help ${c.brand} pick what comes next`, `We’re planning our next few posts and you get a say. Should we show you more of ${c.offers}, more behind the scenes, or more from people like you?`, "Vote in the comments."],
  ],
  audience: [
    (c) => ["This one’s for you", `To ${c.audience}, from ${c.brand}`, `This one is for ${c.audience}. You ask the good questions, bring the energy and tell us when we can do better.\n\nEverything we plan at ${c.brand} starts with you.`, "Tag someone who belongs in this post."],
    (c) => ["You make this", `The people behind ${c.brand}? You`, `A brand is only as good as the people around it. To ${c.audience}: thank you for turning up, joining in and spreading the word.`, "How long have you been with us?"],
    (c) => ["Know someone like this?", `Calling ${c.audience}`, `Are you one of the ${c.audience} we keep hearing from? Then you already know what ${c.brand} is about. If you know somebody who’d fit right in, send them our way.`, "Tag them below."],
  ],
  behind: [
    (c) => ["Behind the scenes", `Behind the scenes at ${c.brand}`, `You usually see the finished thing. Today, here’s the part before that: the planning, the second attempts and the people who care about getting it right.`, "What would you like to see up close?"],
    (c) => ["How it comes together", `How things come together at ${c.brand}`, `Good work looks simple from the outside. Behind it, there’s a team at ${c.brand} checking the small details so ${c.audience} don’t have to.`, "Ask us how any part of it works."],
    (c) => ["The people behind it", `Meet the team at ${c.brand}`, `Say hello to [add name], one of the people who make ${c.brand} what it is. Ask them anything you’ve wondered about how we work.`, "Leave them a message below."],
  ],
  story: [
    (c) => ["Your story, please", `Share your ${c.brand} story`, `Everyone who knows ${c.brand} has a story: the first time, the funny time, the one you still tell friends.\n\nWe’d love to hear yours, and with your permission we’ll share a few.`, `Post yours with #${c.tag}`],
    (c) => ["Show us yours", `Show us your ${c.brand} moment`, `Got a photo that says ${c.brand} to you? Blurry ones count. So do old ones.\n\nShare it and tell us what was happening just outside the frame.`, `Tag it #${c.tag} so we can find it.`],
  ],
  tip: [
    (c) => ["Worth saving", `Before you choose: a tip from ${c.brand}`, `Not sure where to begin with ${c.offers}? Start with what you need, not what’s newest. Write down the one thing it has to do well, then ask us about that.`, "Save this for later, and send it to someone deciding."],
    (c) => ["Start small", `Start small. ${c.brand}’s advice for beginners`, `Everyone starts somewhere. Pick one thing, give it a fair try and ask for help early. That’s our advice to ${c.audience}, and we try to follow it too.`, "Which beginner’s tip helped you most?"],
  ],
  nudge: [
    (c) => ["Been meaning to?", `A gentle reminder about ${c.offer}`, `If ${c.offer} has been on your list for a while, consider this your nudge. We’re here to help you get started, and no question is too small.\n\nFrom all of us at ${c.brand}.`, "Take a look: [add link]"],
    (c) => ["Now’s a good time", `Still thinking about ${c.offer}?`, `Take your time. When you’re ready, ${c.brand} will be here to talk through ${c.offer} and help you decide, even if the answer is “not yet”.`, "Message us, or start here: [add link]"],
  ],
  challenge: [
    (c) => ["Make your prediction", `${c.brand} wants your prediction`, `How will ${c.month} end for you? Make one prediction, big or small, and come back at the end of the month to see how close you got.`, "Lock it in below. No editing."],
    (c) => ["Try this with us", `A small challenge from ${c.brand}`, `Here’s one for ${c.audience}: this week, invite one person to join you in something you love. That’s the whole challenge.\n\nTell us who you asked and what they said.`, `Share it with #${c.tag}`],
  ],
  value: [
    (c) => ["What we stand for", `What matters most at ${c.brand}`, `We talk a lot about what we do. Here’s why we do it.${c.about || `\n\nWe want ${c.audience} to feel at home with us, every time.`}`, "What do you look for in a brand you trust?"],
    (c) => ["Why we do this", `Why ${c.brand} does what it does`, `On busy days it helps to remember the point. For us, it’s ${c.audience}, and doing right by them.${c.about}`, "What keeps you going on a busy day?"],
  ],
  thanks: [
    (c) => ["Thank you", `Thank you from ${c.brand}`, `No announcement today, only a thank you. Your comments, messages and honest feedback shape what we do next.\n\nTo ${c.audience}: we notice, and we’re grateful.`, "What should we do more of next month?"],
    (c) => ["That’s a wrap", `Looking back on ${c.month} with ${c.brand}`, `Thank you for spending part of ${c.month} with us. We’ve loved reading your answers, and we’re already planning the next one.`, "What was your favourite post this month?"],
  ],
  ask: [
    (c) => ["Let’s talk", `Talk to ${c.brand}`, `Thinking about working with us, or have a question you haven’t found an answer to? Send a message. A real person at ${c.brand} will read it.`, "Message us, or start here: [add link]"],
    (c) => ["Your next step", `Getting started with ${c.brand}`, `If you’ve been following along and wondering how to begin, here’s the short version: tell us what you need, and we’ll tell you honestly if we can help.`, "Start here: [add link]"],
  ],
};
const TIES = [
  (c) => `From everyone at ${c.brand}, have a wonderful day.`,
  (c) => `To ${c.audience}, and to everyone who makes ${c.brand} what it is: enjoy the day.`,
  (c) => `However you’re spending it, all of us at ${c.brand} are thinking of you.`,
];
const DAY_TIES = [
  (c) => `At ${c.brand}, we’re taking a moment to mark the day with ${c.audience}.`,
  (c) => `All of us at ${c.brand} would love to hear how you’re marking it.`,
  (c) => `From all of us at ${c.brand}, we’re glad to share the day with you.`,
];

export function writePost(slot, profile, variant = 0) {
  const month = MONTHS[Number(slot.date.slice(5, 7)) - 1];
  const seed = hash(`${profile.brand}|${slot.date.slice(0, 7)}`);
  const aud = profile.audiences;
  const c = {
    brand: profile.brand, tag: profile.tag, month,
    audience: aud.length ? pick(aud, slot.voice) : "the people who follow us",
    offer: profile.offers.length ? pick(profile.offers, slot.subject) : "what we do",
    offers: profile.offers.length ? joinList(profile.offers.slice(0, 2)) : "what we do",
    about: profile.about ? `\n\n${profile.about}` : "",
  };
  const base = { ...slot, writer: "built-in", variant };
  if (slot.occasion) {
    const x = OCCASIONS.find((k) => k.id === slot.occasion.id);
    const festive = x.weight === 3;
    return { ...base, headline: x.headline, theme: x.headline.includes(x.name) ? x.headline : `${x.name}: ${x.headline}`, caption: `${x.line}\n\n${pick(festive ? TIES : DAY_TIES, seed + slot.day + variant)(c)}\n\n${x.ask}`, hashtags: [x.tag, c.tag].filter(Boolean) };
  }
  // Lines for the brand's sector come first, then the general ones. Each group starts at a different place per brand.
  const turn = (list) => list.map((_, i) => pick(list, seed + i));
  const own = SECTORS[profile.sector]?.[slot.angle] ?? [];
  const lines = [...turn(own), ...turn(A[slot.angle])];
  const at = (slot.round + variant) % lines.length;
  const [headline, theme, body, cta] = lines[at](c);
  const topic = ["offer", "nudge", "tip"].includes(slot.angle) && profile.offers.length ? toTag(c.offer) : aud.length ? toTag(c.audience) : "";
  return { ...base, headline, theme, general: at < own.length && ["tip", "behind"].includes(slot.angle) ? slot.angle : null, caption: `${body}\n\n${cta}`, hashtags: [...new Set([c.tag, topic])].filter((t) => t && t.length <= 30) };
}
