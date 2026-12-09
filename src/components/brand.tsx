/** Storehub "Shopfront" mark: a scalloped awning over a shop door. */

export const BRAND = {
  orange: "#E8590C",
  moss: "#1F3B2D",
  cream: "#F6EFE6",
  ink: "#17140F",
} as const;

type Tone = "light" | "dark";

/**
 * `light` is for pale backgrounds (moss shop, cream door);
 * `dark` is for ink backgrounds (cream shop, ink door).
 */
export function ShopfrontMark({ tone = "light", className, title }: { tone?: Tone; className?: string; title?: string }) {
  const shop = tone === "dark" ? BRAND.cream : BRAND.moss;
  const door = tone === "dark" ? BRAND.ink : BRAND.cream;
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <rect x="15" y="30" width="34" height="24" rx="2" fill={shop} />
      <rect x="28" y="40" width="8" height="14" rx="4" fill={door} />
      <path d="M15 10h34l5 14H10z" fill={BRAND.orange} />
      <path d="M10 24a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0z" fill={BRAND.orange} />
    </svg>
  );
}
