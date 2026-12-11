import type { Section } from "./schema";

/** A product as storefront cards need it. Client-safe. */
export type CardProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  trackStock: boolean;
  image: string | null;
  hoverImage?: string | null;
  hasVariants?: boolean;
  /** e.g. "Size"; set when the product has variants. */
  optionName?: string | null;
  /** Variants for the card's quick size picker; price is null when it matches the product price. Sale prices applied. */
  variants?: { id: string; name: string; price: number | null; stock: number }[];
  /** Approved-review average, when there is at least one review. */
  rating?: { avg: number; count: number } | null;
};

/** Card plus the fields shelves sort and filter on. */
export type PoolProduct = CardProduct & { featured: boolean; views: number; categoryId: string | null; createdAt: number };

type FeaturedSection = Extract<Section, { type: "featured" }>;

/** Picks the products a "featured" shelf shows. Pure so the builder preview can recompute it instantly. */
export function shelf(pool: PoolProduct[], s: FeaturedSection): CardProduct[] {
  let list = pool.slice();
  if (s.source === "featured") {
    const f = list.filter((p) => p.featured);
    list = f.length ? f : list; // nothing marked featured yet: show newest rather than an empty shelf
    list.sort((a, b) => b.createdAt - a.createdAt);
  } else if (s.source === "category") {
    list = s.categoryId ? list.filter((p) => p.categoryId === s.categoryId) : list;
    list.sort((a, b) => b.createdAt - a.createdAt);
  } else if (s.source === "popular") list.sort((a, b) => b.views - a.views);
  else list.sort((a, b) => b.createdAt - a.createdAt);
  return list.slice(0, s.limit);
}
