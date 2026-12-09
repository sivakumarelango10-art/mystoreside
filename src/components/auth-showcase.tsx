"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BadgeCheck, Bell, Package, ShoppingBag } from "lucide-react";

const EVENTS = [
  { icon: ShoppingBag, title: "New order #1042", body: "₹1,348 paid by UPI, ships to Pune" },
  { icon: Bell, title: "Only 2 left", body: "Jhumka set is running low" },
  { icon: BadgeCheck, title: "Payment confirmed", body: "UTR matched for order #1041" },
  { icon: Package, title: "Out for delivery", body: "Order #1039 reaches Kochi today" },
  { icon: ShoppingBag, title: "New order #1043", body: "₹899 cash on delivery, Jaipur" },
];

/** The right-hand panel on login and signup: a live-feeling stream of store events. */
export function AuthShowcase() {
  const reduce = useReducedMotion();
  const [n, setN] = useState(3);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setN((x) => x + 1), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  const visible = [n - 2, n - 1, n].map((k) => ({ k, ...EVENTS[k % EVENTS.length] }));
  return (
    <div className="relative flex h-full flex-col justify-end overflow-hidden bg-moss p-14 text-cream">
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#F6EFE6 1px, transparent 1.3px)", backgroundSize: "22px 22px" }} />
      <div className="pointer-events-none absolute -top-32 -right-32 size-[30rem] rounded-full bg-brand/30 blur-[110px]" />
      <ul className="relative mb-14 flex max-w-sm flex-col gap-3">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((e, i) => (
            <motion.li
              key={e.k}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.92 }}
              animate={{ opacity: i === 2 ? 1 : 0.55 + i * 0.15, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="flex items-center gap-3 rounded-2xl bg-cream/10 p-3.5 ring-1 ring-cream/10 backdrop-blur"
            >
              <span className={i === 2 ? "grid size-10 place-items-center rounded-xl bg-brand text-white" : "grid size-10 place-items-center rounded-xl bg-cream/10"}>
                <e.icon className="size-5" />
              </span>
              <span className="text-sm leading-tight">
                <span className="block font-semibold">{e.title}</span>
                <span className="text-cream/65">{e.body}</span>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <h2 className="h-display relative text-5xl leading-[0.98]">Sell like a brand. Keep it as simple as a chat.</h2>
      <p className="relative mt-4 max-w-md text-cream/65">Orders, payments, stock and a store that looks like yours, all from one place.</p>
    </div>
  );
}
