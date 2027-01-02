// Campaign Crafter interface. All user and generated text is inserted as text, never as HTML.
import { analyseBrief, detectBrand, MARKETS, validateBrief } from "./shared/brief.js";
import { parseCadence } from "./shared/cadence.js";
import { daysIn, iso, longDate, MONTHS, parseMonth, upcomingMonths, WEEKDAYS, weekdayOf } from "./shared/dates.js";
import { missingMoving, occasionsIn, SERIOUS } from "./shared/occasions.js";
import { parsePalette } from "./shared/palette.js";
import { clean, csvCell, hash, joinList, plural } from "./shared/text.js";
import { SAMPLES } from "./samples.js";

const $ = (id) => document.getElementById(id);
const FIELDS = ["description", "brand", "goals", "audience", "outcomes", "cadence", "month", "market", "palette"];
const STORE = "campaign-crafter.v1", DRAFT = "campaign-crafter.draft.v1"; // the calendar, and a brief still being written
const wide = matchMedia("(min-width:1080px)");
let config = { maxPosts: 31, monthsAhead: 12, ai: false, turnstileSiteKey: "" };
const EMPTY = () => ({ brief: null, campaign: null, traceId: "", notice: "" });
let state = EMPTY();
let selected = null, fileName = "", brandTouched = false, autoBrand = "", opener = null, turnstileId = null, approvedAt = 0, leaving = false;
const images = new Map(); // AI images stay in memory: too large for local storage

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else if (v !== null && v !== undefined) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
/** Like h(), for SVG. */
function s(tag, attributes, text = "") {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, v);
  el.textContent = text;
  return el;
}
/** For our own artwork only. Never pass it anything a person typed. */
const artwork = (source) => document.importNode(new DOMParser().parseFromString(source, "image/svg+xml").documentElement, true);
function poster(post, label = "") {
  if (images.has(post.id)) return h("img", { src: images.get(post.id), alt: label });
  const { brand, colors } = state.campaign, el = artwork(drawPoster(post, colors)), words = s("g", { fill: posterInk(post, colors), "font-family": "Gabarito, Figtree, sans-serif" });
  words.append(...posterText(post, brand).map((t) => s("text", { x: t.x, y: t.y, "font-size": t.size, "font-weight": t.weight }, t.text)));
  el.append(words);
  if (label) { el.setAttribute("role", "img"); el.setAttribute("aria-label", label); } else el.setAttribute("aria-hidden", "true");
  return el;
}
let toastTimer;
function toast(message, undo, ms = undo ? 30000 : 4500) {
  clearTimeout(toastTimer);
  $("toast").replaceChildren(h("div", {}, message, undo && h("button", { class: "link", type: "button", onclick: () => { $("toast").replaceChildren(); undo(); } }, "Undo")));
  // Stays while it is being pointed at or has the keyboard, so nobody loses Undo while reaching for it.
  const fade = () => { clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").matches(":hover, :focus-within") ? fade() : $("toast").replaceChildren()), ms); };
  fade();
}
/** Says that something is taking a while, but only if it is. Returns a function that ends it. */
function waiting(message) { const mine = state.campaign, t = setTimeout(() => { if (state.campaign === mine) toast(message, null, 120000); }, 1000); return () => { clearTimeout(t); if ($("toast").textContent === message) $("toast").replaceChildren(); }; }
// The poster code and the checker load with the first calendar: the brief page needs neither.
let drawPoster, posterInk, posterText, checkPost;
async function loadArt() {
  try { [{ drawPoster, posterInk, posterText }, { checkPost }] = await Promise.all([import("./shared/art.js"), import("./shared/checker.js")]); } catch { throw new Error("We couldn’t load the posters. Check your connection and try again."); }
}
const openSaved = (focus) => loadArt().then(() => showCalendar(focus)).catch((e) => { showBrief(); toast(e.message); });
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
/** True for a saved calendar this version can show. Storage can be edited, or left by an older version. */
function usable(s) {
  const c = s?.campaign, text = (v) => typeof v === "string";
  return Boolean(c && s.brief && text(c.brand) && text(s.traceId) && parseMonth(c.month) && Array.isArray(c.steps) && c.steps.every((x) => text(x?.agent) && text(x.summary)) && Array.isArray(c.colors) && c.colors.length === 4 && c.colors.every((x) => /^#[0-9a-f]{6}$/i.test(x))
    && Array.isArray(c.posts) && c.posts.length && c.posts.every((p) => [p?.id, p?.date, p?.theme, p?.caption, p?.headline].every(text) && Number.isInteger(p.day) && Array.isArray(p.hashtags) && p.hashtags.every(text) && Array.isArray(p.findings) && p.findings.every((f) => text(f?.message) && text(f.level))));
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private browsing: works without saving */ } };

const keepDraft = () => { try { if (hasBrief()) localStorage.setItem(DRAFT, JSON.stringify({ ...readForm(), brand: brandTouched ? $("brand").value : "" })); else localStorage.removeItem(DRAFT); } catch { /* works without saving */ } };
const readDraft = () => { try { const d = parse(localStorage.getItem(DRAFT)); return d && typeof d === "object" && FIELDS.every((f) => typeof d[f] === "string") ? d : null; } catch { return null; } };

async function api(path, body) {
  let r;
  try {
    r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(config.ai ? 120000 : 30000) });
  } catch (e) { throw new Error(e.name === "TimeoutError" ? "That took too long. Please try again." : "We couldn’t reach the server. Check your connection and try again."); }
  const data = await r.json().catch(() => null);
  if (r.ok && data) return data;
  const err = new Error(data?.error?.message || "Something went wrong. Please try again.");
  err.fields = data?.error?.fields;
  throw err;
}

