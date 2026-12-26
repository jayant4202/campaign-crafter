// Draws a post's poster as SVG from a small specification: palette, motif, layout, headline.
// All artwork is original and drawn in code. User text is escaped and only ever lands in <text>.
import { cut, escapeXml } from "./text.js";
import { contrast, mix, readableOn } from "./palette.js";

export const LAYOUTS = ["rays", "arcs", "bands", "tiles", "horizon"];
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i * 360) / n, i)).join("");
const petal = (n, rx, ry, dist, fill) => ring(n, (a) => `<ellipse cx="0" cy="${-dist}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${a})"/>`);
const star = (r, points = 5, inner = 0.45) => Array.from({ length: points * 2 }, (_, i) => { const a = (Math.PI * i) / points - Math.PI / 2, d = i % 2 ? r * inner : r; return `${(d * Math.cos(a)).toFixed(1)},${(d * Math.sin(a)).toFixed(1)}`; }).join(" ");

// Each motif is drawn around 0,0 inside about ±230. a = main colour, b = second, k = background.
export const MOTIFS = {
  ball: (a, b, k) => `<circle r="210" fill="${a}"/><path d="M-120-172C-40-90-40 90-120 172M-86-192C-4-100-4 100-86 192" fill="none" stroke="${k}" stroke-width="10"/><path d="M-103-182C-22-95-22 95-103 182" fill="none" stroke="${b}" stroke-width="14" stroke-dasharray="6 26" stroke-linecap="round"/><path d="M80-120a150 150 0 0 1 62 90" fill="none" stroke="${b}" stroke-width="16" stroke-linecap="round"/>`,
  cup: (a, b, k) => `<path d="M-170-60H130V60a140 140 0 0 1-140 140h-20A140 140 0 0 1-170 60Z" fill="${a}"/><path d="M130-30h30a60 60 0 0 1 0 130h-44" fill="none" stroke="${a}" stroke-width="30"/><ellipse cx="-20" cy="-60" rx="150" ry="34" fill="${b}"/><ellipse cx="-20" cy="-56" rx="118" ry="21" fill="${k}"/><path d="M-80-130c-30-34 30-48 0-88M-20-130c-30-34 30-48 0-88M40-130c-30-34 30-48 0-88" fill="none" stroke="${b}" stroke-width="14" stroke-linecap="round"/>`,
  plate: (a, b, k) => `<circle r="190" fill="${a}"/><circle r="128" fill="${k}"/><circle r="108" fill="${b}"/><path d="M-60 20c30-90 100-80 130-40-20 60-80 80-130 40Z" fill="${a}"/><circle cx="-30" cy="-44" r="24" fill="${k}"/>`,
  bike: (a, b) => `<circle cx="-130" cy="70" r="98" fill="none" stroke="${a}" stroke-width="22"/><circle cx="130" cy="70" r="98" fill="none" stroke="${a}" stroke-width="22"/><path d="M-130 70-60-70H80L130 70M-60-70 0 70H-130M0 70 80-70M60-130h54L80-70" fill="none" stroke="${b}" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/><path d="M-100-84h72" stroke="${a}" stroke-width="24" stroke-linecap="round"/>`,
  tee: (a, b) => `<path d="M-80-180-210-110-160-10-110-36V190H110V-36L160-10 210-110 80-180C60-130-60-130-80-180Z" fill="${a}"/><path d="M-110 40H110V84H-110Z" fill="${b}"/><path d="M-80-180C-60-130 60-130 80-180" fill="none" stroke="${b}" stroke-width="18"/>`,
  coin: (a, b, k) => `<ellipse cy="110" rx="190" ry="62" fill="${b}"/><ellipse cy="60" rx="190" ry="62" fill="${a}"/><ellipse cy="10" rx="190" ry="62" fill="${b}"/><ellipse cy="-40" rx="190" ry="62" fill="${a}"/><ellipse cy="-40" rx="136" ry="38" fill="none" stroke="${k}" stroke-width="12"/><circle cx="120" cy="-170" r="40" fill="${b}"/>`,
  book: (a, b, k) => `<path d="M0-120C-60-170-160-170-220-140V130C-160 100-60 100 0 150Z" fill="${a}"/><path d="M0-120C60-170 160-170 220-140V130C160 100 60 100 0 150Z" fill="${b}"/><path d="M-170-70c40-12 90-10 124 12M-170-10c40-12 90-10 124 12M-170 50c40-12 90-10 124 12" fill="none" stroke="${k}" stroke-width="12" stroke-linecap="round"/>`,
  leaf: (a, b, k) => `<path d="M0 210C-200 90-190-110 0-220 190-110 200 90 0 210Z" fill="${a}"/><path d="M0-220C190-110 200 90 0 210Z" fill="${b}"/><path d="M0 230V-130M0 90l80-70M0 90l-80-70M0-10l64-58M0-10l-64-58" fill="none" stroke="${k}" stroke-width="12" stroke-linecap="round"/>`,
  heart: (a, b) => `<path d="M0 200C-260 30-220-180-90-180-40-180-12-150 0-120 12-150 40-180 90-180 220-180 260 30 0 200Z" fill="${a}"/><path d="M96-130c50 4 74 50 62 100" fill="none" stroke="${b}" stroke-width="20" stroke-linecap="round"/>`,
  globe: (a, b, k) => `<circle r="200" fill="${a}"/><ellipse rx="86" ry="200" fill="none" stroke="${k}" stroke-width="12"/><path d="M-200 0H200M-172-100H172M-172 100H172" stroke="${k}" stroke-width="12"/><circle cx="70" cy="-60" r="46" fill="${b}"/><path d="M34-34 70 40 106-34Z" fill="${b}"/>`,
  bulb: (a, b, k) => `<path d="M-80 100C-80 40-160 10-160-70a160 160 0 0 1 320 0c0 80-80 110-80 170Z" fill="${a}"/><path d="M-70 130H70M-54 168H54" stroke="${b}" stroke-width="26" stroke-linecap="round"/><path d="M-50-40 0 10 50-40M0 10V96" fill="none" stroke="${k}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`,
  speech: (a, b, k) => `<path d="M-210-170H90a40 40 0 0 1 40 40V10a40 40 0 0 1-40 40H-90l-70 70V50h-50a40 40 0 0 1-40-40v-140a40 40 0 0 1 40-40Z" fill="${a}"/><path d="M170-60h20a36 36 0 0 1 36 36V110a36 36 0 0 1-36 36h-20v56l-60-56H20a36 36 0 0 1-36-36V84H100a70 70 0 0 0 70-70Z" fill="${b}"/><circle cx="-150" cy="-60" r="18" fill="${k}"/><circle cx="-70" cy="-60" r="18" fill="${k}"/><circle cx="10" cy="-60" r="18" fill="${k}"/>`,
  camera: (a, b, k) => `<path d="M-100-150H40l36 50H180a30 30 0 0 1 30 30V130a30 30 0 0 1-30 30H-180a30 30 0 0 1-30-30V-70a30 30 0 0 1 30-30h44Z" fill="${a}"/><circle cy="24" r="96" fill="${k}"/><circle cy="24" r="66" fill="${b}"/><circle cx="150" cy="-50" r="16" fill="${b}"/>`,
  star: (a, b) => `<polygon points="${star(220)}" fill="${a}" stroke="${a}" stroke-width="24" stroke-linejoin="round"/><polygon points="${star(104)}" fill="${b}"/>`,
  hands: (a, b, k) => `<circle cx="-110" cy="-80" r="70" fill="${a}"/><circle cx="110" cy="-80" r="70" fill="${b}"/><path d="M-230 180c0-110 50-160 120-160S10 70 10 180Z" fill="${a}"/><path d="M-10 180C-10 70 40 20 110 20s120 50 120 160Z" fill="${b}"/><path d="M-10 180c0-34 4-62 10-84 6 22 10 50 10 84Z" fill="${k}"/>`,
  tag: (a, b, k) => `<path d="M-40-210H170a40 40 0 0 1 40 40V40L10 220a36 36 0 0 1-52 0L-214 48a36 36 0 0 1 0-52Z" fill="${a}"/><circle cx="130" cy="-130" r="30" fill="${k}"/><path d="M-110 20 10 140M-40-50 80 70" stroke="${b}" stroke-width="24" stroke-linecap="round"/>`,
  flower: (a, b, k) => `${petal(10, 48, 96, 120, a)}${petal(10, 26, 58, 84, b)}<circle r="46" fill="${k}"/><circle r="28" fill="${a}"/>`,
  rangoli: (a, b, k) => `${petal(12, 34, 70, 160, a)}${petal(12, 26, 52, 92, b)}<circle r="52" fill="${a}"/><circle r="26" fill="${k}"/>${ring(12, (d) => `<circle cy="-218" r="12" fill="${b}" transform="rotate(${d + 15})"/>`)}`,
  diya: (a, b, k) => `<path d="M-210 40C-120 80 120 80 210 40 190 160 90 200 0 200S-190 160-210 40Z" fill="${a}"/><path d="M-150 96c80 34 220 34 300 0" fill="none" stroke="${k}" stroke-width="12" stroke-dasharray="2 28" stroke-linecap="round"/><path d="M0 40C-90-20-60-110 0-210 60-110 90-20 0 40Z" fill="${b}"/><path d="M0 34C-40 0-30-50 0-100 30-50 40 0 0 34Z" fill="${k}"/>`,
  spark: (a, b) => ring(12, (d, i) => `<path d="M0-${i % 2 ? 70 : 90}V-${i % 2 ? 150 : 210}" stroke="${i % 2 ? b : a}" stroke-width="22" stroke-linecap="round" transform="rotate(${d})"/>`) + `<circle r="34" fill="${b}"/>`,
  splash: (a, b, k) => `<path d="M-190-20c-50-90 40-170 120-130 40-80 170-70 180 20 90 0 130 110 50 160 20 90-90 150-160 90-60 60-180 20-160-60-30-10-40-50-30-80Z" fill="${a}"/><circle cx="-190" cy="140" r="36" fill="${b}"/><circle cx="196" cy="-150" r="44" fill="${b}"/><circle cx="-20" cy="-10" r="86" fill="${b}"/><circle cx="60" cy="60" r="34" fill="${k}"/><circle cx="-226" cy="-140" r="20" fill="${a}"/>`,
  moon: (a, b) => `<path d="M60-200A200 200 0 1 0 190 90 160 160 0 0 1 60-200Z" fill="${a}"/><polygon points="${star(62)}" transform="translate(120 -70)" fill="${b}"/><circle cx="196" cy="-176" r="14" fill="${b}"/>`,
  sun: (a, b) => `<circle r="110" fill="${a}"/>${ring(12, (d) => `<path d="M0-146V-206" stroke="${b}" stroke-width="26" stroke-linecap="round" transform="rotate(${d})"/>`)}`,
  drop: (a, b) => `<path d="M0-220C100-80 160-10 160 70A160 160 0 0 1-160 70C-160-10-100-80 0-220Z" fill="${a}"/><path d="M-90 80a92 92 0 0 0 80 84" fill="none" stroke="${b}" stroke-width="22" stroke-linecap="round"/>`,
  kite: (a, b, k) => `<path d="M0-220 150-40 0 140-150-40Z" fill="${a}"/><path d="M0-220 150-40H0Z" fill="${b}"/><path d="M0 140-150-40H0Z" fill="${b}"/><path d="M0-220V140M-150-40H150" stroke="${k}" stroke-width="8"/><path d="M0 140c60 30-50 60 10 100" fill="none" stroke="${a}" stroke-width="12" stroke-linecap="round"/>`,
  wheel: (a, b) => `<circle r="196" fill="none" stroke="${a}" stroke-width="28"/>${ring(24, (d) => `<path d="M0-40V-180" stroke="${a}" stroke-width="8" transform="rotate(${d})"/>`)}<circle r="40" fill="${b}"/>`,
  thread: (a, b, k) => `<path d="M-240 60C-120-60-90 60 0 0S120-60 240-60" fill="none" stroke="${b}" stroke-width="26" stroke-linecap="round"/>${petal(8, 34, 60, 72, a)}<circle r="54" fill="${b}"/><circle r="26" fill="${k}"/>`,
  feather: (a, b, k) => `<path d="M-30 220C-150 40-90-200 80-220 170-100 110 90-30 220Z" fill="${a}"/><ellipse cx="50" cy="-96" rx="62" ry="78" transform="rotate(24 50 -96)" fill="${b}"/><ellipse cx="50" cy="-90" rx="32" ry="42" transform="rotate(24 50 -90)" fill="${k}"/><path d="M-60 240C-30 110 0 40 40-20" fill="none" stroke="${b}" stroke-width="12" stroke-linecap="round"/>`,
  snow: (a, b) => ring(6, (d) => `<g transform="rotate(${d})"><path d="M0 0V-210M0-130l56-50M0-130l-56-50" fill="none" stroke="${a}" stroke-width="20" stroke-linecap="round"/></g>`) + `<circle r="30" fill="${b}"/>`,
};

