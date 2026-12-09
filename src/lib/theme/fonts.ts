/** Curated Google Fonts a merchant can pick. Weights listed are the ones each family actually ships. */

export type FontDef = { key: string; family: string; weights: string; fallback: string; label: string };

export const HEADING_FONTS = [
  { key: "fraunces", family: "Fraunces", weights: "600;700", fallback: "Georgia, serif", label: "Fraunces (warm serif)" },
  { key: "playfair", family: "Playfair Display", weights: "600;700", fallback: "Georgia, serif", label: "Playfair (fashion serif)" },
  { key: "cormorant", family: "Cormorant Garamond", weights: "600;700", fallback: "Georgia, serif", label: "Cormorant (luxe serif)" },
  { key: "yeseva", family: "Yeseva One", weights: "400", fallback: "Georgia, serif", label: "Yeseva (festive display)" },
  { key: "young-serif", family: "Young Serif", weights: "400", fallback: "Georgia, serif", label: "Young Serif (friendly)" },
  { key: "bricolage", family: "Bricolage Grotesque", weights: "600;800", fallback: "system-ui, sans-serif", label: "Bricolage (characterful sans)" },
  { key: "syne", family: "Syne", weights: "700;800", fallback: "system-ui, sans-serif", label: "Syne (bold studio)" },
  { key: "unbounded", family: "Unbounded", weights: "600;800", fallback: "system-ui, sans-serif", label: "Unbounded (wide and loud)" },
  { key: "space-grotesk", family: "Space Grotesk", weights: "600;700", fallback: "system-ui, sans-serif", label: "Space Grotesk (techy)" },
  { key: "outfit", family: "Outfit", weights: "600;800", fallback: "system-ui, sans-serif", label: "Outfit (clean geometric)" },
  { key: "marcellus", family: "Marcellus", weights: "400", fallback: "Georgia, serif", label: "Marcellus (heritage)" },
  { key: "dm-serif", family: "DM Serif Display", weights: "400", fallback: "Georgia, serif", label: "DM Serif (editorial)" },
  { key: "abril", family: "Abril Fatface", weights: "400", fallback: "Georgia, serif", label: "Abril (poster)" },
  { key: "bodoni", family: "Bodoni Moda", weights: "500;700", fallback: "Georgia, serif", label: "Bodoni (couture)" },
  { key: "archivo-black", family: "Archivo Black", weights: "400", fallback: "system-ui, sans-serif", label: "Archivo Black (streetwear)" },
  { key: "italiana", family: "Italiana", weights: "400", fallback: "Georgia, serif", label: "Italiana (fine jewellery)" },
  { key: "tenor", family: "Tenor Sans", weights: "400", fallback: "system-ui, sans-serif", label: "Tenor (quiet luxury)" },
  { key: "poppins", family: "Poppins", weights: "600;800", fallback: "system-ui, sans-serif", label: "Poppins (friendly sans)" },
  { key: "tiro-devanagari", family: "Tiro Devanagari Hindi", weights: "400", fallback: "Georgia, serif", label: "Tiro (Hindi and English)" },
] as const satisfies readonly FontDef[];

export const BODY_FONTS = [
  { key: "inter", family: "Inter", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Inter" },
  { key: "dm-sans", family: "DM Sans", weights: "400;500;700", fallback: "system-ui, sans-serif", label: "DM Sans" },
  { key: "manrope", family: "Manrope", weights: "400;500;700", fallback: "system-ui, sans-serif", label: "Manrope" },
  { key: "nunito", family: "Nunito", weights: "400;600;700", fallback: "system-ui, sans-serif", label: "Nunito (rounded)" },
  { key: "work-sans", family: "Work Sans", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Work Sans" },
  { key: "karla", family: "Karla", weights: "400;500;700", fallback: "system-ui, sans-serif", label: "Karla" },
  { key: "lora", family: "Lora", weights: "400;500;600", fallback: "Georgia, serif", label: "Lora (book serif)" },
  { key: "instrument", family: "Instrument Sans", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Instrument Sans" },
  { key: "poppins", family: "Poppins", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Poppins" },
  { key: "figtree", family: "Figtree", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Figtree" },
  { key: "jakarta", family: "Plus Jakarta Sans", weights: "400;500;700", fallback: "system-ui, sans-serif", label: "Plus Jakarta Sans" },
  { key: "source-serif", family: "Source Serif 4", weights: "400;600", fallback: "Georgia, serif", label: "Source Serif (long reads)" },
  { key: "hind", family: "Hind", weights: "400;500;600", fallback: "system-ui, sans-serif", label: "Hind (Hindi and English)" },
  { key: "mukta", family: "Mukta", weights: "400;500;700", fallback: "system-ui, sans-serif", label: "Mukta (Hindi and English)" },
] as const satisfies readonly FontDef[];

export function headingFont(key: string): FontDef {
  return HEADING_FONTS.find((f) => f.key === key) ?? HEADING_FONTS[0];
}
export function bodyFont(key: string): FontDef {
  return BODY_FONTS.find((f) => f.key === key) ?? BODY_FONTS[0];
}

/** Lightest and heaviest weights a family ships, for the heading weight control. */
export function weightRange(f: FontDef) {
  const ws = f.weights.split(";").map(Number);
  return { light: ws[0], heavy: ws[ws.length - 1] };
}

/** A stylesheet with just the glyphs for each family's name, so the font picker can show every face cheaply. */
export function fontSamplerHref() {
  const all = [...HEADING_FONTS, ...BODY_FONTS];
  const seen = new Set<string>();
  const fams = all.filter((f) => (seen.has(f.family) ? false : (seen.add(f.family), true))).map((f) => `family=${f.family.replace(/ /g, "+")}:wght@${f.weights.split(";").pop()}`);
  const text = encodeURIComponent([...new Set(all.map((f) => f.family).join("") + "Aa")].join(""));
  return `https://fonts.googleapis.com/css2?${fams.join("&")}&text=${text}&display=swap`;
}

/** One stylesheet URL for both families (deduplicated). */
export function googleFontsHref(heading: string, body: string) {
  const fams = [headingFont(heading), bodyFont(body)];
  const seen = new Set<string>();
  const parts = fams
    .filter((f) => (seen.has(f.family) ? false : (seen.add(f.family), true)))
    .map((f) => `family=${f.family.replace(/ /g, "+")}:wght@${f.weights}`);
  return `https://fonts.googleapis.com/css2?${parts.join("&")}&display=swap`;
}
