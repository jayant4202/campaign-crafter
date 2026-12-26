// Turns "Royal blue and pink" or "#1a2b3c" into a four-tone poster palette with readable text.
const NAMED = {
  "royal blue": "#2546c8", "navy blue": "#16255c", navy: "#16255c", "sky blue": "#5bb4ea", "light blue": "#9fd0f2", "midnight blue": "#141b41", teal: "#0f7c7c", turquoise: "#23b5ae", aqua: "#46c7d0", cyan: "#16a5c9", blue: "#2563c9",
  "hot pink": "#ef2f86", "baby pink": "#f7bfd2", pink: "#ec4c94", magenta: "#c81e84", fuchsia: "#c81e84", rose: "#d94a6e", coral: "#f2705c", salmon: "#f08a78", maroon: "#701c2f", burgundy: "#6b1a32", crimson: "#b81437", scarlet: "#d42a1e", red: "#cf2f2f",
  "burnt orange": "#bf5316", orange: "#ec7a1c", saffron: "#f29a1f", amber: "#f2ab26", mustard: "#d1a021", gold: "#cf9f2c", yellow: "#f5cc36", peach: "#f8c3a0", terracotta: "#b95c3f", rust: "#a8461d", brown: "#6e4527", chocolate: "#4c2c19", tan: "#c9a57a", beige: "#e6d8bf", cream: "#f7efdc", ivory: "#f8f4e6",
  "forest green": "#1e4d33", "dark green": "#174a31", "olive green": "#6d7430", olive: "#6d7430", "mint green": "#a5e2c4", mint: "#a5e2c4", emerald: "#12895a", lime: "#a6cf38", sage: "#a0b394", green: "#2b8a4a",
  lavender: "#bda9e8", lilac: "#c6a9dd", violet: "#6b3fc4", indigo: "#38309a", plum: "#662a60", purple: "#6a35a8",
  black: "#17161c", charcoal: "#2f3138", grey: "#7c808c", gray: "#7c808c", silver: "#c2c6ce", white: "#ffffff",
};
const DEFAULTS = [["#0f5f6b", "#f2ab26"], ["#38309a", "#f2705c"], ["#1e4d33", "#f7bfd2"], ["#701c2f", "#5bb4ea"], ["#16255c", "#a6cf38"]];
const pattern = new RegExp(`#(?:[0-9a-f]{6}|[0-9a-f]{3})\\b|\\b(?:${Object.keys(NAMED).sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (parts) => `#${parts.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** Always a real #rrggbb value: rebuilt from numbers, so no other text can pass through. */
export const safeHex = (c) => toHex(rgb(String(c)).map((v) => (v >= 0 ? v : 0)));
export const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
export function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const readableOn = (bg) => (contrast(bg, "#ffffff") >= contrast(bg, "#17161c") ? "#ffffff" : "#17161c");

/** @returns {{colors:string[],matched:boolean}} colors = [main, accent, dark, tint] */
export function parsePalette(text, seed = 0) {
  const found = [...new Set([...String(text ?? "").matchAll(pattern)].map((m) => {
    const v = m[0].toLowerCase();
    if (!v.startsWith("#")) return NAMED[v];
    return v.length === 4 ? `#${[...v.slice(1)].map((c) => c + c).join("")}` : v;
  }))];
  const matched = found.length > 0;
  const base = matched ? found : DEFAULTS[seed % DEFAULTS.length];
  // White, cream and similar work as the tint, never as the main colour when another is available.
  const strong = base.filter((c) => luminance(c) < 0.75);
  const pale = base.find((c) => luminance(c) >= 0.75);
  const main = strong[0] ?? "#2f3138";
  const accent = strong[1] ?? (luminance(main) > 0.35 ? mix(main, "#17161c", 0.6) : mix(main, "#ffffff", 0.62));
  const dark = strong[2] && luminance(strong[2]) < 0.1 ? strong[2] : mix(main, "#100d1c", 0.68);
  return { colors: [main, accent, dark, pale && pale !== "#ffffff" ? pale : mix(accent, "#ffffff", 0.84)], matched };
}