const BACKDROPS = {
  rays: (c) => Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, b = a + Math.PI / 12, p = (t) => `${(760 + 1500 * Math.cos(t)).toFixed(0)},${(400 + 1500 * Math.sin(t)).toFixed(0)}`; return `<polygon points="760,400 ${p(a)} ${p(b)}" fill="${c}"/>`; }).join(""),
  arcs: (c) => [330, 470, 610, 750].map((r) => `<circle cx="760" cy="360" r="${r}" fill="none" stroke="${c}" stroke-width="58"/>`).join(""),
  bands: (c) => Array.from({ length: 7 }, (_, i) => `<path d="M${-300 + i * 230} 1080 ${330 + i * 230} 0h110L${-190 + i * 230} 1080Z" fill="${c}"/>`).join(""),
  tiles: (c, s) => Array.from({ length: 36 }, (_, i) => { const x = (i % 6) * 180, y = Math.floor(i / 6) * 180; return (i * 7 + s) % 3 ? "" : (i + s) % 2 ? `<circle cx="${x + 90}" cy="${y + 90}" r="90" fill="${c}"/>` : `<path d="M${x} ${y}h180a180 180 0 0 1-180 180Z" fill="${c}"/>`; }).join(""),
  horizon: (c) => `<circle cx="760" cy="420" r="380" fill="${c}"/><path d="M0 640C260 560 520 720 1080 600V1080H0Z" fill="${c}"/>`,
};

