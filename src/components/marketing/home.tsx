"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ChevronDown, Package, QrCode, Share2, ShoppingBag, Store } from "lucide-react";
import { TEMPLATES, templateTheme } from "@/lib/theme/templates";
import { headingFont } from "@/lib/theme/fonts";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Sample products for the template preview below. */
const PRODUCTS = [
  ["#E9B9A0", "Block-print kurta", "₹899"],
  ["#B9D1C2", "Cotton dupatta", "₹449"],
  ["#D6C3E6", "Silk-blend saree", "₹2,499"],
  ["#F1DCA6", "Jhumka set", "₹349"],
];

/* ─────────────── How it works: a real sequence, filled as you scroll ─────────────── */

const STEPS = [
  { icon: Store, title: "Pick your link", body: "Choose a name and you're live at yourshop.storehub.in. No domain, hosting or code." },
  { icon: Package, title: "Add products", body: "Photo, price, stock, sizes and colours. About a minute each, from your phone." },
  { icon: Share2, title: "Share it everywhere", body: "Instagram bio, WhatsApp status, broadcast lists. You see which channel sells." },
  { icon: QrCode, title: "Get paid and ship", body: "UPI, cards or COD. Confirm, print a label, send tracking on WhatsApp." },
];

export function Steps() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const width = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const [active, setActive] = useState(-1);
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(3, Math.floor(v * 4.2) - (v < 0.05 ? 1 : 0))));

  return (
    <div ref={ref} className="relative mt-14">
      <div className="absolute top-6 right-[12.5%] left-[12.5%] hidden h-0.5 bg-white/12 md:block">
        <motion.div className="h-full origin-left bg-brand" style={{ width }} />
      </div>
      <ol className="grid gap-10 md:grid-cols-4 md:gap-6">
        {STEPS.map((s, i) => {
          const on = i <= active;
          return (
            <li key={s.title} className="relative flex gap-5 md:flex-col md:items-center md:text-center">
              <motion.span
                animate={{ backgroundColor: on ? "#1C59EE" : "rgba(255,255,255,0.08)", scale: on ? 1 : 0.92 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl text-mist ring-4 ring-night"
              >
                <s.icon className="size-5" />
              </motion.span>
              <div>
                <p className="text-sm text-mist/50">Step {i + 1}</p>
                <h3 className="font-display text-xl font-semibold text-mist">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-mist/65 md:mx-auto md:max-w-[15rem]">{s.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ─────────────── Template switcher: same store, five looks ─────────────── */

export function TemplateSwitcher() {
  const [key, setKey] = useState("bazaar");
  const t = templateTheme(key);
  const tpl = TEMPLATES.find((x) => x.key === key)!;
  const hf = headingFont(t.fonts.heading);
  const r = { none: 0, sm: 6, md: 14, lg: 22 }[t.shape.radius];
  const fontsHref = `https://fonts.googleapis.com/css2?${TEMPLATES.map((x) => headingFont(templateTheme(x.key).fonts.heading))
    .map((f) => `family=${f.family.replace(/ /g, "+")}:wght@${f.weights.split(";").pop()}`)
    .join("&")}&display=swap`;
  const ease = { duration: 0.6, ease: EASE };

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
      <link rel="stylesheet" href={fontsHref} precedence="default" />
      <div>
        <h2 className="h-display text-4xl sm:text-5xl">One store. Any look you want.</h2>
        <p className="mt-4 max-w-md text-lg text-ink-2">
          Pick a template, then drag sections around, change colours and fonts, add a sale countdown or a pop-up. Preview on phone and desktop, publish when you're happy.
        </p>
        <div className="mt-8 flex flex-wrap gap-2" role="radiogroup" aria-label="Templates">
          {TEMPLATES.map((x) => {
            const on = x.key === key;
            const c = templateTheme(x.key).colors;
            return (
              <button key={x.key} role="radio" aria-checked={on} onClick={() => setKey(x.key)} className={cn("relative flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition", on ? "border-ink text-mist" : "border-line bg-white hover:border-ink/40")}>
                {on && <motion.span layoutId="tpl-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative size-3 rounded-full" style={{ background: c.primary }} />
                <span className="relative">{x.name}</span>
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-4 text-sm text-muted">
            {tpl.blurb}
          </motion.p>
        </AnimatePresence>
      </div>

      <motion.div animate={{ backgroundColor: t.colors.background }} transition={ease} className="relative overflow-hidden rounded-[28px] p-4 shadow-[0_40px_80px_-40px_rgb(8_28_68/0.5)] ring-1 ring-black/5 sm:p-5" style={{ color: t.colors.text }}>
        <div className="flex items-center gap-2.5 pb-4">
          <motion.span animate={{ backgroundColor: t.colors.primary, borderRadius: r / 2 }} transition={ease} className="grid size-8 place-items-center text-sm font-bold text-white">T</motion.span>
          <span className="text-lg" style={{ fontFamily: `"${hf.family}", ${hf.fallback}` }}>Threads & Co.</span>
          <ShoppingBag className="ml-auto size-5 opacity-70" />
        </div>
        <motion.div animate={{ backgroundColor: t.colors.accent, borderRadius: r }} transition={ease} className="relative overflow-hidden p-6 sm:p-8">
          <motion.div animate={{ backgroundColor: t.colors.primary }} transition={ease} className="absolute -top-16 -right-10 size-48 rounded-full opacity-60 blur-3xl" />
          <AnimatePresence mode="wait">
            <motion.p key={key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className="relative text-3xl leading-[1.05] text-white sm:text-4xl" style={{ fontFamily: `"${hf.family}", ${hf.fallback}` }}>
              {(t.sections.find((s) => s.type === "hero") as { heading?: string } | undefined)?.heading ?? "New season, made by hand"}
            </motion.p>
          </AnimatePresence>
          <motion.span
            animate={{ backgroundColor: t.shape.buttons === "outline" ? "rgba(0,0,0,0)" : t.colors.primary, borderRadius: t.shape.buttons === "pill" ? 999 : r / 2 }}
            transition={ease}
            className={cn("relative mt-5 inline-block px-5 py-2.5 text-sm font-semibold text-white", t.shape.buttons === "outline" && "ring-2 ring-white ring-inset")}
          >
            Shop now
          </motion.span>
        </motion.div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {PRODUCTS.slice(0, 3).map(([c, n, p], i) => (
            <div key={n}>
              <motion.div animate={{ borderRadius: r, backgroundColor: c }} transition={{ ...ease, delay: i * 0.05 }} className={cn(t.listing.ratio === "square" ? "aspect-square" : "aspect-[4/5]")} />
              <p className="mt-2 truncate text-xs opacity-75">{n}</p>
              <p className="text-sm font-semibold">{p}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/* ─────────────── Builder tile: sections that reorder themselves ─────────────── */

export function ReorderDemo() {
  const [items, setItems] = useState(["Hero banner", "Sale countdown", "Bestsellers", "Reviews"]);
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!inView || reduce) return;
    const t = setInterval(() => setItems((x) => [x[0], x[2], x[1], x[3]]), 2400);
    return () => clearInterval(t);
  }, [inView, reduce]);
  return (
    <ul ref={ref} className="space-y-2">
      {items.map((it) => (
        <motion.li layout key={it} transition={{ type: "spring", stiffness: 300, damping: 28 }} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-sm text-mist">
          <span className="grid grid-cols-2 gap-0.5 opacity-50">{Array.from({ length: 6 }, (_, k) => <span key={k} className="size-1 rounded-full bg-current" />)}</span>
          {it}
        </motion.li>
      ))}
    </ul>
  );
}

/* ─────────────── AI tile: text writes itself ─────────────── */

export function TypingDemo() {
  const full = "Hand block-printed in Jaipur on soft cotton. Breathable for long summer days, with a relaxed straight fit and side pockets.";
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) return setN(full.length);
    const t = setInterval(() => setN((x) => (x >= full.length ? x : x + 2)), 28);
    return () => clearInterval(t);
  }, [inView, reduce, full.length]);
  return (
    <p ref={ref} className="min-h-[4.5rem] text-sm leading-relaxed text-ink-2">
      {full.slice(0, n)}
      {n < full.length && <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-brand align-middle" />}
    </p>
  );
}

/* ─────────────── FAQ ─────────────── */

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div key={q}>
            <button onClick={() => setOpen(on ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-semibold" aria-expanded={on}>
              {q}
              <motion.span animate={{ rotate: on ? 180 : 0 }} className="grid size-8 shrink-0 place-items-center rounded-full bg-sand">
                <ChevronDown className="size-4" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                  <p className="max-w-2xl pb-6 leading-relaxed text-ink-2">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
