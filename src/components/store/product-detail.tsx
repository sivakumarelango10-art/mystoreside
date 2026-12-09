"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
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
  stock: number;
  trackStock: boolean;
  images: string[];
  optionName: string | null;
  variants: { id: string; name: string; price: number | null; stock: number }[];
  category: { name: string; slug: string } | null;
};

export type TrustInfo = { payments: string; delivery: string | null; hasReturns: boolean };

export function ProductDetail({ p, related, trust }: { p: ProductDetailData; related: CardProduct[]; trust: TrustInfo }) {
  const { base, store, theme } = useStoreTheme();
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
          <h1 className="sf-h text-4xl sm:text-5xl">{p.name}</h1>
          <ProductBuyBox
            base={base}
            storeName={store.name}
            whatsapp={store.whatsapp}
            product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, trackStock: p.trackStock, image: p.images[0] ?? null, optionName: p.optionName, variants: p.variants }}
          />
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
      {theme.product.showRelated && related.length > 0 && (
        <section className="mt-20">
          <h2 className="sf-h mb-7 text-3xl">You may also like</h2>
          <ProductGrid products={related} columnsDesktop={4} columnsMobile={2} />
        </section>
      )}
    </div>
  );
}