// ---------- Brief ----------
const readForm = () => ({ ...Object.fromEntries(FIELDS.map((f) => [f, $(f).value])), fileName });
function fillForm(brief) {
  for (const f of FIELDS) {
    const old = $(f).value;
    $(f).value = brief[f] ?? "";
    if ((f === "month" || f === "market") && !$(f).value) $(f).value = old; // a sample has no month, and a saved month may have passed
  }
  brandTouched = Boolean(brief.brand);
  updateReading();
}
function setMonths() {
  const chosen = $("month").value;
  $("month").replaceChildren(...upcomingMonths(new Date(), config.monthsAhead).map((m) => h("option", { value: m.value }, m.label)));
  if (chosen) $("month").value = chosen;
  if (!$("month").value) $("month").selectedIndex = 0;
}
const hasBrief = () => ["description", "goals", "audience", "outcomes", "cadence"].some((f) => $(f).value.trim());
/** Replaces the form's contents, and offers them back if there was anything to lose. */
function replaceForm(change, message) {
  const before = readForm(), touched = brandTouched, lost = hasBrief();
  change(); keepDraft();
  toast(message, lost && (() => { fillForm(before); fileName = before.fileName; brandTouched = touched; updateReading(); keepDraft(); }));
}

function updateReading() {
  const raw = readForm();
  const found = raw.description.trim() ? detectBrand(raw.description, fileName) : "";
  // A name we didn't fill in was typed, even if the browser put it back without an event. Never replace it.
  if (raw.brand && raw.brand !== autoBrand && raw.brand !== found) brandTouched = true;
  if (!brandTouched) raw.brand = $("brand").value = autoBrand = found;
  const { brief } = validateBrief(raw);
  const p = analyseBrief(brief);
  const month = parseMonth(brief.month);
  const cadence = brief.cadence ? parseCadence(brief.cadence, month, config) : null;
  const palette = parsePalette(brief.palette, hash(p.brand));
  const dates = occasionsIn(month, brief.market).filter((x) => !SERIOUS.has(x.name));
  const skipped = missingMoving(month.year, brief.market);
  const row = (label, ...value) => h("div", {}, h("dt", {}, label), h("dd", {}, ...value));
  $("reading").replaceChildren(h("dl", {},
    row("Posts", !cadence ? "Say how many and we’ll split them by week." : cadence.ok
      ? [`${plural(cadence.total, "post")} in ${MONTHS[month.month - 1]}`, h("div", { class: "weeks" }, cadence.weeks.map((n, i) => h("div", {}, h("strong", {}, String(n)), ["1–7", "8–14", "15–21", `22–${daysIn(month.year, month.month)}`][i]))), ...cadence.notes.map((n) => h("p", { class: "hint" }, n)), !raw.cadence.trim() && h("p", { class: "hint" }, "Our suggestion, until you say how many.")]
      : h("span", { class: "error" }, cadence.error)),
    row("Brand", p.brand || "Add a description to begin."),
    row("Things to promote", p.offers.length ? joinList(p.offers) : "Nothing specific yet. Try “Promote gift cards and weekend classes” in desired outcomes."),
    row("Talking to", p.audiences.length ? joinList(p.audiences) : "Add your audience."),
    (p.banned.length || p.noDates || p.other || p.quiet) && row("Leaving out", joinList([...p.banned.map((w) => `“${w}”`), ...(p.noDates || p.quiet ? ["festivals, unless you name one"] : [])]), p.other && h("p", { class: "hint" }, "We can leave out words, weekdays and festivals. We can’t follow other instructions yet, so check for them yourself.")),
    p.tradeNote && row("Worth checking", p.tradeNote),
    row("Colours", palette.matched ? h("span", { class: "vh" }, joinList(palette.colors)) : brief.palette ? "We didn’t recognise those colours, so this is our suggestion. Try “teal and gold” or “#2546c8”." : "Our suggestion, unless you name some.", h("div", { class: "swatches" }, palette.colors.map((c) => { const box = s("svg", { viewBox: "0 0 44 32", "aria-hidden": "true" }); box.append(s("rect", { width: 44, height: 32, fill: c })); return box; }))),
    row(`Some dates in ${MONTHS[month.month - 1]}`, dates.length ? h("ul", { class: "dates" }, dates.map((d) => h("li", {}, h("span", {}, `${d.day} ${MONTHS[month.month - 1].slice(0, 3)}`), d.evidence === "moves" ? `${d.name} (check date)` : d.name))) : "No major dates on our list.",
      skipped.length ? h("p", { class: "hint" }, `Not listed because ${month.year} dates aren’t confirmed: ${joinList(skipped)}.`) : null)));
}

