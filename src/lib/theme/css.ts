import { bodyFont, headingFont, weightRange } from "./fonts";
import { onColor } from "./color";
import type { Theme } from "./schema";

export { onColor };

const TRACKING = { tight: "-0.02em", normal: "0em", wide: "0.06em" } as const;
const LEADING = { snug: "1.45", normal: "1.6", relaxed: "1.8" } as const;
const H_SIZE = { sm: "0.9", md: "1", lg: "1.12", xl: "1.25" } as const;
const SPEED = { slow: "1100ms", normal: "750ms", fast: "450ms" } as const;

const RADIUS = { none: "0px", sm: "6px", md: "14px", lg: "24px" } as const;

/** CSS custom properties consumed by every storefront component (prefixed --sf-). */
export function themeVars(t: Theme): React.CSSProperties {
  const h = headingFont(t.fonts.heading);
  const b = bodyFont(t.fonts.body);
  const r = RADIUS[t.shape.radius];
  const g = t.colors.gradient;
  const f = t.fonts;
  const heading = `"${h.family}", ${h.fallback}`;
  const body = `"${b.family}", ${b.fallback}`;
  return {
    "--sf-gradient": g.enabled ? `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` : t.colors.primary,
    "--sf-on-gradient": g.enabled ? onColor(g.from) : onColor(t.colors.primary),
    "--sf-h-weight": String(f.headingWeight === "light" ? weightRange(h).light : weightRange(h).heavy),
    "--sf-h-case": f.headingCase === "upper" ? "uppercase" : "none",
    "--sf-h-track": f.headingCase === "upper" && f.headingTracking === "tight" ? "0.02em" : TRACKING[f.headingTracking],
    "--sf-h-zoom": H_SIZE[f.headingSize],
    "--sf-leading": LEADING[f.bodyLeading],
    "--sf-font-btn": f.buttonFont === "heading" ? heading : body,
    "--sf-btn-case": f.buttonCase === "upper" ? "uppercase" : "none",
    "--sf-btn-track": f.buttonCase === "upper" ? "0.06em" : "0em",
    "--sf-anim-dur": SPEED[t.motion.speed],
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
    "--sf-font-heading": heading,
    "--sf-font-body": body,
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
