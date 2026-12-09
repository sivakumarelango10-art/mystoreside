/**
 * Colour maths for the colour studio: conversions, WCAG contrast, contrast fixing, the shade grid
 * and the preset palettes. Pure functions, safe on client and server.
 */

export type RGB = { r: number; g: number; b: number };
export type HSL = { h: number; s: number; l: number };
export type Palette = { primary: string; accent: string; background: string; surface: string; text: string };

export const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex({ r, g, b }: RGB) {
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const S = s / 100;
  const L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
}

export const hexToHsl = (hex: string) => rgbToHsl(hexToRgb(hex));
export const hslToHex = (hsl: HSL) => rgbToHex(hslToRgb(hsl));

/** WCAG relative luminance. */
export function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const ch = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Black or white text, whichever reads better on the given colour. */
export const onColor = (hex: string) => (contrast(hex, "#111111") >= contrast(hex, "#FFFFFF") ? "#111111" : "#FFFFFF");

export type Grade = "AAA" | "AA" | "AA large" | "Fail";
export function grade(ratio: number): Grade {
  return ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "Fail";
}

/**
 * The closest colour to `fg` (same hue and saturation) that reaches `target` contrast on `bg`.
 * Moves lightness away from the background; returns black or white if no shade of the hue works.
 */
export function fixContrast(fg: string, bg: string, target = 4.5) {
  if (contrast(fg, bg) >= target) return fg.toUpperCase();
  const hsl = hexToHsl(fg);
  const darker = luminance(bg) > 0.18;
  for (let step = 1; step <= 100; step++) {
    const l = darker ? hsl.l - step : hsl.l + step;
    if (l < 0 || l > 100) break;
    const c = hslToHex({ ...hsl, l });
    if (contrast(c, bg) >= target) return c;
  }
  return darker ? "#000000" : "#FFFFFF";
}

/** The pairs that matter on a storefront, with the minimum each needs. */
export function contrastReport(p: Palette) {
  return [
    { key: "text", label: "Text on background", fg: p.text, bg: p.background, min: 4.5 },
    { key: "surface", label: "Text on cards", fg: p.text, bg: p.surface, min: 4.5 },
    { key: "primary", label: "Button text", fg: onColor(p.primary), bg: p.primary, min: 4.5 },
    { key: "accent", label: "Footer text", fg: onColor(p.accent), bg: p.accent, min: 4.5 },
    { key: "link", label: "Primary as text on background", fg: p.primary, bg: p.background, min: 3 },
  ].map((r) => ({ ...r, ratio: contrast(r.fg, r.bg) }));
}

/** 18 hues by 9 shades plus 9 neutrals: a quick grid to pick from, on top of the free picker. */
export function shadeGrid() {
  const hues = Array.from({ length: 18 }, (_, i) => i * 20);
  const shades = [92, 84, 74, 64, 54, 44, 34, 24, 15];
  const rows = hues.map((h) => shades.map((l) => hslToHex({ h, s: l > 80 ? 70 : 72, l })));
  const neutrals = shades.map((l) => hslToHex({ h: 30, s: 6, l: l + 4 > 100 ? 100 : l + 4 }));
  return { rows, neutrals };
}

/** Builds a full palette around one brand colour. */
export function paletteFrom(primary: string, dark = false): Palette {
  const { h, s } = hexToHsl(primary);
  if (dark) {
    return { primary: primary.toUpperCase(), accent: hslToHex({ h, s: Math.min(s, 45), l: 78 }), background: hslToHex({ h, s: 18, l: 8 }), surface: hslToHex({ h, s: 16, l: 14 }), text: hslToHex({ h, s: 10, l: 93 }) };
  }
  return { primary: primary.toUpperCase(), accent: hslToHex({ h, s: Math.min(s, 55), l: 16 }), background: hslToHex({ h, s: 30, l: 99 }), surface: hslToHex({ h, s: 35, l: 94 }), text: hslToHex({ h, s: 20, l: 10 }) };
}

/** Turns colours sampled from a logo (most common first) into a palette. */
export function paletteFromSwatches(swatches: string[]): Palette | null {
  const vivid = swatches.filter((c) => {
    const { s, l } = hexToHsl(c);
    return s >= 25 && l >= 18 && l <= 82;
  });
  const primary = vivid[0] ?? swatches.find((c) => hexToHsl(c).l < 60);
  if (!primary) return null;
  const p = paletteFrom(primary);
  const second = vivid.find((c) => Math.abs(hexToHsl(c).h - hexToHsl(primary).h) > 30);
  if (second && contrast(onColor(second), second) >= 4.5) p.accent = fixContrast(second, "#FFFFFF", 7);
  return p;
}