function showErrors(errors, message) {
  for (const f of FIELDS) {
    const box = $(`${f}-error`);
    if (box) box.textContent = errors[f] ?? "";
    if (errors[f]) $(f).setAttribute("aria-invalid", "true"); else $(f).removeAttribute("aria-invalid");
  }
  $("form-error").hidden = !message;
  $("form-error").textContent = message ?? "";
  const first = FIELDS.find((f) => errors[f]);
  if (first) $(first).focus();
}

/** Takes the error off a field as soon as it's right. */
function clearFixed() {
  const wrong = FIELDS.filter((f) => $(f).hasAttribute("aria-invalid"));
  if (!wrong.length) return;
  const { errors } = validateBrief(readForm());
  for (const f of wrong) if (f === "cadence" || !errors[f]) { $(f).removeAttribute("aria-invalid"); $(`${f}-error`).textContent = ""; }
}
async function submit(event) {
  event.preventDefault();
  const button = $("submit");
  if (button.getAttribute("aria-disabled")) return;
  const { brief, errors } = validateBrief(readForm());
  if (brief.cadence && brief.month) { const c = parseCadence(brief.cadence, parseMonth(brief.month), config); if (!c.ok) errors.cadence = c.error; }
  if (Object.keys(errors).length) return showErrors(errors, null);
  showErrors({}, null);
  // Not “disabled”, which would throw a keyboard user off the button.
  button.setAttribute("aria-disabled", "true");
  const ready = waiting("Creating your calendar…");
  button.textContent = config.ai ? "Writing your posts…" : "Creating…";
  const slow = setTimeout(() => { button.textContent = "Still working. Your brief is safe."; }, 8000);
  try {
    await loadArt();
    const data = await api("/api/campaigns", { brief, turnstileToken: turnstileId !== null ? window.turnstile?.getResponse(turnstileId) : undefined });
    const before = state, kept = new Map(images);
    images.clear();
    state = { brief, campaign: data.campaign, traceId: data.traceId, notice: data.notice ?? "" };
    save();
    try { localStorage.removeItem(DRAFT); } catch { /* nothing saved */ }
    showCalendar(true);
    if (before.campaign) toast("New calendar made. It replaced the last one.", () => { state = before; kept.forEach((v, k) => images.set(k, v)); save(); showCalendar(true); });
  } catch (e) { showErrors(e.fields ?? {}, e.message); if (e.fields ? !Object.keys(e.fields).length : true) $("form-error").focus({ preventScroll: true }); $("form-error").scrollIntoView({ block: "center" }); } finally {
    clearTimeout(slow); ready();
    button.removeAttribute("aria-disabled");
    button.textContent = "Create calendar";
    if (turnstileId !== null) window.turnstile?.reset(turnstileId);
  }
}