// Approximate widths for Gabarito at weight 800, in ems; checked against the real font in tests/e2e.
const WIDE = /[WMmw@%—]/, NARROW = /[iljtfrI.,:;'’!|()\s1-]/;
const ems = (s) => [...s].reduce((n, c) => n + (WIDE.test(c) ? 1 : NARROW.test(c) ? 0.38 : /\p{Lu}/u.test(c) ? 0.76 : /[^\u0000-\u024f]/.test(c) ? 1 : 0.6), 0);
/** Breaks text into rows no wider than `max` ems. A single word that can't fit is split only if `force` is set. */
export function wrap(text, max, force = false) {
  const words = String(text).trim().split(/\s+/).flatMap((w) => {
    if (!force || ems(w) <= max) return [w];
    const parts = [""];
    for (const c of w) { if (ems(parts.at(-1) + c) > max) parts.push(""); parts[parts.length - 1] += c; }
    return parts;
  });
  const out = [""];
  for (const w of words) {
    if (out.at(-1) && ems(`${out.at(-1)} ${w}`) > max) out.push(w);
    else out[out.length - 1] = `${out.at(-1)} ${w}`.trim();
  }
  return out;
}

/** Where the words go. Shared by the SVG and by the PNG download, which paints text on a canvas. */
const WIDTH = 944; // 1080 less the margins
export function posterText(post, brand) {
  const headline = cut(String(post.headline || brand), 60);
  const fits = (size) => { const rows = wrap(headline, WIDTH / size); return rows.length <= 3 && rows.every((r) => ems(r) <= WIDTH / size) ? { size, rows } : null; };
  const { size, rows } = fits(128) ?? fits(96) ?? fits(70) ?? { size: 58, rows: wrap(headline, WIDTH / 58, true).slice(0, 5) };
  const name = String(brand), brandSize = Math.min(40, Math.floor(WIDTH / ems(name)));
  const base = 930 - (rows.length - 1) * size;
  return [{ text: name, x: 72, y: 118, size: brandSize, weight: 600 }, ...rows.map((text, i) => ({ text, x: 68, y: base + i * size, size, weight: 800 }))];
}
export const posterInk = (post, colors) => readableOn([colors[0], colors[3], colors[2], colors[1]][(post.art?.tone ?? 0) % 4]);

/** @returns {string} a complete 1080×1080 SVG document */
export function drawPoster(post, colors, brand, { words = true } = {}) {
  const [main, accent, dark, tint] = colors;
  const art = post.art ?? { motif: "spark", layout: "rays", tone: 0, seed: 1 };
  const bg = [main, tint, dark, accent][art.tone % 4];
  const ink = readableOn(bg);
  const byContrast = [main, accent, dark, tint, "#ffffff"].filter((c) => c !== bg).sort((a, b) => contrast(b, bg) - contrast(a, bg));
  // The motif takes the most vivid brand colour that still stands out; the second takes another.
  const vivid = [accent, main, tint, dark].filter((c) => c !== bg && contrast(c, bg) >= 2);
  const a = vivid[0] ?? byContrast[0];
  const b = byContrast.find((c) => c !== a && contrast(c, a) >= 1.6) ?? byContrast[1];
  const soft = mix(bg, ink, 0.09);

  const text = words ? posterText(post, brand).map((t) => `<text x="${t.x}" y="${t.y}" font-size="${t.size}" font-weight="${t.weight}">${escapeXml(t.text)}</text>`).join("") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080"><rect width="1080" height="1080" fill="${bg}"/>${(BACKDROPS[art.layout] ?? BACKDROPS.rays)(soft, art.seed ?? 0)}<g transform="translate(760 370) rotate(${((art.seed ?? 0) % 17) - 8}) scale(1.22)">${(MOTIFS[art.motif] ?? MOTIFS.spark)(a, b, bg)}</g><g font-family="Gabarito, Figtree, sans-serif" fill="${ink}">${text}</g><path d="M72 996H1008" stroke="${ink}" stroke-width="7" stroke-dasharray="30 18" stroke-linecap="round"/></svg>`;
}
