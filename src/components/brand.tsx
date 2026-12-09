/** Storehub "Shopfront" mark: a striped, scalloped awning over a shop door. */

export const BRAND = {
  haldi: "#F6B40E",
  indigo: "#4338CA",
  night: "#14163F",
  mist: "#EEF0FF",
} as const;

type Tone = "light" | "dark";

// Awning split into four stripes; each stripe ends in one scallop.
const STRIPES = [
  { d: "M15 10h8.5L21 24H10z", c: 10 + 5.5 },
  { d: "M23.5 10H32v14H21z", c: 21 + 5.5 },
  { d: "M32 10h8.5L43 24H32z", c: 32 + 5.5 },
  { d: "M40.5 10H49l5 14H43z", c: 43 + 5.5 },
];

/**
 * `light` is for pale backgrounds (indigo shop, pale door);
 * `dark` is for indigo/ink backgrounds (pale shop, indigo door).
 */
export function ShopfrontMark({ tone = "light", className, title }: { tone?: Tone; className?: string; title?: string }) {
  const shop = tone === "dark" ? BRAND.mist : BRAND.night;
  const door = tone === "dark" ? BRAND.night : BRAND.mist;
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <rect x="15" y="30" width="34" height="24" rx="2" fill={shop} />
      <rect x="28" y="40" width="8" height="14" rx="4" fill={door} />
      {STRIPES.map((s, i) => {
        const fill = i % 2 === 0 ? BRAND.haldi : BRAND.indigo;
        return (
          <g key={i} fill={fill}>
            <path d={s.d} />
            <path d={`M${s.c - 5.5} 24a5.5 5.5 0 0 0 11 0z`} />
          </g>
        );
      })}
    </svg>
  );
}
