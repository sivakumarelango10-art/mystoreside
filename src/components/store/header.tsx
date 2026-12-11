"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, Search, ShoppingBag, X, UserRound } from "lucide-react";
import { WishlistLink } from "./wishlist";
import { useCart } from "./cart";
import { useStoreTheme } from "./theme-context";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

export function AnnouncementBar() {
  const { theme } = useStoreTheme();
  const a = theme.announcement;
  if (!a.enabled || !a.text) return null;
  const inner = a.scroll ? (
    <div className="overflow-hidden" aria-label={a.text}>
      <div className="marquee-track" style={{ "--marquee-duration": "28s" } as React.CSSProperties} aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="px-8">{a.text}</span>
        ))}
      </div>
    </div>
  ) : (
    <p className="px-4 text-center">{a.text}</p>
  );
  return (
    <div className="sf-accent py-2 text-xs font-medium sm:text-sm">
      {a.link ? <a href={a.link} className="block hover:opacity-90">{inner}</a> : inner}
    </div>
  );
}

export function StoreHeader() {
  const { theme, store, base } = useStoreTheme();
  const { count, ready, setDrawerOpen, bump } = useCart();
  const [searching, setSearching] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));
  const h = theme.header;
  const menu = h.menu.filter((m) => m.label);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const brand = (
    <Link href={base} className="flex min-w-0 items-center gap-2.5">
      {store.logoUrl ? (
        <Img src={store.logoUrl} alt="" loading="eager" className="size-9 sf-r-sm object-cover" />
      ) : (
        <span className="sf-primary sf-h grid size-9 place-items-center sf-r-sm text-lg">{store.name.slice(0, 1)}</span>
      )}
      <span className="sf-h truncate text-lg sm:text-xl">{store.name}</span>
    </Link>
  );

  const actions = (
    <div className="flex items-center gap-0.5">
      {h.showSearch && (
        <button onClick={() => setSearching(true)} className="rounded-full p-2.5 transition hover:bg-black/5" aria-label="Search">
          <Search className="size-5" />
        </button>
      )}
      <WishlistLink />
      {store.accounts && (
        <Link href={`${base}/account`} className="hidden rounded-full p-2.5 transition hover:bg-black/5 sm:block" aria-label="Your account and orders">
          <UserRound className="size-5" />
        </Link>
      )}
      <button onClick={() => setDrawerOpen(true)} className="relative rounded-full p-2.5 transition hover:bg-black/5" aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}>
        <motion.span key={bump} className="block" initial={bump ? { rotate: -14, scale: 1.25 } : false} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
          <ShoppingBag className="size-5" />
        </motion.span>
        <AnimatePresence>
          {ready && count > 0 && (
            <motion.span
              key={count}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              className="sf-primary absolute top-0.5 right-0.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );

  const nav = menu.length > 0 && (
    <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
      {menu.map((m, i) => (
        <a key={i} href={m.link || base} className="sf-link py-1">{m.label}</a>
      ))}
    </nav>
  );

  return (
    <header
      className={cn(
        "z-30 transition-[background-color,box-shadow,backdrop-filter] duration-300",
        h.sticky && "sticky top-0",
        scrolled && h.sticky ? "shadow-[0_1px_0_var(--sf-line),0_10px_30px_-18px_rgb(0_0_0/0.25)] backdrop-blur-xl" : "",
      )}
      style={{ backgroundColor: `color-mix(in srgb, var(--sf-bg) ${scrolled ? 86 : 100}%, transparent)` }}
    >
      <div className="relative mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-[4.5rem] sm:px-6">
        {menu.length > 0 && (
          <button onClick={() => setMenuOpen(true)} className="-ml-2 rounded-full p-2.5 md:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
        )}
        {h.layout === "center" ? (
          <>
            <div className="flex flex-1 items-center">{nav}</div>
            <div className="min-w-0 shrink">{brand}</div>
            <div className="flex flex-1 justify-end">{actions}</div>
          </>
        ) : (
          <>
            {brand}
            <div className="ml-auto flex items-center gap-6">
              {nav}
              {actions}
            </div>
          </>
        )}

        <AnimatePresence>
          {searching && (
            <motion.form
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 flex items-center gap-2 px-4 sm:px-6"
              style={{ backgroundColor: "var(--sf-bg)" }}
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(`${base}?q=${encodeURIComponent(q)}#products`);
                setSearching(false);
              }}
            >
              <Search className="sf-muted size-5" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setSearching(false)} placeholder={`Search ${store.name}`} aria-label={`Search ${store.name}`} className="h-11 flex-1 bg-transparent text-base outline-none" />
              <button type="button" onClick={() => setSearching(false)} aria-label="Close search" className="rounded-full p-2 hover:bg-black/5"><X className="size-5" /></button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} />
            <motion.nav
              className="fixed inset-y-0 left-0 z-50 flex w-[82%] max-w-xs flex-col p-6"
              style={{ backgroundColor: "var(--sf-bg)" }}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              aria-label="Store menu"
            >
              <button onClick={() => setMenuOpen(false)} className="-mr-2 self-end rounded-full p-2" aria-label="Close menu"><X className="size-5" /></button>
              <ul className="mt-4 space-y-1">
                {menu.map((m, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                    <a href={m.link || base} onClick={() => setMenuOpen(false)} className="sf-h block py-2.5 text-2xl">{m.label}</a>
                  </motion.li>
                ))}
              </ul>
              {store.accounts && (
                <Link href={`${base}/account`} onClick={() => setMenuOpen(false)} className="mt-6 flex items-center gap-2 border-t border-black/10 pt-5 font-semibold">
                  <UserRound className="size-5" /> Your account and orders
                </Link>
              )}
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
