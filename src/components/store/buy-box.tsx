"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, MessageCircle, Minus, Plus } from "lucide-react";
import { useCart, track } from "./cart";
import { formatINR } from "@/lib/money";
import { cn, whatsappLink } from "@/lib/utils";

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

  const variant = p.variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.price ?? p.price;
  const available = p.trackStock ? (p.variants.length ? variant?.stock ?? 0 : p.stock) : 99;
  const soldOut = p.trackStock && (p.variants.length ? p.variants.every((v) => v.stock <= 0) : p.stock <= 0);
  const off = p.compareAtPrice && p.compareAtPrice > price ? Math.round(((p.compareAtPrice - price) / p.compareAtPrice) * 100) : 0;

  function add(go: boolean) {
    if (p.variants.length && !variant) return setNeedOption(true);
    cart.add({ productId: p.id, variantId, quantity: Math.min(qty, available), name: p.name, variantName: variant?.name ?? null, price, imageUrl: p.image, slug: p.slug });
    track(cart.slug, "ADD_TO_CART", cart.visitorId, cart.source, p.id);
    if (go) router.push(`${base}/checkout`);
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex items-baseline gap-3">
        <span className="text-2xl font-semibold">{formatINR(price)}</span>
        {off > 0 && (
          <>
            <span className="text-muted line-through">{formatINR(p.compareAtPrice!)}</span>
            <span className="text-sp text-sm font-bold">{off}% off</span>
          </>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>

      {p.variants.length > 0 && (
        <div className="mt-6">
          <div className={cn("mb-2 text-sm font-semibold", needOption && "text-bad")}>{needOption ? `Choose a ${p.optionName?.toLowerCase() ?? "option"}` : p.optionName ?? "Option"}{variant && <span className="font-normal text-muted"> · {variant.name}</span>}</div>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v) => {
              const out = p.trackStock && v.stock <= 0;
              return (
                <button
                  key={v.id}
                  disabled={out}
                  onClick={() => { setVariantId(v.id); setNeedOption(false); setQty(1); }}
                  className={cn(
                    "min-w-12 rounded-xl border px-4 py-2.5 text-sm font-medium transition",
                    v.id === variantId ? "border-black bg-black text-white" : "border-black/15 hover:border-black/40",
                    out && "cursor-not-allowed border-dashed text-muted line-through opacity-60",
                  )}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!soldOut && p.trackStock && available > 0 && available <= 5 && <p className="text-sp mt-4 text-sm font-semibold">Only {available} left</p>}

      <div className="mt-6 flex items-center gap-3">
        <div className="flex h-12 items-center rounded-full border border-black/15">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-12 place-items-center" aria-label="Decrease"><Minus className="size-4" /></button>
          <span className="w-6 text-center font-semibold tabular-nums">{qty}</span>
          <button onClick={() => setQty((q) => Math.min(available || 1, q + 1))} className="grid size-12 place-items-center" aria-label="Increase"><Plus className="size-4" /></button>
        </div>
        <button disabled={soldOut} onClick={() => add(false)} className="h-12 flex-1 rounded-full border-2 border-black font-semibold transition hover:bg-black hover:text-white disabled:opacity-40">
          {added ? <span className="inline-flex items-center gap-1.5"><Check className="size-4" /> Added</span> : soldOut ? "Sold out" : "Add to cart"}
        </button>
      </div>
      <button disabled={soldOut} onClick={() => add(true)} className="btn-store mt-3 h-12 w-full rounded-full font-semibold transition disabled:opacity-40">
        Buy now
      </button>
      {whatsapp && (
        <a href={whatsappLink(whatsapp, `Hi ${storeName}! I'm interested in "${p.name}"${variant ? ` (${variant.name})` : ""}.`)} target="_blank" rel="noreferrer"
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366]/10 text-sm font-semibold text-[#128C7E]">
          <MessageCircle className="size-4" /> Ask on WhatsApp
        </a>
      )}
      {added && (
        <button onClick={() => router.push(`${base}/cart`)} className="mt-3 w-full text-center text-sm font-semibold underline underline-offset-4">View cart ({cart.count})</button>
      )}
    </div>
  );
}
