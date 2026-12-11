"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X } from "lucide-react";
import { LinkButton, Logo } from "@/components/ui";
import { cn } from "@/lib/utils";

const LINKS = [
  ["/#how", "How it works"],
  ["/pricing", "Pricing"],
  ["/tools", "Free tools"],
  ["/s/demo-threads", "Demo store"],
] as const;

/** Sits on the green hero at the top of the homepage, turns solid once you scroll. */
export function NavBar({ dashboardHref }: { dashboardHref: string | null }) {
  const path = usePathname();
  const overHero = path === "/";
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));
  useEffect(() => setOpen(false), [path]);
  const dark = overHero && !scrolled && !open;

  return (
    <header className={cn("sticky top-0 z-40 transition-colors duration-300", dark ? "bg-transparent" : "border-b border-line/70 bg-paper/85 backdrop-blur-xl")}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-8 sm:px-5">
        <Link href="/" aria-label="Storehub home"><Logo light={dark} /></Link>
        <nav className={cn("hidden items-center gap-1 text-sm font-medium md:flex", dark ? "text-mist/80" : "text-ink-2")}>
          {LINKS.map(([href, label]) => {
            const on = href === path;
            return (
              <Link key={href} href={href} className={cn("relative rounded-full px-3 py-1.5 transition", dark ? "hover:text-mist" : "hover:text-ink")}>
                {on && <motion.span layoutId="mk-nav" className={cn("absolute inset-0 rounded-full", dark ? "bg-mist/10" : "bg-sand")} />}
                <span className="relative">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {dashboardHref ? (
            <LinkButton href={dashboardHref} size="sm" variant={dark ? "brand" : "primary"}>Go to dashboard</LinkButton>
          ) : (
            <>
              <Link href="/login" className={cn("hidden px-3 text-sm font-semibold sm:block", dark ? "text-mist/85 hover:text-mist" : "text-ink-2 hover:text-ink")}>Log in</Link>
              <LinkButton href="/signup" variant="brand" size="sm">Start free</LinkButton>
            </>
          )}
          <button onClick={() => setOpen(!open)} className={cn("rounded-full p-2 md:hidden", dark ? "text-mist" : "text-ink")} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line md:hidden">
            <ul className="px-5 py-3">
              {[...LINKS, ["/login", "Log in"] as const].map(([href, label], i) => (
                <motion.li key={href} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link href={href} className="block py-2.5 font-display text-xl font-semibold">{label}</Link>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
