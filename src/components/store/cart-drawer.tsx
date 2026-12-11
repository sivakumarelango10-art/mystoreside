"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./cart";
import { useStoreTheme } from "./theme-context";
import { formatINR } from "@/lib/money";
import { Img } from "@/components/img";

export function CartDrawer() {
  const cart = useCart();
  const { base } = useStoreTheme();
  const open = cart.drawerOpen;
  const close = () => cart.setDrawerOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, cart]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col shadow-2xl"
            style={{ backgroundColor: "var(--sf-bg)", color: "var(--sf-text)" }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
          >
            <div className="flex items-center justify-between border-b sf-line px-5 py-4">
              <h2 className="sf-h text-xl">Your cart{cart.count > 0 && <span className="sf-muted ml-2 text-base font-normal">({cart.count})</span>}</h2>
              <button onClick={close} className="rounded-full p-2 hover:bg-black/5" aria-label="Close cart"><X className="size-5" /></button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <motion.div initial={{ scale: 0.6, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }} className="sf-surface grid size-20 place-items-center rounded-full">
                  <ShoppingBag className="size-8 opacity-50" />
                </motion.div>
                <p className="mt-4 font-semibold">Your cart is empty</p>
                <p className="sf-muted mt-1 text-sm">Add something you love and it will wait here.</p>
                <button onClick={close} className="sf-btn mt-6 h-11 px-6 text-sm">Keep shopping</button>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                  <AnimatePresence initial={false}>
                    {cart.items.map((i) => (
                      <motion.li
                        key={`${i.productId}:${i.variantId}`}
                        layout
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 40, height: 0, marginTop: 0 }}
                        className="flex gap-3"
                      >
                        <Link href={`${base}/p/${i.slug}`} onClick={close} className="sf-surface size-20 shrink-0 overflow-hidden sf-r-sm">
                          {i.imageUrl && <Img src={i.imageUrl} alt="" className="size-full object-cover" />}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-2">
                            <p className="line-clamp-2 text-sm font-medium leading-snug">{i.name}</p>
                            <button onClick={() => cart.remove(i.productId, i.variantId)} className="sf-muted -m-1 shrink-0 p-1 hover:text-red-600" aria-label={`Remove ${i.name}`}><Trash2 className="size-4" /></button>
                          </div>
                          {i.variantName && <p className="sf-muted text-xs">{i.variantName}</p>}
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex h-8 items-center rounded-full border sf-line">
                              <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity - 1)} className="grid size-8 place-items-center" aria-label="Decrease quantity"><Minus className="size-3.5" /></button>
                              <motion.span key={i.quantity} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-5 text-center text-sm font-semibold tabular-nums">{i.quantity}</motion.span>
                              <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity + 1)} className="grid size-8 place-items-center" aria-label="Increase quantity"><Plus className="size-3.5" /></button>
                            </div>
                            <span className="text-sm font-semibold tabular-nums">{formatINR(i.price * i.quantity)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t sf-line px-5 py-5">
                  <div className="flex items-baseline justify-between">
                    <span className="sf-muted text-sm">Subtotal</span>
                    <motion.span key={cart.subtotal} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="text-lg font-semibold tabular-nums">{formatINR(cart.subtotal)}</motion.span>
                  </div>
                  <p className="sf-muted mt-1 text-xs">Shipping and coupons are applied at checkout.</p>
                  <Link href={`${base}/checkout`} onClick={close} className="sf-btn mt-4 h-12 w-full text-[15px]">Checkout</Link>
                  <Link href={`${base}/cart`} onClick={close} className="sf-link mx-auto mt-3 block w-fit text-sm font-medium">View full cart</Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
