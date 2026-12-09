"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CardProduct } from "@/lib/theme/shelf";
import { useStoreTheme } from "./theme-context";
import { ProductGrid } from "./sections";

/*
 * Wishlist and recently viewed live in the buyer's browser (no account needed), one list per store.
 * Product details are always fetched fresh, so prices and stock are never stale.
 */

const EVENT = "sh:lists";
const MAX = { wish: 40, recent: 12 } as const;
type List = keyof typeof MAX;
const key = (list: List, slug: string) => `sh:${list}:${slug}`;
const EMPTY: string[] = [];
const cache = new Map<string, { raw: string | null; ids: string[] }>();

function read(list: List, slug: string): string[] {
  if (typeof window === "undefined") return EMPTY;
  const k = key(list, slug);
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(k);
  } catch {
    return EMPTY;
  }
  const hit = cache.get(k);
  if (hit && hit.raw === raw) return hit.ids;
  let ids: string[] = EMPTY;
  try {
    const v = JSON.parse(raw ?? "[]");
    if (Array.isArray(v)) ids = v.filter((x): x is string => typeof x === "string").slice(0, MAX[list]);
  } catch {}
  cache.set(k, { raw, ids });
  return ids;
}

function write(list: List, slug: string, ids: string[]) {
  try {
    localStorage.setItem(key(list, slug), JSON.stringify(ids.slice(0, MAX[list])));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useList(list: List) {
  const { store } = useStoreTheme();
  return useSyncExternalStore(subscribe, () => read(list, store.slug), () => EMPTY);
}

export function WishlistButton({ productId, name, className }: { productId: string; name: string; className?: string }) {
  const { store, preview } = useStoreTheme();
  const ids = useList("wish");
  const on = ids.includes(productId);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (preview) return;
        write("wish", store.slug, on ? ids.filter((x) => x !== productId) : [productId, ...ids]);
      }}
      className={cn("grid size-10 place-items-center rounded-full bg-white/90 text-neutral-900 shadow-md shadow-black/10 backdrop-blur transition hover:bg-white", className)}
    >
      <motion.span key={String(on)} initial={on ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 14 }}>
        <Heart className={cn("size-[18px]", on && "fill-rose-500 text-rose-500")} />
      </motion.span>
    </motion.button>
  );
}

/** Remembers that this product was opened. */
export function useRememberView(productId: string) {
  const { store, preview } = useStoreTheme();
  useEffect(() => {
    if (preview) return;
    write("recent", store.slug, [productId, ...read("recent", store.slug).filter((x) => x !== productId)]);
  }, [productId, store.slug, preview]);
}

function useCards(ids: string[]) {
  const { store } = useStoreTheme();
  const [cards, setCards] = useState<CardProduct[] | null>(null);
  const joined = ids.join(",");
  useEffect(() => {
    if (!joined) return setCards([]);
    let live = true;
    fetch(`/api/public/${store.slug}/products?ids=${encodeURIComponent(joined)}`)
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d) => live && setCards(d.products ?? []))
      .catch(() => live && setCards([]));
    return () => {
      live = false;
    };
  }, [joined, store.slug]);
  return cards;
}

export function RecentlyViewed({ exclude }: { exclude: string }) {
  const ids = useList("recent").filter((id) => id !== exclude).slice(0, 4);
  const cards = useCards(ids);
  if (!cards || cards.length === 0) return null;
  return (
    <section className="mt-20" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="sf-h mb-7 text-3xl">Recently viewed</h2>
      <ProductGrid products={cards} columnsDesktop={4} columnsMobile={2} />
    </section>
  );
}

export function WishlistView() {
  const { base } = useStoreTheme();
  const ids = useList("wish");
  const cards = useCards(ids);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6">
      <h1 className="sf-h text-4xl">Your wishlist</h1>
      <p className="sf-muted mt-2">Saved on this device. Tap the heart on any product to add or remove it.</p>
      <div className="mt-8">
        {cards === null ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton aspect-[4/5]" />)}</div>
        ) : cards.length === 0 ? (
          <div className="sf-surface sf-r flex flex-col items-center px-6 py-16 text-center">
            <Heart className="size-8 opacity-40" />
            <p className="mt-3 font-semibold">Nothing saved yet</p>
            <Link href={base} className="sf-btn mt-5 inline-flex h-11 items-center px-6">Browse products</Link>
          </div>
        ) : (
          <ProductGrid products={cards} columnsDesktop={4} columnsMobile={2} />
        )}
      </div>
    </div>
  );
}

export function WishlistLink() {
  const { base } = useStoreTheme();
  const count = useList("wish").length;
  return (
    <Link href={`${base}/wishlist`} className="relative rounded-full p-2.5 transition hover:bg-black/5" aria-label={`Wishlist, ${count} saved`}>
      <Heart className="size-5" />
      {count > 0 && <span className="sf-primary absolute top-1 right-1 grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4 font-bold">{count}</span>}
    </Link>
  );
}
