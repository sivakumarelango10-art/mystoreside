"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, MessageCircle, Minus, Plus } from "lucide-react";
import { useCart, track } from "./cart";
import { formatINR } from "@/lib/money";
import { cn, whatsappLink } from "@/lib/utils";
import { useOptionalStoreTheme } from "./theme-context";
import { Img } from "@/components/img";

type P = {
  id: string; slug: string; name: string; price: number; compareAtPrice: number | null; stock: number; trackStock: boolean; image: string | null;
  optionName: string | null; variants: { id: string; name: string; price: number | null; stock: number }[];
};

export function ProductBuyBox({ product: p, base, whatsapp, storeName }: { product: P; base: string; whatsapp: string | null; storeName: string }) {
  const cart = useCart();
  const router = useRouter();
  const [variantId, setVariantId] = useState<string | null>(p.variants.find((v) => !p.trackStock || v.stock > 0)?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [needOption, setNeedOption] = useState(false);
  const themeCtx = useOptionalStoreTheme();
  const stickyEnabled = themeCtx?.theme.product.stickyBar ?? true;
  const inclusive = themeCtx?.store.pricesIncludeTax ?? true;
  const mainCta = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    if (!stickyEnabled || !mainCta.current) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(mainCta.current);
    return () => io.disconnect();
  }, [stickyEnabled]);

  const variant = p.variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.price ?? p.price;
  const available = p.trackStock ? (p.variants.length ? variant?.stock ?? 0 : p.stock) : 99;
  const soldOut = p.trackStock && (p.variants.length ? p.variants.every((v) => v.stock <= 0) : p.stock <= 0);
  // Tell the floating WhatsApp button to move up while the sticky bar is on screen.
  const stickyOn = showSticky && !soldOut;
  useEffect(() => {
    const root = document.documentElement;
    if (stickyOn) root.dataset.stickyBar = "";
    else delete root.dataset.stickyBar;
    return () => { delete root.dataset.stickyBar; };
  }, [stickyOn]);
  const off = p.compareAtPrice && p.compareAtPrice > price ? Math.round(((p.compareAtPrice - price) / p.compareAtPrice) * 100) : 0;

  function add(go: boolean) {
    if (p.variants.length && !variant) return setNeedOption(true);
    cart.add({ productId: p.id, variantId, quantity: Math.min(qty, available), name: p.name, variantName: variant?.name ?? null, price, imageUrl: p.image, slug: p.slug });
    if (!cart.preview) track(cart.slug, "ADD_TO_CART", cart.visitorId, cart.source, p.id);
    if (go) router.push(`${base}/checkout`);
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
      cart.setDrawerOpen(true);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex items-baseline gap-3">
        <motion.span key={price} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-semibold tabular-nums">{formatINR(price)}</motion.span>
        {off > 0 && (
          <>
            <span className="sf-muted line-through">{formatINR(p.compareAtPrice!)}</span>
            <span className="text-sp text-sm font-bold">{off}% off</span>
          </>
        )}
      </div>
      <p className="sf-muted mt-1 text-xs">{inclusive ? "Inclusive of all taxes" : "GST added at checkout"}</p>

      {p.variants.length > 0 && (
        <div className="mt-6">
          <div className={cn("mb-2 text-sm font-semibold", needOption && "text-bad")}>{needOption ? `Choose a ${p.optionName?.toLowerCase() ?? "option"}` : p.optionName ?? "Option"}{variant && <span className="sf-muted font-normal">: {variant.name}</span>}</div>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v) => {
              const out = p.trackStock && v.stock <= 0;
              return (
                <button
                  key={v.id}
                  disabled={out}
                  onClick={() => { setVariantId(v.id); setNeedOption(false); setQty(1); }}
                  className={cn(
                    "sf-r-sm relative min-w-12 border px-4 py-2.5 text-sm font-medium transition",
                    v.id === variantId ? "border-transparent text-[var(--sf-bg)]" : "border-[var(--sf-line)] hover:border-[var(--sf-text)]",
                    out && "cursor-not-allowed border-dashed line-through opacity-50",
                  )}
                >
                  {v.id === variantId && <motion.span layoutId="variant-pill" className="sf-r-sm absolute inset-0 bg-[var(--sf-text)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className="relative">{v.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!soldOut && p.trackStock && available > 0 && available <= 5 && <p className="text-sp mt-4 text-sm font-semibold">Only {available} left</p>}

      <div ref={mainCta} className="mt-6 flex items-center gap-3">
        <div className="sf-line flex h-12 items-center rounded-full border">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-12 place-items-center" aria-label="Decrease"><Minus className="size-4" /></button>
          <motion.span key={qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-6 text-center font-semibold tabular-nums">{qty}</motion.span>
          <button onClick={() => setQty((q) => Math.min(available || 1, q + 1))} className="grid size-12 place-items-center" aria-label="Increase"><Plus className="size-4" /></button>
        </div>
        <button disabled={soldOut} onClick={() => add(false)} className="sf-btn-ghost h-12 flex-1 overflow-hidden text-[15px] disabled:opacity-40">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={added ? "a" : "b"} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.18 }} className="inline-flex items-center gap-1.5">
              {added ? <><Check className="size-4" /> Added</> : soldOut ? "Sold out" : "Add to cart"}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
      <button disabled={soldOut} onClick={() => add(true)} className="sf-btn mt-3 h-12 w-full text-[15px] disabled:opacity-40">
        Buy now
      </button>
      {whatsapp && (
        <a href={whatsappLink(whatsapp, `Hi ${storeName}! I'm interested in "${p.name}"${variant ? ` (${variant.name})` : ""}.`)} target="_blank" rel="noreferrer"
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366]/10 text-sm font-semibold text-[#128C7E]">
          <MessageCircle className="size-4" /> Ask on WhatsApp
        </a>
      )}
      <AnimatePresence>
        {stickyOn && (
          <motion.div
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="sf-line fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgb(0_0_0/0.2)] backdrop-blur-xl"
            style={{ backgroundColor: "color-mix(in srgb, var(--sf-bg) 92%, transparent)" }}
          >
            {p.image && <Img src={p.image} alt="" className="sf-r-sm size-11 object-cover max-sm:hidden" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.name}{variant ? `, ${variant.name}` : ""}</p>
              <p className="text-sm font-semibold tabular-nums">{formatINR(price)}</p>
            </div>
            <button onClick={() => add(false)} className="sf-btn h-11 shrink-0 px-6 text-sm">{added ? "Added" : "Add to cart"}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
