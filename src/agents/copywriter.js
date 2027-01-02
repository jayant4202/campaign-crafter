// Built-in copywriter: writes from the visitor's own words plus the occasion lines. It never invents
// facts, prices or dates. Where a person must supply one, it leaves a [blank] that the checker flags.
// Each angle has several versions, so "Write another version" gives something different.
import { hash, joinList, pick, toTag, upperFirst } from "../../public/js/shared/text.js";
import { MONTHS } from "../../public/js/shared/dates.js";
import { OCCASIONS } from "../../public/js/shared/occasions.js";
import { linesFor } from "./occasionlines.js";
import { SECTORS } from "./sectors.js";

const A = {
  intro: [
    (c) => ["Here’s what’s coming up", `What’s coming up at ${c.brand} this ${c.month}`, `${c.month} is here, and we’ve planned it with ${c.audience} in mind. Expect a closer look at ${c.offers}, and a few questions for you.${c.about}`, "What would you like to see more of? Tell us in the comments."],
    (c) => ["Hello from all of us", `New here? Meet ${c.brand}`, `If you’ve just found us, welcome. If you’ve been around a while, thank you for staying.${c.about}\n\nThis month we’re sharing more about ${c.offers} and hearing more from you.`, "Say hello below and tell us how you found us."],
    (c) => ["A fresh month starts here", `${c.month} at ${c.brand} starts now`, `New month, new plans. We’re making space for ${c.audience}: things to try, stories to share and a proper look at ${c.offers}.`, "What’s first on your list this month?"],
  ],
  offer: [
    (c) => [`Meet ${c.offer}`, `A closer look at ${c.offer} from ${c.brand}`, `Let’s talk about ${c.offer}. We put real care into this, and we made it with ${c.audience} in mind.\n\nHave a look, ask us anything, and see if it’s right for you.`, c.reach],
    (c) => ["Made with you in mind", `Why we care so much about ${c.offer}`, `Ask anyone at ${c.brand} what they’re proud of and ${c.offer} will come up quickly. It’s one of the clearest ways we show up for ${c.audience}.`, `Want to know more? ${c.reach}`],
    (c) => [`Ready for ${c.offer}?`, `${upperFirst(c.offer)}: your questions, answered`, `Thinking about ${c.offer}? Send us the question you’d ask a friend who already knows ${c.brand}. We’ll answer every one in plain words.`, `Ask us anything below. ${c.reach}`],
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
    (c) => ["The first time", `Do you remember your first time with ${c.brand}?`, `Everybody’s first time is a bit different. Who brought you, what did you expect, and what surprised you?\n\nWe’d like to hear it, long or short.`, "Tell us below."],
    (c) => ["Your words, not ours", `How would you describe ${c.brand}?`, `If a friend asked you about ${c.brand}, what would you say? Be honest. We’d rather hear it in your words than write another line about ourselves.`, "One sentence is plenty."],
    (c) => ["Show us yours", `Show us your ${c.brand} moment`, `Got a photo that says ${c.brand} to you? Blurry ones count. So do old ones.\n\nShare it and tell us what was happening just outside the frame.`, `Tag it #${c.tag} so we can find it.`],
  ],
  tip: [
    (c) => ["Worth saving", `Before you choose: a tip from ${c.brand}`, `Not sure where to begin with ${c.offers}? Start with what you need, not what’s newest. Write down the one thing it has to do well, then ask us about that.`, "Save this for later, and send it to someone deciding."],
    (c) => ["Ask first", `Three questions to ask before you choose`, `What do I need it for? How often will I use it? Who can help if I get stuck? If ${c.brand} can answer all three to your liking, you’re in good shape.`, "Which one would you ask first?"],
    (c) => ["Take a note", `Make a short list, says ${c.brand}`, `Before you decide about ${c.offers}, write down what matters most to you, in order. It makes the choice quicker, and it’s easier to change your mind on paper.`, "What’s at the top of your list?"],
    (c) => ["Start small", `Start small. ${c.brand}’s advice for beginners`, `Everyone starts somewhere. Pick one thing, give it a fair try and ask for help early. That’s our advice to ${c.audience}, and we try to follow it too.`, "Which beginner’s tip helped you most?"],
  ],
  nudge: [
    (c) => ["Been meaning to?", `A gentle reminder about ${c.offer}`, `If you’ve been thinking about ${c.offer} for a while, consider this your nudge. We’re here to help you get started, and no question is too small.\n\nFrom all of us at ${c.brand}.`, c.reach],
    (c) => ["Now’s a good time", `Still thinking about ${c.offer}?`, `Take your time. When you’re ready, ${c.brand} will be here to talk through ${c.offer} and help you decide, even if the answer is “not yet”.`, c.reach],
  ],
  challenge: [
    (c) => ["Make your prediction", `${c.brand} wants your prediction`, `How will ${c.month} end for you? Make one prediction, big or small, and come back at the end of the month to see how close you got.`, "Lock it in below. No editing."],
    (c) => ["Seven days, one habit", `One small habit for a week, with ${c.brand}`, `Pick one small thing you’ve been putting off and do it every day for a week. Nothing heroic. We’ll be cheering you on from ${c.brand}.`, "What’s yours? Write it below so we can ask you later."],
    (c) => ["Say thank you", `Pass it on, from ${c.brand}`, `Think of someone who made your week easier. Tell them today. It takes a minute, and ${c.audience} are good at this.`, "Tag them, or message them quietly."],
    (c) => ["Try this with us", `A small challenge from ${c.brand}`, `Here’s one for ${c.audience}: this week, invite one person to join you in something you love. That’s the whole challenge.\n\nTell us who you asked and what they said.`, `Share it with #${c.tag}`],
  ],
  value: [
    (c) => ["What we stand for", `What matters most at ${c.brand}`, `We talk a lot about what we do. Here’s why we do it.${c.about || `\n\nWe want ${c.audience} to feel at home with us, every time.`}`, "What do you look for in a brand you trust?"],
    (c) => ["A promise", `What you can expect from ${c.brand}`, `Straight answers, and someone who listens. If ${c.brand} ever gets something wrong, tell us, and we’ll try to put it right.`, "What makes you trust a business?"],
    (c) => ["One thing we won’t change", `The one thing ${c.brand} won’t change`, `Plans change and seasons change. Caring about ${c.audience} doesn’t.`, "What would you like us to keep exactly as it is?"],
    (c) => ["Why we do this", `Why ${c.brand} does what it does`, `On busy days it helps to remember the point. For us, it’s ${c.audience}, and doing right by them.${c.about}`, "What keeps you going on a busy day?"],
  ],
  thanks: [
    (c) => ["Thank you", `Thank you from ${c.brand}`, `No announcement today, only a thank you. Your comments, messages and honest feedback shape what we do next.\n\nTo ${c.audience}: we notice, and we’re grateful.`, "What should we do more of next month?"],
    (c) => ["That’s a wrap", `Looking back on ${c.month} with ${c.brand}`, `Thank you for spending part of ${c.month} with us. We’ve loved reading your answers, and we’re already planning the next one.`, "What was your favourite post this month?"],
  ],
  ask: [
    (c) => ["Let’s talk", `Talk to ${c.brand}`, `Thinking about working with us, or have a question you haven’t found an answer to? Send a message. A real person at ${c.brand} will read it.`, c.reach],
    (c) => ["Your next step", `Getting started with ${c.brand}`, `If you’ve been following along and wondering how to begin, here’s the short version: tell us what you need, and we’ll tell you honestly if we can help.`, c.reach],
  ],
};
/** For funeral homes, hospices and others who speak to people in grief. No questions, jokes or calls to share. */
const QUIET = {
  value: [
    (c) => ["Here when you need us", `${c.brand} is here when you need us`, `Some days are hard to plan for. When one comes, ${c.brand} will be here to listen first.${c.about}`, c.reach],
    (c) => ["Taking care, quietly", `How ${c.brand} takes care`, `We try to do the small things properly and quietly, so that you can be with the people who matter.\n\nFrom all of us at ${c.brand}.`, c.reach],
    (c) => ["At your own pace", `No hurry, from ${c.brand}`, `There is no right way to do this, and no timetable. At ${c.brand}, we work at your pace.`, c.reach],
    (c) => ["With respect", `Every family is different, and ${c.brand} respects that`, `Customs, wishes and words differ from family to family. Tell ${c.brand} what matters to yours, and we will follow your lead.`, c.reach],
  ],
  ask: [
    (c) => ["You can ask us anything", `Questions are welcome at ${c.brand}`, `If you are unsure what happens next, you can ask. Someone at ${c.brand} will explain it plainly, for as long as you need.`, c.reach],
    (c) => ["Someone to talk to", `Talk to someone at ${c.brand}`, `You do not have to work it all out alone. A person at ${c.brand} will answer, and will take the time to listen.`, c.reach],
    (c) => ["Before you need to", `Planning ahead with ${c.brand}`, `Some people find it easier to talk things through early. If that is you, ${c.brand} can help, with no obligation.`, c.reach],
    (c) => ["Help with the details", `${c.brand} can help with the details`, `There can be a lot to arrange at a difficult time. Let ${c.brand} know what would help most, and we will begin there.`, c.reach],
  ],
  offer: [
    (c) => ["How we can help", `${upperFirst(c.offer)}, from ${c.brand}`, `If you need ${c.offer}, ${c.brand} can explain what is involved and what your choices are.`, c.reach],
    (c) => ["What to expect", `What to expect: ${c.offer}`, `It can help to know what will happen. ${c.brand} will talk you through ${c.offer} step by step.`, c.reach],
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
    audience: aud.length ? pick(aud, slot.voice) : "people who follow us",
    offer: profile.offers.length ? pick(profile.offers, slot.subject) : "what we do",
    offers: profile.offers.length ? joinList(profile.offers.slice(0, 2)) : "what we do",
    reach: profile.contact ? `${profile.contact}.` : "Send us a message to find out more.",
    about: profile.about ? `\n\n${profile.about}` : "",
  };
  const base = { ...slot, writer: "built-in", variant };
  if (slot.occasion) {
    const x = { ...OCCASIONS.find((k) => k.id === slot.occasion.id), ...linesFor(slot.occasion.id) };
    const festive = x.weight === 3;
    return { ...base, headline: x.headline, theme: x.headline.includes(x.name) ? x.headline : `${x.name}: ${x.headline}`, caption: `${x.line}\n\n${pick(festive ? TIES : DAY_TIES, seed + slot.day + variant)(c)}\n\n${x.ask}`, hashtags: [x.tag, c.tag].filter(Boolean) };
  }
  // Lines for the brand's sector come first, then the general ones. Each group starts at a different place per brand.
  const turn = (list) => list.map((_, i) => pick(list, seed + i));
  const own = profile.quiet ? [] : SECTORS[profile.sector]?.[slot.angle] ?? [];
  const lines = [...turn(own), ...turn((profile.quiet ? QUIET : A)[slot.angle])];
  const at = (slot.round + variant) % lines.length;
  const [headline, theme, body, cta] = lines[at](c);
  const topic = ["offer", "nudge", "tip"].includes(slot.angle) && profile.offers.length ? toTag(c.offer) : aud.length && c.audience.split(" ").length <= 3 && !profile.quiet ? toTag(c.audience) : "";
  return { ...base, headline, theme, general: at < own.length && ["tip", "behind"].includes(slot.angle) ? slot.angle : null, caption: `${body}\n\n${cta}`, hashtags: [...new Set([c.tag, topic])].filter((t) => t && t.length <= 30) };
}
