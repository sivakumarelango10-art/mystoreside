"use client";

import { SaleNote } from "./sale-bar";

import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight, RotateCcw, ShieldCheck, Star, Truck } from "lucide-react";
import { RecentlyViewed, WishlistButton, useRememberView } from "./wishlist";
import { ProductBuyBox } from "./buy-box";
import { ProductGallery } from "./gallery";
import { ProductGrid } from "./sections";
import { useStoreTheme } from "./theme-context";
import type { CardProduct } from "@/lib/theme/shelf";

export type ProductDetailData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  sale?: { name: string; endsAt: string } | null;
  stock: number;
  trackStock: boolean;
  images: string[];
  optionName: string | null;
  variants: { id: string; name: string; price: number | null; stock: number }[];
  category: { name: string; slug: string } | null;
  rating: { avg: number; count: number } | null;
  reviews: { id: string; name: string; rating: number; body: string; reply: string | null; createdAt: string }[];
};

export type TrustInfo = { payments: string; delivery: string | null; hasReturns: boolean };

export function ProductDetail({ p, related, trust }: { p: ProductDetailData; related: CardProduct[]; trust: TrustInfo }) {
  const { base, store, theme } = useStoreTheme();
  useRememberView(p.id);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-8">
      <nav className="sf-muted mb-5 flex items-center gap-1 text-sm" aria-label="Breadcrumb">
        <Link href={base} className="sf-link">Home</Link>
        {p.category && (
          <>
            <ChevronRight className="size-3.5" />
            <Link href={`${base}?c=${p.category.slug}#products`} className="sf-link">{p.category.name}</Link>
          </>
        )}
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-14">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          <ProductGallery images={p.images} name={p.name} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }} className="md:pt-4">
          <div className="flex items-start justify-between gap-4">
            <h1 className="sf-h text-4xl sm:text-5xl">{p.name}</h1>
            <WishlistButton productId={p.id} name={p.name} className="mt-1 shrink-0" />
          </div>
          {p.rating && (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm">
              <StarRow value={p.rating.avg} />
              <span className="sf-muted underline-offset-2 hover:underline">{p.rating.avg.toFixed(1)} from {p.rating.count} review{p.rating.count === 1 ? "" : "s"}</span>
            </a>
          )}
          <ProductBuyBox
            base={base}
            storeName={store.name}
            whatsapp={store.whatsapp}
            product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, trackStock: p.trackStock, image: p.images[0] ?? null, optionName: p.optionName, variants: p.variants }}
          />
          {p.sale && <SaleNote name={p.sale.name} endsAt={p.sale.endsAt} />}
          <ul className="sf-surface sf-r mt-7 grid gap-2.5 p-5 text-sm">
            <li className="flex items-center gap-3"><ShieldCheck className="text-sp size-4 shrink-0" />{trust.payments}</li>
            {trust.delivery && <li className="flex items-center gap-3"><Truck className="text-sp size-4 shrink-0" />{trust.delivery}</li>}
            {trust.hasReturns && <li className="flex items-center gap-3"><RotateCcw className="text-sp size-4 shrink-0" /><Link href={`${base}/policy/returns`} className="underline underline-offset-2">Read the returns policy</Link></li>}
          </ul>
          {p.description && (
            <div className="mt-9">
              <h2 className="sf-h text-xl">Details</h2>
              <div className="sf-muted mt-3 leading-relaxed whitespace-pre-line">{p.description}</div>
            </div>
          )}
        </motion.div>
      </div>
      {p.reviews.length > 0 && p.rating && (
        <section id="reviews" className="mt-20 scroll-mt-24" aria-labelledby="reviews-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="reviews-heading" className="sf-h text-3xl">What buyers say</h2>
            <div className="flex items-center gap-2"><StarRow value={p.rating.avg} size="size-5" /><span className="font-semibold">{p.rating.avg.toFixed(1)}</span><span className="sf-muted text-sm">({p.rating.count})</span></div>
          </div>
          <ul className="mt-7 grid gap-4 md:grid-cols-2">
            {p.reviews.map((r) => (
              <li key={r.id} className="sf-surface sf-r p-5">
                <div className="flex items-center justify-between gap-3">
                  <StarRow value={r.rating} />
                  <span className="sf-muted text-xs">{new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
                <p className="mt-3 leading-relaxed whitespace-pre-line">{r.body}</p>
                <p className="mt-3 text-sm font-semibold">{r.name} <span className="sf-muted font-normal">, verified buyer</span></p>
                {r.reply && <p className="sf-line mt-3 border-l-2 pl-3 text-sm"><span className="font-semibold">{store.name}: </span>{r.reply}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {theme.product.showRelated && related.length > 0 && (
        <section className="mt-20">
          <h2 className="sf-h mb-7 text-3xl">You may also like</h2>
          <ProductGrid products={related} columnsDesktop={4} columnsMobile={2} />
        </section>
      )}
      <RecentlyViewed exclude={p.id} />
    </div>
  );
}

/** Read-only star display; half values round to the nearest whole star. */
export function StarRow({ value, size = "size-4" }: { value: number; size?: string }) {
  const filled = Math.round(value);
  return (
    <span className="inline-flex" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`${size} ${i <= filled ? "fill-amber-400 text-amber-400" : "text-current opacity-20"}`} />)}
    </span>
  );
}