async function loadFile(file) {
  if (!file) return;
  if (!/\.txt$/i.test(file.name) || file.size > 20480) { $("file-status").textContent = file.size > 20480 ? "That file is over 20 KB. Paste the important part instead." : "Only .txt files work here. You can also paste the text."; return; }
  const raw = decode(await file.arrayBuffer());
  if (raw.includes("\u0000")) { $("file-status").textContent = "That isn’t a plain text file, even though its name ends in .txt. Paste the text instead."; return; }
  const text = clean(raw, 4000);
  if (!text) { $("file-status").textContent = "That file has no text in it."; return; }
  replaceForm(() => { fileName = file.name; $("description").value = text; $("brand").value = ""; brandTouched = false; updateReading(); }, `${file.name} added.`);
  $("file-status").textContent = clean(raw, 9e5).length > 4000 ? `${file.name} added. Only the first 4,000 characters fit.` : `${file.name} added`;
}
/** Windows Notepad can save text as UTF-16; its first two bytes say so. */
function decode(buffer) {
  const [a, b] = new Uint8Array(buffer);
  return new TextDecoder(a === 0xff && b === 0xfe ? "utf-16le" : a === 0xfe && b === 0xff ? "utf-16be" : "utf-8").decode(buffer);
}

// ---------- Calendar ----------
const posts = () => state.campaign.posts;
const current = () => posts().find((p) => p.id === selected);
const findings = (post) => { const p = analyseBrief(state.brief); return checkPost(post, { brand: p.brand, corpus: p.corpus, year: parseMonth(state.campaign.month).year, banned: p.banned }, posts()); };
const open = (post) => post.findings.filter((f) => f.level !== "note").length;
const statusText = (p) => (p.approved ? "approved" : open(p) ? `${plural(open(p), "thing")} to check` : "ready to review");

function showBrief() { $("view-calendar").hidden = true; closePanel(false); $("back").hidden = !state.campaign; $("view-brief").hidden = false;
  const done = state.campaign ? posts().filter((p) => p.approved).length : 0;
  $("replacing").hidden = !done; $("replacing").textContent = done ? `Creating a calendar replaces the one you have, including ${plural(done, "approved post")}.` : "";
  scrollTo(0, 0); }
function showCalendar(focus) {
  $("view-brief").hidden = true;
  $("view-calendar").hidden = false;
  selected = null;
  $("toast").replaceChildren();
  renderCalendar();
  if (wide.matches) openPost(posts()[0].id, false);
  if (focus) { scrollTo(0, 0); $("calendar-title").focus({ preventScroll: true }); }
}