export const PRESET_PALETTES: { name: string; c: Palette }[] = [
  { name: "Terracotta", c: { primary: "#C2470A", accent: "#1F3B2D", background: "#FFFFFF", surface: "#F6F3EE", text: "#1A1A1A" } },
  { name: "Indigo dye", c: { primary: "#2B3A8C", accent: "#0F1A3D", background: "#FBFAF6", surface: "#E9ECF7", text: "#141827" } },
  { name: "Rani pink", c: { primary: "#C2185B", accent: "#3A0B24", background: "#FFF8FA", surface: "#FCE4EC", text: "#26121B" } },
  { name: "Neem", c: { primary: "#2F7D32", accent: "#143D1C", background: "#FCFDF8", surface: "#E8F3E2", text: "#132015" } },
  { name: "Haldi", c: { primary: "#B36B00", accent: "#3D2600", background: "#FFFBF2", surface: "#FFF0CC", text: "#261A08" } },
  { name: "Charcoal", c: { primary: "#111111", accent: "#2B2B2B", background: "#FFFFFF", surface: "#F2F2F2", text: "#111111" } },
  { name: "Peacock", c: { primary: "#00697A", accent: "#0B2E35", background: "#F7FCFC", surface: "#DDF0F1", text: "#0C1E22" } },
  { name: "Mehendi", c: { primary: "#5D6B1E", accent: "#2A300C", background: "#FBFBF3", surface: "#EEF0D8", text: "#1D200E" } },
  { name: "Kumkum", c: { primary: "#B3122E", accent: "#2D0A10", background: "#FFFAF9", surface: "#F8E3E0", text: "#221012" } },
  { name: "Monsoon", c: { primary: "#3B5B7A", accent: "#1C2B3A", background: "#F6F8FA", surface: "#E3EAF1", text: "#16202A" } },
  { name: "Saffron", c: { primary: "#D35400", accent: "#4A1D00", background: "#FFFAF4", surface: "#FDEBD8", text: "#2A1508" } },
  { name: "Jamun", c: { primary: "#5B2A86", accent: "#24103A", background: "#FBF9FD", surface: "#EEE6F6", text: "#1B1224" } },
  { name: "Sandalwood", c: { primary: "#8A5A2B", accent: "#3A2612", background: "#FDFAF5", surface: "#F3E9DA", text: "#241A10" } },
  { name: "Mint chai", c: { primary: "#1E7A5F", accent: "#0E3A2D", background: "#F7FCFA", surface: "#DFF2EA", text: "#0F211B" } },
  { name: "Blush", c: { primary: "#B0465A", accent: "#3E1B23", background: "#FFF9F9", surface: "#F9E6E7", text: "#2A1518" } },
  { name: "Ocean", c: { primary: "#0B5CAD", accent: "#062B52", background: "#F7FAFE", surface: "#E1ECF8", text: "#0B1A2B" } },
  { name: "Clay", c: { primary: "#A0522D", accent: "#2E3A2F", background: "#FBF7F2", surface: "#EFE3D6", text: "#221A14" } },
  { name: "Lotus", c: { primary: "#C0396B", accent: "#2C4A3E", background: "#FFF8FB", surface: "#F7E4EC", text: "#24141B" } },
  { name: "Brass", c: { primary: "#8C6A00", accent: "#2B2200", background: "#FFFDF5", surface: "#F5EDCF", text: "#211C08" } },
  { name: "Night market", c: { primary: "#F2A93B", accent: "#F2E6D0", background: "#14110F", surface: "#221D19", text: "#F4EEE6" } },
  { name: "Midnight", c: { primary: "#8CA4FF", accent: "#DCE3FF", background: "#0E1222", surface: "#181D33", text: "#EEF1FB" } },
  { name: "Forest night", c: { primary: "#7CCB8F", accent: "#D7EEDC", background: "#0F1712", surface: "#18241C", text: "#E9F2EB" } },
  { name: "Paper", c: { primary: "#2A2A2A", accent: "#6B5E4E", background: "#FAF8F3", surface: "#EFEBE2", text: "#1C1B19" } },
  { name: "Coral reef", c: { primary: "#D9534F", accent: "#163A47", background: "#FFFBFA", surface: "#FBE7E3", text: "#1C2326" } },
];
