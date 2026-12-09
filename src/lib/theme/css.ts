import { bodyFont, headingFont } from "./fonts";
import type { Theme } from "./schema";

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Black or white, whichever reads better on the given colour. */
export function onColor(hex: string) {
  return luminance(hex) > 0.42 ? "#111111" : "#FFFFFF";
}

const RADIUS = { none: "0px", sm: "6px", md: "14px", lg: "24px" } as const;

/** CSS custom properties consumed by every storefront component (prefixed --sf-). */
export function themeVars(t: Theme): React.CSSProperties {
  const h = headingFont(t.fonts.heading);
  const b = bodyFont(t.fonts.body);
  const r = RADIUS[t.shape.radius];
  return {
    "--sf-primary": t.colors.primary,
    "--sf-on-primary": onColor(t.colors.primary),
    "--sf-accent": t.colors.accent,
    "--sf-on-accent": onColor(t.colors.accent),
    "--sf-bg": t.colors.background,
    "--sf-surface": t.colors.surface,
    "--sf-text": t.colors.text,
    "--sf-muted": `color-mix(in srgb, ${t.colors.text} 62%, ${t.colors.background})`,
    "--sf-line": `color-mix(in srgb, ${t.colors.text} 12%, transparent)`,
    "--sf-radius": r,
    "--sf-radius-sm": t.shape.radius === "none" ? "0px" : `calc(${r} / 2)`,
    "--sf-btn-radius": t.shape.buttons === "pill" ? "999px" : r,
    "--sf-font-heading": `"${h.family}", ${h.fallback}`,
    "--sf-font-body": `"${b.family}", ${b.fallback}`,
  } as React.CSSProperties;
}

/** Background treatment for the storefront canvas. */
export function backgroundStyle(t: Theme): React.CSSProperties {
  const bg = t.background;
  if (bg.style === "image" && bg.image) {
    return { backgroundImage: `url("${bg.image.replace(/"/g, "")}")`, backgroundSize: "cover", backgroundAttachment: "fixed", backgroundPosition: "center" };
  }
  if (bg.style === "dots") {
    return { backgroundImage: `radial-gradient(color-mix(in srgb, ${t.colors.text} 9%, transparent) 1px, transparent 1.2px)`, backgroundSize: "18px 18px" };
  }
  return {};
}

/**
 * Merchant CSS is injected into their own storefront only. We strip anything that could break out of
 * the <style> element or pull in remote stylesheets; everything else is the merchant's business.
 */
export function sanitizeCustomCss(css: string) {
  return css
    .slice(0, 20000)
    .replace(/</g, "")
    .replace(/@import[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript:/gi, "");
}
