"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "./cart";
import { useQuote } from "./use-quote";
import { formatINR } from "@/lib/money";
import { Img } from "@/components/img";

export function CartView({ base }: { base: string }) {
  const cart = useCart();
  const params = useSearchParams();
  const [restoring, setRestoring] = useState(Boolean(params.get("restore")));
  const { quote, loading } = useQuote(null);

  // WhatsApp recovery links carry ?restore=<cart token>
  useEffect(() => {
    const token = params.get("restore");
    if (!token || !cart.ready) return;
    fetch(`/api/public/${cart.slug}/cart?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d: { items: { productId: string; variantId: string | null; quantity: number }[] }) => {
        if (d.items?.length && cart.items.length === 0) {
          cart.replace(d.items.map((i) => ({ ...i, name: "…", variantName: null, price: 0, imageUrl: null, slug: "" })));
          localStorage.setItem(`sh_ct_${cart.slug}`, token);
        }
      })
      .finally(() => setRestoring(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready]);

  if (!cart.ready || restoring) return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-muted">Loading your cart…</div>;

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <ShoppingBag className="mx-auto size-10 text-black/20" />
        <h1 className="mt-4 font-store text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-1 text-muted">Find something you love.</p>
        <Link href={base} className="sf-btn mt-6 inline-flex h-12 items-center px-8 font-semibold">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-5">
      <h1 className="font-store text-3xl font-bold">Your cart</h1>
      {quote?.issues.map((m) => <p key={m} className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-warn">{m}</p>)}
      <div className="mt-6 grid gap-8 md:grid-cols-[1.6fr_1fr]">
        <ul className="divide-y divide-black/5">
          {cart.items.map((i) => (
            <li key={`${i.productId}:${i.variantId}`} className="flex gap-4 py-4">
              <Link href={`${base}/p/${i.slug}`} className="size-24 shrink-0 overflow-hidden sf-surface rounded-2xl">
                {i.imageUrl && <Img src={i.imageUrl} alt="" className="size-full object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`${base}/p/${i.slug}`} className="line-clamp-2 font-medium">{i.name}</Link>
                {i.variantName && <span className="text-sm text-muted">{i.variantName}</span>}
                <span className="mt-1 font-semibold">{formatINR(i.price)}</span>
                <div className="mt-auto flex items-center gap-3 pt-2">
                  <div className="flex h-9 items-center rounded-full border border-black/15">
                    <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity - 1)} className="grid size-9 place-items-center" aria-label="Decrease"><Minus className="size-3.5" /></button>
                    <span className="w-5 text-center text-sm font-semibold tabular-nums">{i.quantity}</span>
                    <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity + 1)} className="grid size-9 place-items-center" aria-label="Increase"><Plus className="size-3.5" /></button>
                  </div>
                  <button onClick={() => cart.remove(i.productId, i.variantId)} className="p-2 text-muted hover:text-bad" aria-label="Remove"><Trash2 className="size-4" /></button>
                </div>
              </div>
              <div className="text-right font-semibold tabular-nums">{formatINR(i.price * i.quantity)}</div>
            </li>
          ))}
        </ul>
        <div className="h-fit sf-surface rounded-3xl p-6">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatINR(quote?.subtotal ?? cart.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{loading ? "…" : quote?.shipping ? formatINR(quote.shipping) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(quote?.total ?? cart.subtotal)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-muted">Coupons can be applied at checkout.</p>
          <Link href={`${base}/checkout`} className="sf-btn mt-5 flex h-12 items-center justify-center font-semibold">Checkout</Link>
          <Link href={base} className="mt-3 block text-center text-sm font-medium underline underline-offset-4">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
