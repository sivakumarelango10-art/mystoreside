import { test } from "node:test";
import assert from "node:assert/strict";
import { PRESET_PALETTES, contrast, contrastReport, fixContrast, hexToHsl, hexToRgb, hslToHex, onColor, paletteFromSwatches, rgbToHex, shadeGrid } from "../src/lib/theme/color";

test("hex, rgb and hsl round-trip", () => {
  for (const hex of ["#C2470A", "#000000", "#FFFFFF", "#2B3A8C", "#7CCB8F"]) {
    assert.equal(rgbToHex(hexToRgb(hex)), hex);
    const back = hexToRgb(hslToHex(hexToHsl(hex)));
    const orig = hexToRgb(hex);
    for (const k of ["r", "g", "b"] as const) assert.ok(Math.abs(back[k] - orig[k]) <= 3, `${hex} ${k}`);
  }
});

test("contrast matches the WCAG reference values", () => {
  assert.equal(Math.round(contrast("#000000", "#FFFFFF") * 10) / 10, 21);
  assert.equal(Math.round(contrast("#777777", "#FFFFFF") * 100) / 100, 4.48);
  assert.equal(onColor("#FFF4D1"), "#111111");
  assert.equal(onColor("#14163F"), "#FFFFFF");
});

test("fixContrast reaches the target and keeps the hue", () => {
  const fixed = fixContrast("#F6B40E", "#FFFFFF", 4.5);
  assert.ok(contrast(fixed, "#FFFFFF") >= 4.5);
  assert.ok(Math.abs(hexToHsl(fixed).h - hexToHsl("#F6B40E").h) <= 3);
  assert.equal(fixContrast("#111111", "#FFFFFF"), "#111111");
  assert.ok(contrast(fixContrast("#333333", "#14163F"), "#14163F") >= 4.5);
});

test("every preset palette has readable body text and buttons", () => {
  assert.ok(PRESET_PALETTES.length >= 20);
  for (const p of PRESET_PALETTES) {
    for (const r of contrastReport(p.c).filter((x) => x.key !== "link")) assert.ok(r.ratio >= r.min, `${p.name}: ${r.label} ${r.ratio.toFixed(2)}`);
  }
});

test("shade grid offers well over a hundred distinct colours", () => {
  const g = shadeGrid();
  assert.ok(new Set([...g.rows.flat(), ...g.neutrals]).size > 150);
});

test("a logo's swatches become a usable palette", () => {
  const p = paletteFromSwatches(["#FFFFFF", "#0B5CAD", "#F2A93B"])!;
  assert.equal(p.primary, "#0B5CAD");
  assert.ok(contrast(p.text, p.background) >= 7);
  assert.equal(paletteFromSwatches(["#FFFFFF", "#FAFAFA"]), null);
});