function renderCalendar() {
  const c = state.campaign;
  const { year, month } = parseMonth(c.month);
  $("calendar-title").textContent = `${MONTHS[month - 1]} ${year} for ${c.brand}`;
  const done = posts().filter((p) => p.approved).length, check = posts().filter((p) => !p.approved && open(p)).length;
  $("calendar-summary").textContent = `${plural(posts().length, "post")}, ${done} approved${check ? `. ${check} ${check === 1 ? "needs" : "need"} a detail from you.` : "."}`;
  $("notice").hidden = !state.notice;
  $("notice").textContent = state.notice;

  const byDay = new Map(posts().map((p) => [p.day, p]));
  const cells = [...Array(weekdayOf(year, month, 1)).fill(null), ...Array.from({ length: daysIn(year, month) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const cell = (day) => {
    if (!day) return h("td", { class: "out" });
    const p = byDay.get(day);
    if (!p) return h("td", { class: "free" }, h("span", { class: "num" }, String(day)));
    return h("td", {}, h("button", { class: "tile", type: "button", "data-id": p.id, "aria-current": String(p.id === selected), onclick: (e) => openPost(p.id, true, e.currentTarget) },
      h("span", { class: "vh" }, `${longDate(p.date)}: ${p.theme}, ${statusText(p)}`), poster(p), h("span", { class: "day", "aria-hidden": "true" }, String(day)), p.approved ? h("span", { class: "mark ok", "aria-hidden": "true" }, "✓") : open(p) ? h("span", { class: "mark", "aria-hidden": "true" }, "!") : null));
  };
  $("calendar").replaceChildren(
    h("table", { class: "month" }, h("thead", {}, h("tr", {}, WEEKDAYS.map((d) => h("th", { scope: "col", abbr: d }, d.slice(0, 3))))),
      h("tbody", {}, Array.from({ length: cells.length / 7 }, (_, w) => h("tr", {}, cells.slice(w * 7, w * 7 + 7).map(cell))))),
    h("ul", { class: "agenda", "aria-label": "Posts in date order" }, [...posts()].sort((a, b) => a.day - b.day).map((p) => h("li", {}, h("button", { type: "button", onclick: (e) => openPost(p.id, true, e.currentTarget) }, h("b", {}, `${p.day} ${MONTHS[month - 1].slice(0, 3)}`), h("span", {}, p.theme, h("span", { "aria-hidden": "true" }, p.approved ? " ✓" : open(p) ? " !" : ""), h("span", { class: "vh" }, `, ${statusText(p)}`)))))));

  $("how").replaceChildren(
    h("p", {}, "Each step is done by a separate agent. The ones that make things never approve their own work, and you have the last word."),
    h("ol", {}, c.steps.map((s) => h("li", {}, h("strong", {}, `${s.agent}: `), s.summary))),
    h("p", {}, c.writer === "built-in" ? "These captions came from the built-in writer, which reuses your brief’s own words. No AI model was used." : c.writer === "ai" ? "These captions were written by an AI model and checked by code. Read them carefully before publishing." : "Some captions were written by an AI model and some by the built-in writer. Each post says which."),
    h("p", {}, "Reference: ", h("code", {}, state.traceId)));
}

/** On a phone an open post covers the page, so the browser's Back should close it rather than leave the site. */
function onBack() {
  const open = document.body.classList.contains("sheet");
  if (open && leaving) history.pushState({ sheet: true }, ""); // another post was opened while the last one was closing
  else if (open && !history.state?.sheet) closePanel();
  leaving = false;
}
function setSheet(on) {
  const modal = on && !wide.matches, was = document.body.classList.contains("sheet");
  if (modal && !history.state?.sheet) history.pushState({ sheet: true }, "");
  else if (was && !modal && history.state?.sheet) { leaving = true; history.back(); }
  document.body.classList.toggle("sheet", modal);
  for (const el of [document.querySelector(".skip"), document.querySelector(".top"), document.querySelector("footer"), document.querySelector(".cal-head"), document.querySelector(".cal-grid>div")]) el.inert = modal;
  if (modal) { $("panel").setAttribute("role", "dialog"); $("panel").setAttribute("aria-modal", "true"); } else { $("panel").removeAttribute("role"); $("panel").removeAttribute("aria-modal"); }
}
function openPost(id, focus, from) {
  selected = id;
  if (from) opener = from.dataset.id ?? null;
  renderCalendar();
  renderPanel();
  $("panel").hidden = false;
  $("panel").scrollTop = 0;
  setSheet(true);
  if (focus) $("panel").querySelector("h2").focus({ preventScroll: true });
}
function closePanel(refocus = true) {
  const id = selected ?? opener;
  selected = null;
  $("panel").hidden = true;
  setSheet(false);
  if (!state.campaign || $("view-calendar").hidden) return;
  renderCalendar();
  if (refocus) document.querySelector(`.tile[data-id="${CSS.escape(id ?? "")}"]`)?.focus();
}

function renderChecks(post) {
  const items = post.findings;
  if (!items.length) return h("ul", { class: "checks clear", id: "checks" }, h("li", {}, "Nothing flagged. Read it once and approve."));
  return h("ul", { class: "checks", id: "checks", "aria-label": "Before you publish" }, items.map((f) => h("li", {}, f.message)));
}
/** After an edit: re-check, refresh the poster and calendar, but leave the field being typed in alone. */
function edited(post) {
  if (post.approved) toast("Changed, so it needs approving again.");
  post.approved = false;
  post.findings = findings(post);
  save();
  renderCalendar();
  $("checks").replaceWith(renderChecks(post));
  $("poster").replaceChildren(poster(post, `Poster: ${post.headline}`));
  renderApprove(post);
}
function renderApprove(post) {
  const n = post.findings.filter((f) => f.level === "confirm" && f.code !== "blank").length;
  $("approve").textContent = post.approved ? "Approved. Undo" : n ? "I’ve checked this. Approve" : "Approve";
  $("approve").classList.toggle("primary", !post.approved);
}
function approve(post) {
  if (!post.approved) {
    const blocker = post.findings.find((f) => f.code === "blank" || f.level === "fix");
    if (blocker) {
      const field = /\[[^\]\n]{2,60}\]/.test(post.theme) ? $("edit-theme") : $("edit-caption"), blank = /\[[^\]\n]{2,60}\]/.exec(field.value);
      toast(blocker.message);
      field.focus({ preventScroll: true });
      if (blank) field.setSelectionRange(blank.index, blank.index + blank[0].length); // typing replaces it
      field.scrollIntoView({ block: "center" });
      return;
    }
  }
  // A second tap straight after approving is a double tap, not a change of mind.
  if (post.approved && Date.now() - approvedAt < 700) return;
  post.approved = !post.approved;
  approvedAt = Date.now();
  save(); renderCalendar(); renderApprove(post);
  toast(!post.approved ? "Approval removed." : posts().every((p) => p.approved) ? "That’s the whole month approved." : "Approved.");
}

function renderPanel() {
  const post = current();
  const list = [...posts()].sort((a, b) => a.day - b.day), at = list.indexOf(post);
  const { year, month } = parseMonth(state.campaign.month);
  const field = (id, label, value, rows, apply, max) => h("div", { class: "field" }, h("label", { for: id }, label),
    rows ? h("textarea", { id, rows: String(rows), maxlength: String(max), oninput: (e) => { apply(e.target.value); edited(post); } }, value) : h("input", { id, type: "text", value, maxlength: String(max), oninput: (e) => { apply(e.target.value); edited(post); } }));
  const plan = parseCadence(state.brief.cadence, { year, month }, config), left = plan.ok ? plan.avoid : [];
  const taken = new Set(posts().filter((p) => p !== post).map((p) => p.day));
  $("panel").replaceChildren(
    h("div", { class: "panel-top" }, h("h2", { tabindex: "-1" }, longDate(post.date)), h("div", {},
      h("button", { class: "icon", type: "button", "aria-label": "Previous post", disabled: at === 0, onclick: () => openPost(list[at - 1].id, true) }, "←"),
      h("button", { class: "icon", type: "button", "aria-label": "Next post", disabled: at === list.length - 1, onclick: () => openPost(list[at + 1].id, true) }, "→"),
      h("button", { class: "icon", type: "button", "aria-label": "Close post", onclick: () => closePanel() }, "×"))),
    h("div", { class: "poster", id: "poster" }, poster(post, `Poster: ${post.headline}`)),
    h("div", { class: "panel-tools" }, h("button", { class: "link", type: "button", onclick: () => download(post) }, "Download poster"),
      config.ai && h("button", { class: "link", type: "button", id: "ai-image", onclick: () => makeImage(post) }, images.has(post.id) ? "Use the poster instead" : "Make an AI image")),
    renderChecks(post),
    field("edit-theme", "Theme", post.theme, 2, (v) => { post.theme = v; }, 160),
    field("edit-caption", "Caption", post.caption, 9, (v) => { post.caption = v; }, 2500),
    h("div", { class: "panel-tools under" }, h("button", { class: "link", type: "button", id: "redraft", onclick: () => rewrite(post) }, "Write another version"), h("button", { class: "link", type: "button", onclick: () => copy(post) }, "Copy caption")),
    field("edit-tags", "Hashtags", post.hashtags.map((t) => `#${t}`).join(" "), 0, (v) => { post.hashtags = v.split(/[\s,]+/).map((t) => t.replace(/[^\p{L}\p{M}\p{N}_]/gu, "")).filter(Boolean); }, 200),
    field("edit-headline", "Words on the poster", post.headline, 0, (v) => { post.headline = v; }, 60),
    h("div", { class: "field" }, h("label", { for: "edit-day" }, "Date"), h("select", { id: "edit-day", onchange: (e) => move(post, Number(e.target.value)) },
      Array.from({ length: daysIn(year, month) }, (_, i) => i + 1).filter((d) => !taken.has(d)).map((d) => h("option", { value: String(d), selected: d === post.day }, `${longDate(iso(year, month, d))}${left.includes(weekdayOf(year, month, d)) ? " (a day you left out)" : ""}`)))),
    h("p", { class: "meta" }, post.goal && h("span", {}, `Goal: ${post.goal}`), h("span", {}, post.writer === "ai" ? "Written by AI" : "Written by the built-in writer")),
    h("div", { class: "panel-actions" }, h("button", { class: "btn", type: "button", id: "approve", onclick: () => approve(post) })));
  renderApprove(post);
}

function move(post, day) {
  const { year, month } = parseMonth(state.campaign.month);
  post.day = day; post.date = iso(year, month, day); post.approved = false;
  post.findings = findings(post);
  save(); openPost(post.id, false);
  $("edit-day").focus({ preventScroll: true });
  toast(`Moved to ${longDate(post.date)}.`);
}
async function rewrite(post) {
  const mine = state.campaign;
  const button = $("redraft");
  if (button.getAttribute("aria-disabled")) return;
  button.setAttribute("aria-disabled", "true"); button.textContent = "Writing…";
  const ready = waiting("Writing another version…"), again = () => { if (selected === post.id) { openPost(post.id, false); $("redraft").focus({ preventScroll: true }); } else renderCalendar(); };
  try {
    const { post: next, notice } = await api("/api/posts/redraft", { brief: state.brief, postId: post.id, variant: (post.variant ?? 0) + 1, avoid: posts().map((p) => p.theme) });
    if (state.campaign !== mine) return; // started over, or made a new calendar, while waiting
    const before = { ...post };
    // Keep the date and design the person already has; take only the new words.
    Object.assign(post, { theme: next.theme, caption: next.caption, headline: next.headline, hashtags: next.hashtags, scene: next.scene, writer: next.writer, variant: next.variant, general: next.general, approved: false });
    post.findings = findings(post);
    save(); ready();
    again();
    toast(notice || "New version written.", () => { if (state.campaign !== mine) return; Object.assign(post, before); save(); again(); });
  } catch (e) { toast(e.message); } finally { ready(); const b = $("redraft"); if (b) { b.removeAttribute("aria-disabled"); b.textContent = "Write another version"; } }
}
async function makeImage(post) {
  const mine = state.campaign;
  if (images.delete(post.id)) return openPost(post.id, false);
  const button = $("ai-image");
  button.disabled = true; button.textContent = "Making the image…";
  try { const { image } = await api("/api/images", { brief: state.brief, headline: post.headline, scene: post.scene }); if (state.campaign !== mine) return; images.set(post.id, image); if (selected === post.id) openPost(post.id, false); } catch (e) { toast(e.message); button.disabled = false; button.textContent = "Make an AI image"; }
}

const fullCaption = (p) => `${p.caption}\n\n${p.hashtags.map((t) => `#${t}`).join(" ")}`.trim();
async function copy(post) {
  try { await navigator.clipboard.writeText(fullCaption(post)); toast("Caption and hashtags copied."); } catch { $("edit-caption").select(); toast("Copying is blocked here. The caption is selected, so you can copy it yourself."); }
}
function saveFile(blob, name) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "campaign";
async function download(post) {
  try {
    const { colors, brand } = state.campaign;
    const img = new Image();
    img.src = images.get(post.id) ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawPoster(post, colors))}`;
    await img.decode();
    const canvas = h("canvas"); canvas.width = canvas.height = 1080;
    const g = canvas.getContext("2d");
    g.drawImage(img, 0, 0, 1080, 1080);
    if (!images.has(post.id)) {
      // The words are painted here because an SVG used as an image can't reach the page's fonts.
      await document.fonts.load("800 100px Gabarito");
      g.fillStyle = posterInk(post, colors);
      for (const t of posterText(post, brand)) { g.font = `${t.weight} ${t.size}px Gabarito, sans-serif`; g.fillText(t.text, t.x, t.y); }
    }
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    saveFile(blob, `${slug(brand)}-${post.date}.png`);
  } catch { toast("The poster couldn’t be saved in this browser."); }
}
function exportCsv() {
  const rows = [["Date", "Status", "Theme", "Caption", "Hashtags", "Poster words", "Goal", "To check"], ...[...posts()].sort((a, b) => a.day - b.day).map((p) => [p.date, p.approved ? "Approved" : "Draft", p.theme, p.caption, p.hashtags.map((t) => `#${t}`).join(" "), p.headline, p.goal, p.approved ? "" : p.findings.map((f) => f.message).join(" ")])];
  saveFile(new Blob(["\ufeff", rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `${slug(state.campaign.brand)}-${state.campaign.month}.csv`);
  const drafts = posts().filter((p) => !p.approved).length;
  toast(drafts ? `Exported. ${plural(drafts, "post")} still marked as draft.` : "Exported.");
}
function restart() {
  const before = state;
  state = EMPTY();
  try { localStorage.removeItem(STORE); localStorage.removeItem(DRAFT); } catch { /* nothing saved */ }
  showBrief();
  $("form").reset(); fileName = ""; brandTouched = false; $("file-status").textContent = "or drop it here"; updateReading(); $("brief-title").focus({ preventScroll: true });
  toast("Cleared.", () => { state = before; save(); fillForm(state.brief); showCalendar(true); });
}

function loadTurnstile() {
  window.onTurnstileReady = () => { turnstileId = window.turnstile.render("#turnstile", { sitekey: config.turnstileSiteKey }); };
  document.head.append(h("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady", async: true }));
}


function start() {
  setMonths();
  $("market").append(...Object.entries(MARKETS).map(([v, l]) => h("option", { value: v }, l)));
  SAMPLES.forEach((s) => $("samples").append(h("button", { class: "link", type: "button", onclick: () => { showErrors({}, null); replaceForm(() => { fileName = ""; fillForm({ ...s, month: $("month").value }); }, `${s.brand} sample added.`); } }, `Try the ${s.label.toLowerCase()}`)));
  $("form").addEventListener("submit", submit);
  $("form").addEventListener("input", (e) => { if (e.target.id === "brand") brandTouched = Boolean(e.target.value.trim()); updateReading(); keepDraft(); clearFixed(); });
  $("form").addEventListener("paste", (e) => {
    const box = e.target, extra = box.value.length - (box.selectionEnd - box.selectionStart) + (e.clipboardData?.getData("text").length ?? 0) - box.maxLength;
    if (box.maxLength > 0 && extra > 0) toast(`That text was too long, so the last ${plural(extra, "character")} were left out.`, null, 9000);
  });
  $("file").addEventListener("change", (e) => { loadFile(e.target.files[0]); e.target.value = ""; });
  for (const t of ["dragover", "dragleave", "drop"]) $("drop").addEventListener(t, (e) => { e.preventDefault(); $("drop").classList.toggle("over", t === "dragover"); if (t === "drop") loadFile(e.dataTransfer.files[0]); });
  $("edit-brief").addEventListener("click", () => { fillForm(readDraft() ?? state.brief); showBrief(); $("description").focus({ preventScroll: true }); });
  $("back").addEventListener("click", () => openSaved(true));
  $("export").addEventListener("click", exportCsv);
  $("restart").addEventListener("click", restart);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("panel").hidden) closePanel(); });
  $("submit").disabled = false; // off until now, so a tap before this code loads can't send the brief as a plain form
  if (history.state?.sheet) history.replaceState(null, "");
  window.addEventListener("popstate", onBack);
  window.addEventListener("pageshow", updateReading);
  wide.addEventListener("change", () => setSheet(!$("panel").hidden));

  // Another tab changed the calendar: show that one, so two tabs can't overwrite each other's work.
  window.addEventListener("storage", (e) => {
    if (e.key !== STORE && e.key !== null) return;
    const next = parse(e.newValue), here = !$("view-calendar").hidden, ok = usable(next);
    if (!here) { state = ok ? next : EMPTY(); $("back").hidden = !ok; return; } // the brief is open: leave what is being typed alone
    if (!ok) { state = EMPTY(); showBrief(); toast("This calendar was cleared in another tab."); return; }
    const open = selected;
    state = next;
    showCalendar(false);
    if (open && posts().some((p) => p.id === open)) openPost(open, false);
    toast("Updated from another tab.");
  });

  let stored = null;
  try { stored = localStorage.getItem(STORE); } catch { /* storage unavailable */ }
  const saved = parse(stored);
  if (usable(saved)) { state = saved; fillForm(state.brief); openSaved(false); } else if (stored) { try { localStorage.removeItem(STORE); } catch { /* storage unavailable */ } toast("Your saved calendar was damaged and couldn’t be opened. Please make a new one.", null, 9000); }
  else { const draft = readDraft(); if (draft) { fileName = typeof draft.fileName === "string" ? draft.fileName : ""; fillForm(draft); } }
  updateReading();
  fetch("/api/config").then((r) => r.json()).then((c) => { const months = config.monthsAhead; config = { ...config, ...c }; if (config.monthsAhead !== months) setMonths(); updateReading(); $("version").textContent = `Version ${c.version}`; if (c.turnstileSiteKey) loadTurnstile(); if (selected) renderPanel(); }).catch(() => { /* defaults still work */ });
}
start();
