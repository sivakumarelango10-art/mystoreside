import { shopperAccountsAvailable } from "../shopper";
import "server-only";
import { cache } from "react";
import type { Prisma, Store } from "@prisma/client";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { parseTheme, type Theme } from "./schema";
import { defaultThemeFor } from "./templates";
import { env } from "@/lib/env";
import type { CardProduct, PoolProduct } from "./shelf";
import { bestSale, type SaleLike } from "@/lib/pricing";
import { liveSales } from "@/lib/sales";

/** The theme buyers see (published), or the merchant's working copy (draft). */
export const resolveTheme = cache(async function resolveTheme(store: Store, mode: "published" | "draft" = "published"): Promise<Theme> {
  const raw = mode === "draft" ? (store.themeDraft ?? store.themePublished) : store.themePublished;
  const parsed = parseTheme(raw);
  if (parsed) return parsed;
  const banners = await db.banner.count({ where: { storeId: store.id, active: true } });
  return defaultThemeFor(store, banners > 0);
});

/** Paid-plan builder features. Free stores keep everything else. */
export function enforcePlan(theme: Theme, store: Pick<Store, "plan">): Theme {
  if (PLANS[store.plan].themeCustomization) return theme;
  return {
    ...theme,
    customCss: "",
    popup: { ...theme.popup, enabled: false },
    sections: theme.sections.filter((s) => s.type !== "countdown"),
  };
}

export const cardInclude = {
  images: { take: 2, orderBy: { position: "asc" as const } },
  variants: { select: { id: true, name: true, price: true, stock: true }, orderBy: { position: "asc" as const }, take: 24 },
};
type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

/** A product card, with any live flash sale applied (the original price shows struck through). */
export function toCard(p: CardRow, sales: SaleLike[] = []): CardProduct {
  const sale = bestSale(p.price, p, sales);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: sale?.price ?? p.price,
    compareAtPrice: sale ? Math.max(p.compareAtPrice ?? 0, p.price) : p.compareAtPrice,
    stock: p.stock,
    trackStock: p.trackStock,
    image: p.images[0]?.url ?? null,
    hoverImage: p.images[1]?.url ?? null,
    hasVariants: p.variants.length > 0,
    optionName: p.variants.length > 0 ? p.optionName : null,
    variants: p.variants.map((v) => {
      const vs = v.price != null ? bestSale(v.price, p, sales) : null;
      return { id: v.id, name: v.name, price: vs?.price ?? v.price, stock: v.stock };
    }),
    rating: p.ratingCount > 0 ? { avg: p.ratingAvg, count: p.ratingCount } : null,
  };
}

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  new: [{ createdAt: "desc" }],
  low: [{ price: "asc" }],
  high: [{ price: "desc" }],
  popular: [{ views: "desc" }],
};

export type CatalogQuery = { c?: string; q?: string; sort?: string };

/** Everything the homepage sections can render, fetched in one pass. */
export async function loadHomeData(store: Store, theme: Theme, query: CatalogQuery, opts: { everything?: boolean } = {}) {
  const visible = theme.sections.filter((s) => !s.hidden);
  // The builder preview loads everything so any section the merchant adds renders immediately.
  const needs = (t: string) => opts.everything || visible.some((s) => s.type === t);

  const [categories, banners, sales] = await Promise.all([
    db.category.findMany({
      where: { storeId: store.id, products: { some: { status: "ACTIVE" } } },
      orderBy: { position: "asc" },
      include: { products: { where: { status: "ACTIVE" }, take: 1, orderBy: { featured: "desc" }, include: { images: { take: 1, orderBy: { position: "asc" } } } } },
    }),
    needs("slideshow") ? db.banner.findMany({ where: { storeId: store.id, active: true }, orderBy: { position: "asc" } }) : Promise.resolve([]),
    liveSales(store.id),
  ]);

  const activeCat = categories.find((c) => c.slug === query.c);
  const q = query.q?.trim().slice(0, 80) || undefined;
  const sort = SORTS[query.sort ?? ""] ? query.sort! : "new";

  const catalog = needs("catalog")
    ? await db.product.findMany({
        where: {
          storeId: store.id,
          status: "ACTIVE",
          ...(activeCat ? { categoryId: activeCat.id } : {}),
          ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
        },
        orderBy: SORTS[sort],
        take: 120,
        include: cardInclude,
      })
    : [];

  // One pool feeds every product shelf, so the builder can switch a shelf's source without a round trip.
  const pool = needs("featured")
    ? await db.product.findMany({ where: { storeId: store.id, status: "ACTIVE" }, orderBy: [{ createdAt: "desc" }], take: 200, include: cardInclude })
    : [];

  return {
    categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, image: c.products[0]?.images[0]?.url ?? null })),
    banners: banners.map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, imageUrl: b.imageUrl, ctaLabel: b.ctaLabel, ctaUrl: b.ctaUrl })),
    catalog: catalog.map((p) => toCard(p, sales)),
    pool: pool.map((p): PoolProduct => ({ ...toCard(p, sales), featured: p.featured, views: p.views, categoryId: p.categoryId, createdAt: p.createdAt.getTime() })),
    query: { c: activeCat?.slug, q, sort },
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;

/** Store details the storefront chrome needs on the client. Nothing private. */
export function toPublicStore(store: Store) {
  return {
    id: store.id,
    slug: store.slug,
    name: store.name,
    logoUrl: store.logoUrl,
    tagline: store.tagline,
    about: store.about,
    whatsapp: store.whatsapp,
    instagram: store.instagram,
    email: store.email,
    policies: {
      returns: Boolean(store.returnPolicy),
      shipping: Boolean(store.shippingPolicy),
      privacy: Boolean(store.privacyPolicy),
      terms: Boolean(store.termsPolicy),
    },
    poweredByUrl: env.appUrl,
    pricesIncludeTax: !store.gstEnabled || store.pricesIncludeTax,
    accounts: shopperAccountsAvailable(),
  };
}
