"use client";

import { useEffect, useState } from "react";
import { useCart, type CartItem } from "./cart";

export type QuoteLine = {
  productId: string; variantId: string | null; name: string; variantName: string | null; slug: string; imageUrl: string | null;
  price: number; quantity: number; available: number | null; lineTotal: number; listPrice?: number | null;
};
export type Quote = {
  lines: QuoteLine[]; issues: string[]; subtotal: number; discount: number; shipping: number; total: number;
  couponCode: string | null; couponError: string | null;
  tax: number; taxInclusive: boolean; saleSavings: number; saleNames: string[];
};

/** Server-priced view of the cart. Also rewrites the local cart when stock or prices changed. */
export function useQuote(coupon: string | null) {
  const cart = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(cart.items.map((i) => [i.productId, i.variantId, i.quantity]));

  useEffect(() => {
    if (!cart.ready) return;
    if (cart.items.length === 0) {
      setQuote(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/public/${cart.slug}/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })), couponCode: coupon }),
    })
      .then((r) => r.json())
      .then((d: { quote?: Quote }) => {
        if (cancelled || !d.quote) return;
        setQuote(d.quote);
        const q = d.quote;
        const drift =
          q.lines.length !== cart.items.length ||
          q.lines.some((l) => {
            const c = cart.items.find((i) => i.productId === l.productId && (i.variantId ?? null) === l.variantId);
            return !c || c.quantity !== l.quantity || c.price !== l.price;
          });
        if (drift) {
          cart.replace(
            q.lines.map<CartItem>((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity, name: l.name, variantName: l.variantName, price: l.price, imageUrl: l.imageUrl, slug: l.slug })),
          );
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, coupon, cart.ready]);

  return { quote, loading };
}
