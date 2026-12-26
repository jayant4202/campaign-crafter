// Extra lines for common kinds of business, so built-in captions sound less general. None of it comes
// from the brief, so tips and behind-the-scenes posts carry a `general` label and the checker asks for a look.
// To add a sector: a pattern of words that belong to it alone, then lines for tip, question and behind.
const q = (headline, body, cta) => (c) => [headline, `${headline.replace(/[?.]$/, "")}? A question from ${c.brand}`, body, cta];
const t = (headline, body, cta) => (c) => [headline, `${headline}: a tip from ${c.brand}`, `${body}\n\nMore from ${c.brand} soon.`, cta];
const b = (headline, body, cta) => (c) => [headline, `${headline} at ${c.brand}`, body, cta];

export const SECTORS = {
  sport: {
    words: /\b(cricket\w*|football\w*|soccer|tennis|badminton|hockey|basketball|sports?|stadium|athlet\w+)\b/gi,
    tip: [t("Warm up first", "Give yourself a few easy minutes before you go all out. Start slowly, move every joint, and save the big efforts for when you’re warm.", "What’s in your warm-up?"), t("Practise the boring bits", "The basics win more often than the clever stuff. Pick one simple skill and repeat it until you stop thinking about it.", "Which basic are you working on?")],
    question: [q("Play or watch?", "Would you rather be out there playing, or in the stands with something to eat and an opinion on everything?", "Pick a side below."), q("Your match-day ritual?", "Lucky socks? The same seat every time? A breakfast that can’t be changed? Everyone has one, even if they won’t admit it.", "Confess in the comments.")],
    behind: [b("Before the first whistle", "Long before anyone starts playing, there’s kit to pack, a ground to get ready and a plan to argue about.", "What do you want to see from the sidelines?")],
  },
  coffee: {
    words: /\b(coffee\w*|espresso|caf[eé]s?|baristas?|brew\w*|tea|teas|chai)\b/gi,
    tip: [t("Change one thing", "If your cup tastes too sharp or too bitter, change one thing at a time: the grind, the time or the amount. Then you’ll know what made the difference.", "What did you change last?"), t("Keep it fresh", "Store it somewhere cool, dry and dark, with the lid shut. Buy a little, often, and make it while it’s at its best.", "Where do you keep yours?")],
    question: [q("Milk, sugar or neither?", "There’s no wrong answer, but there are strong opinions. How do you take yours?", "Tell us your order."), q("First cup or quiet cup?", "The first one of the day, or the slow one in the afternoon when nobody needs you?", "Which cup do you look forward to?")],
    behind: [b("One more taste", "Tasting is part of the job. We sip, compare notes, disagree politely and then sip again.", "What would you like us to explain?")],
  },
  food: {
    words: /\b(restaurants?|baker\w*|kitchens?|meals?|snacks?|recipes?|dining|chefs?|catering|sweets|desserts?|cakes?)\b/gi,
    tip: [t("Taste as you go", "Season a little, taste, then season again. It’s easier to add than to take away.", "What do you always end up adding?"), t("Read the recipe twice", "Read it once for the idea and once for the timing. Get everything out before you start, and the rest is calmer.", "Do you follow recipes or ignore them?")],
    question: [q("Sweet or savoury?", "You can only choose one for the rest of the week. Which way are you going?", "Defend your answer below."), q("The dish that means home?", "Everyone has one plate of food that feels like home, wherever they eat it.", "What’s yours?")],
    behind: [b("Before the doors open", "The quiet hour is the busy one: chopping, checking, tasting and getting everything where it needs to be.", "What would you like to see being made?")],
  },
  bikes: {
    words: /\b(bikes?|bicycles?|cycling|cyclists?|e-?bikes?)\b/gi,
    tip: [t("Check before you ride", "Air, brakes, chain. A quick look at all three before you set off can save you a long walk home.", "Which one do you always forget?"), t("Look after your chain", "Wipe it, oil it lightly, then wipe off the extra. A clean chain is quieter and lasts longer.", "When did yours last get some attention?")],
    question: [q("Hills or headwind?", "You have to take one of them all the way home. Which is it?", "Choose, and tell us why."), q("Your favourite route?", "The quick one, the quiet one, or the one that goes past somewhere good to eat?", "Share it below.")],
    behind: [b("On the workstand", "Every repair starts the same way: a wash, a careful look and a list. Then the tools come out.", "What have you always wanted to know about your bike?")],
  },
  fashion: {
    words: /\b(fashion|cloth(?:es|ing)|apparel|jewell?ery|sarees?|kurtas?|dresses|footwear|boutiques?)\b/gi,
    tip: [t("Start with what you wear", "Before you buy something new, look at what you reach for every week. Choose things that go with those.", "What do you wear on repeat?"), t("Read the care label", "Cooler washes and air drying are kinder to most clothes. The label knows best, so look before you wash.", "What have you managed to shrink?")],
    question: [q("Colour or black?", "A wardrobe full of colour, or black with everything? Be honest about what’s on your chair right now.", "Tell us below."), q("The piece you’ll never give away?", "It might not fit. It might not be in style. It’s staying anyway.", "What’s the story behind it?")],
    behind: [b("From idea to hanger", "There are sketches, samples, second thoughts and a lot of pins before anything is ready to wear.", "Which step would you like to see?")],
  },
  learning: {
    words: /\b(schools?|academ(?:y|ies)|courses?|tutor\w*|teach(?:ers?|ing)|students?|classes|coaching|workshops?|curriculum)\b/gi,
    tip: [t("Little and often", "A short session most days usually sticks better than one long one at the weekend. Set a small target and stop when you reach it.", "What are you learning at the moment?"), t("Teach it to someone", "Explain what you’ve just learned to a friend, in your own words. The bit you stumble on is the bit to go back to.", "Who would you explain it to?")],
    question: [q("Morning or night?", "When does your brain work best: early, with the house quiet, or late, when everyone else has gone to bed?", "Which are you?"), q("The lesson you still use?", "Not the subject you did best in. The thing somebody taught you that still comes in handy.", "What is it?")],
    behind: [b("Planning the lesson", "A good lesson looks easy from the front row. Behind it are notes, rewrites and one example that finally makes it click.", "What should we explain next?")],
  },
  plants: {
    words: /\b(garden\w*|plants?|nurser(?:y|ies)|florists?|flowers?|seeds|horticultur\w+)\b/gi,
    tip: [t("Check before you water", "Push a finger into the soil first. If it’s still damp below the surface, wait a day and check again.", "Do you water too much or too little?"), t("Follow the light", "Before you choose a plant, watch where the sun falls in your room through the day. Then pick one that likes that spot.", "Which is your sunniest corner?")],
    question: [q("Do you name your plants?", "Some people do. Some people say they don’t, and then you hear them talking to one.", "Introduce us to yours."), q("Flowers or leaves?", "A burst of colour for a while, or something green all year?", "Which would you pick?")],
    behind: [b("The early round", "The day starts with a slow walk: checking leaves, turning pots and seeing what changed overnight.", "What would you like to see growing?")],
  },
  fitness: {
    words: /\b(gyms?|fitness|yoga|pilates|personal train\w+|workouts?)\b/gi,
    tip: [t("Make it easy to start", "Put your kit out the night before and promise yourself only the first few minutes. Starting is the hard part.", "What gets you out of the door?"), t("Rest counts", "Days off are part of the plan. Sleep, eat well and come back ready. If something hurts, stop and ask a professional.", "How do you spend a rest day?")],
    question: [q("Music or silence?", "A loud playlist, a podcast, or nothing but your own breathing?", "What’s on yours?"), q("Alone or together?", "Some people like a quiet corner. Others need a friend who won’t let them cancel.", "Which works for you?")],
    behind: [b("Before the first session", "Lights on, mats out, equipment checked. It’s the calm part of the day, and it doesn’t last long.", "What would you like to see us show?")],
  },
  travel: {
    words: /\b(travel\w*|tours?|tourism|hotels?|homestays?|resorts?|itinerar(?:y|ies)|sightseeing)\b/gi,
    tip: [t("Leave a gap", "Keep one afternoon unplanned. It’s often the one you talk about when you get home.", "What have you found by accident?"), t("Pack, then edit", "Lay everything out, then put some of it back. You’ll be glad on the stairs.", "What do you always pack and never use?")],
    question: [q("Window or aisle?", "The view, or the freedom to stretch your legs?", "Settle this below."), q("Mountains or sea?", "You leave tomorrow and you can only choose one.", "Where are you going?")],
    behind: [b("Before you arrive", "Good trips are built on small checks: the call to confirm, the route tried out, the question nobody thought to ask.", "What do you always want to know before you go?")],
  },
  software: {
    words: /\b(software|saas|apps?|cloud|developers?|cyber ?security|automation|analytics)\b/gi,
    tip: [t("Write the problem down", "Before you compare tools, describe the problem in one plain sentence. If a feature doesn’t help with that sentence, you can ignore it.", "What’s your sentence?"), t("Try it on real work", "A demo always looks tidy. Try a new tool on one small, real task with the people who’ll use it every day.", "What would you test first?")],
    question: [q("Tabs open right now?", "A tidy few, or so many that you can only see the icons? We won’t judge.", "Give us your number."), q("The task you’d hand over?", "If one part of your working week could do itself, which would you choose?", "Tell us below.")],
    behind: [b("Between the releases", "Most of the work is quiet: reading feedback, fixing small things and arguing about the name of a button.", "What would you like us to explain?")],
  },
};

/** The sector the brief's description talks about most. A tie, or no clear words, gives null and the general lines are used. */
export function sectorOf(brief) {
  const text = `${brief.brand}\n${brief.description}`;
  const ranked = Object.entries(SECTORS).map(([id, x]) => ({ id, n: (text.match(x.words) ?? []).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  return ranked.length && ranked[0].n > (ranked[1]?.n ?? 0) ? ranked[0].id : null;
}
