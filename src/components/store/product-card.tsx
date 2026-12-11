"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Plus, Star } from "lucide-react";
import { WishlistButton } from "./wishlist";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import { track, useCart } from "./cart";
import { useOptionalStoreTheme } from "./theme-context";
import type { CardProduct } from "@/lib/theme/shelf";
import { Img } from "@/components/img";

export type { CardProduct };

const RATIO = { square: "aspect-square", portrait: "aspect-[4/5]", landscape: "aspect-[4/3]" } as const;

export function ProductCard({ p, base, large }: { p: CardProduct; base: string; large?: boolean }) {
  const ctx = useOptionalStoreTheme();
  const listing = ctx?.theme.listing;
  const cart = useCart();
  const reduce = useReducedMotion();
  const hover = ctx?.theme.motion.hover ?? "lift";
  const [added, setAdded] = useState(false);
  const [picking, setPicking] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const style = listing?.cardStyle ?? "clean";
  const ratio = RATIO[listing?.ratio ?? (large ? "portrait" : "square")];
  const soldOut = p.trackStock && p.stock <= 0;
  const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
  const href = `${base}/p/${p.slug}`;
  const variants = p.variants ?? [];
  // Products with sizes get the same + button; it opens a size picker instead of adding straight away.
  const canQuickAdd = (listing?.quickAdd ?? true) && !soldOut && (!p.hasVariants || variants.length > 0);
  const option = (p.optionName || "option").toLowerCase();

  useEffect(() => {
    if (!picking) return;
    pickerRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    const close = (e: PointerEvent) => { if (!pickerRef.current?.parentElement?.contains(e.target as Node)) setPicking(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPicking(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [picking]);
  const swap = (listing?.hoverSwap ?? true) && p.hoverImage;

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (variants.length) return setPicking((x) => !x);
    addToCart(null);
  }

  function addToCart(v: (typeof variants)[number] | null) {
    setPicking(false);
    cart.add({ productId: p.id, variantId: v?.id ?? null, quantity: 1, name: p.name, variantName: v?.name ?? null, price: v?.price ?? p.price, imageUrl: p.image, slug: p.slug });
    if (!cart.preview) track(cart.slug, "ADD_TO_CART", cart.visitorId, cart.source, p.id);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    cart.setDrawerOpen(true);
  }

  const info = (
    <div className={cn(style === "overlay" ? "absolute inset-x-0 bottom-0 p-3 text-white sm:p-4" : "mt-3 px-0.5", style === "framed" && "px-3 pb-3")}>
      <h3 className={cn("line-clamp-2 text-sm leading-snug sm:text-[15px]", style === "overlay" && "font-semibold")}>{p.name}</h3>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-semibold tabular-nums">{formatINR(p.price)}</span>
        {off > 0 && <span className={cn("text-xs line-through", style === "overlay" ? "text-white/70" : "sf-muted")}>{formatINR(p.compareAtPrice!)}</span>}
      </div>
      {p.rating && (
        <div className={cn("mt-1 flex items-center gap-1 text-xs", style === "overlay" ? "text-white/85" : "sf-muted")}>
          <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
          <span className="tabular-nums">{p.rating.avg.toFixed(1)}</span>
          <span>({p.rating.count})</span>
        </div>
      )}
    </div>
  );

  return (
    <motion.div
      className={cn("sf-card group relative transition-shadow duration-300", style === "framed" && "sf-surface sf-r overflow-hidden")}
      whileHover={reduce || hover !== "lift" ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
    >
      <Link href={href} className="block focus-visible:outline-offset-4" aria-label={`${p.name}, ${formatINR(p.price)}${p.rating ? `, rated ${p.rating.avg.toFixed(1)} of 5` : ""}${soldOut ? ", sold out" : ""}`}>
        <div className={cn("sf-surface relative overflow-hidden", ratio, style !== "framed" && "sf-r")}>
          {p.image ? (
            <>
              <Img
                src={p.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={cn(
                  "absolute inset-0 size-full object-cover transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]",
                  swap && "group-hover:opacity-0",
                  soldOut && "opacity-60 grayscale",
                )}
              />
              {swap && (
                <Img
                  src={p.hoverImage!}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full scale-[1.06] object-cover opacity-0 transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-100 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="sf-h grid size-full place-items-center text-5xl opacity-15">{p.name.slice(0, 1)}</div>
          )}
          {style === "overlay" && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />}
          {off > 0 && !soldOut && <span className="sf-primary absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 text-[11px] font-bold">{off}% off</span>}
          {soldOut && <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">Sold out</span>}
          {style === "overlay" && info}
        </div>
        {style !== "overlay" && info}
      </Link>
      <WishlistButton productId={p.id} name={p.name} className="absolute top-2.5 right-2.5 size-9" />
      {canQuickAdd && (
        <div className="absolute top-14 right-2.5 z-10 flex flex-col items-end">
          <motion.button
            type="button"
            onClick={quickAdd}
            aria-label={variants.length ? `Choose a ${option} and add ${p.name} to cart` : `Add ${p.name} to cart`}
            aria-expanded={variants.length ? picking : undefined}
            aria-haspopup={variants.length ? "true" : undefined}
            whileTap={{ scale: 0.85 }}
            className={cn(
              "sf-btn grid size-9 place-items-center !rounded-full shadow-lg shadow-black/15 transition md:focus-visible:translate-y-0 md:focus-visible:opacity-100",
              !picking && "md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100",
            )}
          >
            {added ? <Check className="size-4" /> : <Plus className={cn("size-4 transition-transform duration-200", picking && "rotate-45")} />}
          </motion.button>
          <AnimatePresence>
            {picking && (
              <motion.div
                ref={pickerRef}
                role="group"
                aria-label={`Choose a ${option}`}
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                style={{ transformOrigin: "top right" }}
                className="sf-r-sm mt-2 w-44 bg-[var(--sf-bg)] text-[var(--sf-text)] max-w-[calc(100vw-2rem)] border border-[var(--sf-line)] p-2.5 shadow-xl shadow-black/15"
              >
                <p className="sf-muted mb-2 text-xs font-medium">Choose a {option}</p>
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((v) => {
                    const out = p.trackStock && v.stock <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={out}
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(v); }}
                        aria-label={`${v.name}${v.price != null && v.price !== p.price ? `, ${formatINR(v.price)}` : ""}${out ? ", sold out" : ""}`}
                        className="sf-r-sm min-h-9 min-w-9 border border-[var(--sf-line)] px-2.5 text-xs font-semibold transition hover:border-[var(--sf-text)] disabled:cursor-not-allowed disabled:line-through disabled:opacity-40"
                      >
                        {v.name}
                        {v.price != null && v.price !== p.price && <span className="sf-muted ml-1 font-normal tabular-nums">{formatINR(v.price)}</span>}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

/** Placeholder shown while a product grid streams in. */
export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[4/5] w-full" />
      <div className="skeleton mt-3 h-3.5 w-3/4" />
      <div className="skeleton mt-2 h-3.5 w-1/3" />
    </div>
  );
}
