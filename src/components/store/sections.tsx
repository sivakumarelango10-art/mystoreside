"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Banknote, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Gift, Leaf, Loader2, MessageCircle, Phone, Play, RefreshCcw, ShieldCheck, Star, Truck } from "lucide-react";
import type { BadgeIcon, Section } from "@/lib/theme/schema";
import { parseVideo } from "@/lib/video";
import { shelf, type CardProduct, type PoolProduct } from "@/lib/theme/shelf";
import { ProductCard } from "./product-card";
import { useStoreTheme } from "./theme-context";
import { cn, whatsappLink } from "@/lib/utils";
import { Img } from "@/components/img";

export type SectionData = {
  categories: { id: string; name: string; slug: string; image: string | null }[];
  banners: { id: string; title: string; subtitle: string | null; imageUrl: string | null; ctaLabel: string | null; ctaUrl: string | null }[];
  catalog: CardProduct[];
  pool: PoolProduct[];
  query: { c?: string; q?: string; sort: string };
};

const EASE = [0.22, 1, 0.36, 1] as const;
type Of<T extends Section["type"]> = Extract<Section, { type: T }>;

/** Renders the homepage sections in order. In the builder each section can be clicked to edit it. */
export function StoreSections({ sections, data, selectedId }: { sections: Section[]; data: SectionData; selectedId?: string | null }) {
  const { preview, theme } = useStoreTheme();
  const filtering = Boolean(data.query.c || data.query.q);
  const animOf = (s: Section) => {
    const a = s.animation === "inherit" ? theme.motion.preset : s.animation;
    return a === "subtle" || a === "none" || theme.motion.preset === "none" ? undefined : a;
  };
  const animKey = sections.map((s) => `${s.id}:${animOf(s) ?? ""}`).join("|");
  useSectionReveal(animKey);
  return (
    <>
      {sections.map((s) => {
        if (s.hidden) return null;
        // While a shopper is searching or filtering, only the catalog matters.
        if (filtering && s.type !== "catalog") return null;
        const vis = cn(!s.showOn.mobile && "max-md:hidden", !s.showOn.desktop && "md:hidden");
        return (
          <div
            key={s.id}
            data-section-id={s.id}
            data-spacing={s.spacing}
            data-anim={animOf(s)}
            className={cn(
              vis,
              preview && "relative cursor-pointer outline-2 -outline-offset-2 outline-transparent transition-[outline-color] hover:outline-dashed hover:outline-[var(--sf-primary)]",
              preview && selectedId === s.id && "!outline-solid !outline-[var(--sf-primary)]",
            )}
            onClick={preview ? () => window.parent.postMessage({ type: "sh:select", id: s.id }, location.origin) : undefined}
          >
            <SectionView s={s} data={data} />
          </div>
        );
      })}
    </>
  );
}

/**
 * Entrance animations. Sections already on screen when the page loads are shown at once (no flash of
 * hidden content), the rest animate in as they scroll into view. Without JavaScript nothing is hidden.
 */
function useSectionReveal(key: string) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".sf");
    if (!root) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-anim]")];
    if (!els.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vh = innerHeight;
    for (const el of els) {
      el.removeAttribute("data-in");
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) el.setAttribute("data-in", "");
    }
    root.setAttribute("data-motion-ready", "");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.filter((el) => !el.hasAttribute("data-in")).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
}

function SectionView({ s, data }: { s: Section; data: SectionData }) {
  switch (s.type) {
    case "hero":
      return <Hero s={s} />;
    case "slideshow":
      return <Slideshow s={s} data={data} />;
    case "featured":
      return <Featured s={s} data={data} />;
    case "categories":
      return <Categories s={s} data={data} />;
    case "catalog":
      return <Catalog s={s} data={data} />;
    case "promo":
      return <Promo s={s} />;
    case "countdown":
      return <Countdown s={s} />;
    case "testimonials":
      return <Testimonials s={s} />;
    case "marquee":
      return <Marquee s={s} />;
    case "gallery":
      return <Gallery s={s} />;
    case "richtext":
      return <RichText s={s} />;
    case "whatsapp":
      return <WhatsAppCta s={s} />;
    case "faq":
      return <Faq s={s} />;
    case "video":
      return <Video s={s} />;
    case "newsletter":
      return <Newsletter s={s} />;
    case "trust":
      return <TrustBadges s={s} />;
  }
}

function Wrap({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20", className)}>
      {children}
    </section>
  );
}

function Heading({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <motion.h2
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE }}
        className="sf-h text-3xl sm:text-4xl"
      >
        {children}
      </motion.h2>
      {action}
    </div>
  );
}

/** In the builder an empty section still shows, so the merchant can see and click it. Buyers never see it. */
function PreviewEmpty({ title, note }: { title?: string; note: string }) {
  const { preview } = useStoreTheme();
  if (!preview) return null;
  return (
    <Wrap>
      {title && <Heading>{title}</Heading>}
      <div className="sf-surface sf-r sf-muted grid min-h-32 place-items-center border-2 border-dashed border-[var(--sf-line)] px-6 py-8 text-center text-sm">{note}</div>
    </Wrap>
  );
}

/** Brand-coloured animated mesh used when a section has no image. */
function Aurora({ className }: { className?: string }) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", className)} aria-hidden>
      <div className="absolute inset-0" style={{ background: "var(--sf-accent)" }} />
      <motion.div
        className="absolute -top-1/3 -left-1/4 size-[80%] rounded-full blur-3xl"
        style={{ background: "var(--sf-primary)", opacity: 0.75 }}
        animate={{ x: ["0%", "18%", "0%"], y: ["0%", "12%", "0%"] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -right-1/4 -bottom-1/3 size-[70%] rounded-full blur-3xl"
        style={{ background: "var(--sf-surface)", opacity: 0.35 }}
        animate={{ x: ["0%", "-15%", "0%"], y: ["0%", "-10%", "0%"] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-0 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1.2px)", backgroundSize: "22px 22px" }} />
    </div>
  );
}

const HERO_H = {
  sm: "min-h-[340px] sm:min-h-[380px]",
  md: "min-h-[440px] sm:min-h-[520px]",
  lg: "min-h-[520px] sm:min-h-[640px]",
  full: "min-h-[calc(100svh-4.5rem)]",
} as const;

function HeroCopy({ s, light }: { s: Of<"hero">; light: boolean }) {
  const words = s.heading.split(" ");
  return (
    <div className={cn("relative max-w-2xl", s.align === "center" && "mx-auto text-center", light && "text-white")}>
      <h1 className="sf-h text-[2.6rem] sm:text-6xl lg:text-7xl" aria-label={s.heading}>
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden>
            {/* CSS entrance (globals.css), so the headline paints before hydration */}
            <span className="word-in inline-block" style={{ animationDelay: `${0.08 + i * 0.06}s` }}>
              {w}&nbsp;
            </span>
          </span>
        ))}
      </h1>
      {s.subheading && (
        <p
          style={{ animationDelay: "0.35s", "--rise-y": "12px" } as React.CSSProperties}
          className={cn("rise mt-4 max-w-lg text-base sm:text-lg", s.align === "center" && "mx-auto", light ? "text-white/85" : "sf-muted")}
        >
          {s.subheading}
        </p>
      )}
      {s.ctaLabel && (
        <div style={{ animationDelay: "0.48s", "--rise-y": "12px" } as React.CSSProperties} className="rise mt-8">
          <a href={s.ctaLink || "#products"} className="sf-btn h-12 px-7 text-[15px]">
            {s.ctaLabel}
          </a>
        </div>
      )}
    </div>
  );
}

function Hero({ s }: { s: Of<"hero"> }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const moving = s.parallax && !reduce;
  const y = useTransform(scrollYProgress, [0, 1], ["0%", moving ? "22%" : "0%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.06, moving ? 1.16 : 1.06]);

  if (s.layout === "split") {
    return (
      <section ref={ref} className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 sm:px-6 md:grid-cols-2 md:gap-14 md:pt-14">
        <div className="order-2 md:order-1">
          <HeroCopy s={{ ...s, align: "left" }} light={false} />
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, rotate: -1.5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, ease: EASE }}
          className={cn("sf-r relative order-1 overflow-hidden md:order-2", HERO_H[s.height === "full" ? "lg" : s.height])}
        >
          {s.image ? <motion.img src={s.image} alt="" style={{ y, scale }} className="absolute inset-0 size-full object-cover" /> : <Aurora />}
        </motion.div>
      </section>
    );
  }

  const hasImg = Boolean(s.image);
  const o = s.overlay / 100;
  return (
    <section
      ref={ref}
      className={cn("relative isolate flex overflow-hidden", HERO_H[s.height], s.layout === "center" || s.align === "center" ? "items-center" : "items-end sm:items-center")}
    >
      {hasImg ? <motion.img src={s.image} alt="" style={{ y, scale }} className="absolute inset-0 -z-10 size-full object-cover" /> : <Aurora className="-z-10" />}
      {hasImg && (
        <div
          className="absolute inset-0 -z-10"
          style={{ background: `linear-gradient(${s.align === "center" ? "0deg" : "90deg"}, rgb(0 0 0 / ${Math.min(0.9, o + 0.2)}), rgb(0 0 0 / ${o}))` }}
        />
      )}
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-6">
        <HeroCopy s={s} light />
      </div>
      <motion.div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 max-sm:hidden"
        animate={reduce ? undefined : { y: [0, 6, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        aria-hidden
      >
        <ChevronDown className="size-5" />
      </motion.div>
    </section>
  );
}

function Slideshow({ s, data }: { s: Of<"slideshow">; data: SectionData }) {
  const { store } = useStoreTheme();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const slides = data.banners;
  const n = slides.length;
  useEffect(() => {
    if (n < 2 || !s.autoplay || paused) return;
    const t = setInterval(() => {
      setDir(1);
      setI((x) => (x + 1) % n);
    }, s.autoplay * 1000);
    return () => clearInterval(t);
  }, [n, s.autoplay, paused]);

  if (n === 0) {
    return (
      <Hero
        s={{
          id: s.id,
          type: "hero",
          hidden: false,
          spacing: "none",
          animation: "inherit",
          showOn: s.showOn,
          heading: store.name,
          subheading: store.tagline ?? "",
          ctaLabel: "Shop now",
          ctaLink: "#products",
          image: "",
          layout: "center",
          height: "md",
          align: "center",
          overlay: 30,
          parallax: false,
        }}
      />
    );
  }
  const go = (d: number) => {
    setDir(d);
    setI((x) => (x + d + n) % n);
  };
  const b = slides[Math.min(i, n - 1)];
  return (
    <section
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured offers"
    >
      <div className="sf-r relative aspect-[4/5] overflow-hidden sm:aspect-[16/7]">
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={b.id}
            className="absolute inset-0"
            initial={{ opacity: 0, x: `${dir * 8}%`, scale: 1.04 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: `${dir * -6}%` }}
            transition={{ duration: 0.8, ease: EASE }}
            drag={n > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
          >
            {b.imageUrl ? <Img src={b.imageUrl} alt="" priority className="absolute inset-0 size-full object-cover" draggable={false} /> : <Aurora />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent sm:bg-gradient-to-r" />
            <div className="relative flex h-full max-w-xl flex-col justify-end p-6 text-white sm:justify-center sm:p-12">
              <motion.h2 initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.7, ease: EASE }} className="sf-h text-4xl sm:text-6xl">
                {b.title}
              </motion.h2>
              {b.subtitle && (
                <motion.p initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.32, duration: 0.7 }} className="mt-3 text-white/85 sm:text-lg">
                  {b.subtitle}
                </motion.p>
              )}
              {b.ctaLabel && (
                <motion.a
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.42, duration: 0.7 }}
                  href={b.ctaUrl || "#products"}
                  className="mt-6 inline-flex h-12 w-fit items-center rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/90"
                >
                  {b.ctaLabel}
                </motion.a>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        {n > 1 && (
          <>
            <div className="absolute right-5 bottom-5 z-10 flex gap-1.5">
              {slides.map((x, j) => (
                <button
                  key={x.id}
                  onClick={() => {
                    setDir(j > i ? 1 : -1);
                    setI(j);
                  }}
                  aria-label={`Show slide ${j + 1}`}
                  aria-current={j === i}
                  className="grid h-8 w-9 place-items-center"
                >
                  {/* thin bar, but a thumb-sized button around it */}
                  <span className="relative h-1.5 w-7 overflow-hidden rounded-full bg-white/35">
                    {j === i && <motion.span layoutId={`dot-${s.id}`} className="absolute inset-0 rounded-full bg-white" />}
                  </span>
                </button>
              ))}
            </div>
            <button onClick={() => go(-1)} className="absolute top-1/2 left-3 z-10 hidden -translate-y-1/2 rounded-full bg-white/85 p-2.5 text-black shadow transition hover:bg-white sm:block" aria-label="Previous slide">
              <ChevronLeft className="size-5" />
            </button>
            <button onClick={() => go(1)} className="absolute top-1/2 right-3 z-10 hidden -translate-y-1/2 rounded-full bg-white/85 p-2.5 text-black shadow transition hover:bg-white sm:block" aria-label="Next slide">
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}

const COLS_MOBILE: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2" };
const COLS_DESKTOP: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };

export function ProductGrid({ products, columnsDesktop, columnsMobile }: { products: CardProduct[]; columnsDesktop: number; columnsMobile: number }) {
  const { base } = useStoreTheme();
  return (
    <motion.div
      className={cn("grid gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5", COLS_MOBILE[columnsMobile] ?? "grid-cols-2", COLS_DESKTOP[columnsDesktop] ?? "lg:grid-cols-4")}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
    >
      {products.map((p) => (
        <motion.div key={p.id} variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}>
          <ProductCard p={p} base={base} />
        </motion.div>
      ))}
    </motion.div>
  );
}

function Featured({ s, data }: { s: Of<"featured">; data: SectionData }) {
  const { base, theme } = useStoreTheme();
  const track = useRef<HTMLDivElement>(null);
  const list = shelf(data.pool, s);
  if (list.length === 0) return <PreviewEmpty title={s.title} note="No products to show here yet. Add products, or change what this shelf shows. Buyers won't see this section until it has products." />;
  const scroll = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.8, behavior: "smooth" });
  if (s.layout === "grid") {
    return (
      <Wrap>
        <Heading>{s.title}</Heading>
        <ProductGrid products={list} columnsDesktop={Math.min(theme.listing.columnsDesktop, 4)} columnsMobile={theme.listing.columnsMobile} />
      </Wrap>
    );
  }
  return (
    <Wrap>
      <Heading
        action={
          list.length > 3 && (
            <div className="hidden gap-2 sm:flex">
              <button onClick={() => scroll(-1)} className="sf-btn-ghost size-10 !rounded-full" aria-label="Scroll left">
                <ChevronLeft className="size-4" />
              </button>
              <button onClick={() => scroll(1)} className="sf-btn-ghost size-10 !rounded-full" aria-label="Scroll right">
                <ChevronRight className="size-4" />
              </button>
            </div>
          )
        }
      >
        {s.title}
      </Heading>
      <div ref={track} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 [scrollbar-width:none] sm:-mx-6 sm:gap-5 sm:px-6">
        {list.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE, delay: Math.min(i, 6) * 0.05 }}
            className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[23%]"
          >
            <ProductCard p={p} base={base} large />
          </motion.div>
        ))}
      </div>
    </Wrap>
  );
}

function Categories({ s, data }: { s: Of<"categories">; data: SectionData }) {
  const { base } = useStoreTheme();
  if (data.categories.length === 0) return <PreviewEmpty title={s.title} note="Add categories under Products > Categories and they'll appear here. Hidden from buyers until then." />;
  const href = (slug: string) => `${base}?c=${slug}#products`;
  if (s.style === "pills") {
    return (
      <Wrap>
        <Heading>{s.title}</Heading>
        <div className="flex flex-wrap gap-2.5">
          {data.categories.map((c) => (
            <Link key={c.id} href={href(c.slug)} className="sf-btn-ghost h-11 px-5 text-sm transition hover:-translate-y-0.5">
              {c.name}
            </Link>
          ))}
        </div>
      </Wrap>
    );
  }
  if (s.style === "circles") {
    return (
      <Wrap>
        <Heading>{s.title}</Heading>
        <div className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-8 sm:px-0">
          {data.categories.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: i * 0.05 }}>
              <Link href={href(c.slug)} className="group flex w-24 shrink-0 flex-col items-center gap-2 text-center sm:w-28">
                <span className="sf-surface relative block size-24 overflow-hidden rounded-full ring-2 ring-transparent ring-offset-4 ring-offset-[var(--sf-bg)] transition group-hover:ring-[var(--sf-primary)] sm:size-28">
                  {c.image && <Img src={c.image} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-110" />}
                </span>
                <span className="text-sm font-medium">{c.name}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </Wrap>
    );
  }
  return (
    <Wrap>
      <Heading>{s.title}</Heading>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {data.categories.slice(0, 8).map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE, delay: i * 0.05 }}
            className={cn(i === 0 && data.categories.length >= 3 && "lg:col-span-2 lg:row-span-2")}
          >
            <Link href={href(c.slug)} className="sf-r sf-surface group relative block aspect-square overflow-hidden">
              {c.image && <Img src={c.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.07]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent" />
              <span className="sf-h absolute bottom-3 left-4 text-xl text-white sm:text-2xl">{c.name}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </Wrap>
  );
}

const SORTS = [
  ["new", "Newest"],
  ["popular", "Popular"],
  ["low", "Price: low to high"],
  ["high", "Price: high to low"],
] as const;

function Catalog({ s, data }: { s: Of<"catalog">; data: SectionData }) {
  const { base, theme } = useStoreTheme();
  const { c, q, sort } = data.query;
  const active = data.categories.find((x) => x.slug === c);
  const href = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ c, q, sort: sort === "new" ? undefined : sort, ...o })) if (v) p.set(k, v);
    const str = p.toString();
    return `${base}${str ? `?${str}` : ""}#products`;
  };
  return (
    <Wrap id="products" className="scroll-mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="sf-h text-3xl sm:text-4xl">{q ? `Results for “${q}”` : active ? active.name : s.title}</h2>
        {s.showSort && (
          <label className="flex items-center gap-2 text-sm">
            <span className="sf-muted">Sort by</span>
            <select
              value={sort}
              onChange={(e) => {
                window.location.href = href({ sort: e.target.value === "new" ? undefined : e.target.value });
              }}
              className="sf-line h-10 rounded-full border bg-transparent px-3 text-sm font-medium outline-none"
            >
              {SORTS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {s.showCategoryFilter && data.categories.length > 0 && (
        <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {[{ id: "all", name: "All", slug: undefined as string | undefined }, ...data.categories].map((x) => {
            const on = x.slug === active?.slug;
            return (
              <Link key={x.id} href={href({ c: x.slug })} scroll={false} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition", !on && "hover:bg-black/5")}>
                {on && <motion.span layoutId="cat-pill" className="sf-primary absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <span className={cn("relative", on && "text-[var(--sf-on-primary)]")}>{x.name}</span>
              </Link>
            );
          })}
        </div>
      )}
      {data.catalog.length === 0 ? (
        <div className="sf-surface sf-r flex flex-col items-center px-6 py-20 text-center">
          <p className="sf-h text-2xl">{q ? "Nothing matches that search" : "New products are on the way"}</p>
          <p className="sf-muted mt-2 text-sm">{q ? "Try a shorter word, or browse everything." : "Check back soon, or message us to ask what's coming."}</p>
          {(q || active) && (
            <Link href={base} className="sf-btn mt-6 h-11 px-6 text-sm">
              Show all products
            </Link>
          )}
        </div>
      ) : (
        <ProductGrid products={data.catalog} columnsDesktop={theme.listing.columnsDesktop} columnsMobile={theme.listing.columnsMobile} />
      )}
    </Wrap>
  );
}

function Promo({ s }: { s: Of<"promo"> }) {
  const tone = s.tone === "primary" ? "sf-primary" : s.tone === "accent" ? "sf-accent" : "sf-surface";
  return (
    <Wrap>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 0.8, ease: EASE }}
        className={cn("sf-r grid overflow-hidden md:grid-cols-2", tone)}
      >
        <div className={cn("relative min-h-64 overflow-hidden md:min-h-96", s.imageSide === "left" ? "md:order-1" : "md:order-2")}>
          {s.image ? (
            <motion.img src={s.image} alt="" initial={{ scale: 1.15 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} className="absolute inset-0 size-full object-cover" />
          ) : (
            <Aurora />
          )}
        </div>
        <div className={cn("flex flex-col justify-center p-8 sm:p-12", s.imageSide === "left" ? "md:order-2" : "md:order-1")}>
          <h2 className="sf-h text-3xl sm:text-5xl">{s.heading}</h2>
          {s.body && <p className="mt-4 max-w-md opacity-80">{s.body}</p>}
          {s.ctaLabel && (
            <a
              href={s.ctaLink || "#products"}
              className={cn("mt-7 inline-flex h-12 w-fit items-center rounded-full px-6 text-sm font-semibold transition hover:-translate-y-0.5", s.tone === "surface" ? "sf-primary" : "bg-white text-black")}
            >
              {s.ctaLabel}
            </a>
          )}
        </div>
      </motion.div>
    </Wrap>
  );
}

function useCountdown(endsAt: string) {
  const end = Date.parse(endsAt);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!Number.isFinite(end) || now === null) return null;
  const left = Math.max(0, end - now);
  return {
    done: left === 0,
    d: Math.floor(left / 86_400_000),
    h: Math.floor(left / 3_600_000) % 24,
    m: Math.floor(left / 60_000) % 60,
    s: Math.floor(left / 1000) % 60,
  };
}

function Digit({ value, label }: { value: number; label: string }) {
  const v = String(value).padStart(2, "0");
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-16 w-16 overflow-hidden rounded-2xl bg-white/12 backdrop-blur sm:h-24 sm:w-24">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={v}
            initial={{ y: "-100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="sf-h absolute inset-0 grid place-items-center text-3xl tabular-nums sm:text-5xl"
          >
            {v}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-2 text-xs opacity-75">{label}</span>
    </div>
  );
}

function Countdown({ s }: { s: Of<"countdown"> }) {
  const t = useCountdown(s.endsAt);
  const { preview } = useStoreTheme();
  const [copied, setCopied] = useState(false);
  if (t?.done && !preview) return null;
  return (
    <Wrap>
      <div className="sf-accent sf-r relative overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-30 blur-3xl" style={{ background: "var(--sf-primary)" }} />
        <h2 className="sf-h relative text-3xl sm:text-5xl">{s.heading}</h2>
        {s.body && <p className="relative mx-auto mt-3 max-w-lg opacity-80">{s.body}</p>}
        <div className="relative mt-8 flex justify-center gap-3 sm:gap-5" role="timer" aria-live="off">
          {t ? (
            <>
              <Digit value={t.d} label="days" />
              <Digit value={t.h} label="hours" />
              <Digit value={t.m} label="minutes" />
              <Digit value={t.s} label="seconds" />
            </>
          ) : (
            preview && <p className="text-sm opacity-75">Set an end date to start the timer.</p>
          )}
        </div>
        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          {s.couponCode && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(s.couponCode).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-dashed border-current/40 px-5 font-mono font-bold tracking-wider"
              aria-label={`Copy code ${s.couponCode}`}
            >
              {s.couponCode} <Copy className="size-4" />
              <span className="font-sans text-xs font-semibold tracking-normal">{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
          {s.ctaLabel && (
            <a href={s.ctaLink || "#products"} className="sf-btn h-12 px-6 text-sm">
              {s.ctaLabel}
            </a>
          )}
        </div>
      </div>
    </Wrap>
  );
}

function Testimonials({ s }: { s: Of<"testimonials"> }) {
  const items = s.items.filter((t) => t.quote);
  if (!items.length) return <PreviewEmpty title={s.title} note="Add a review in the editor to show this section." />;
  return (
    <Wrap>
      <Heading>{s.title}</Heading>
      <div className="grid gap-4 md:grid-cols-3">
        {items.slice(0, 6).map((t, i) => (
          <motion.figure
            key={i}
            initial={{ opacity: 0, y: 30, rotate: i % 2 ? 1.5 : -1.5 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -6 }}
            transition={{ type: "spring", stiffness: 200, damping: 22, delay: i * 0.06 }}
            className={cn("sf-surface sf-r flex flex-col p-6 sm:p-7", i % 3 === 1 && "md:mt-6")}
          >
            <div className="flex gap-0.5" role="img" aria-label={`${t.rating} out of 5 stars`}>
              {Array.from({ length: 5 }, (_, j) => (
                <Star key={j} className={cn("size-4", j < t.rating ? "fill-[var(--sf-primary)] text-[var(--sf-primary)]" : "opacity-25")} />
              ))}
            </div>
            <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed">“{t.quote}”</blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              <span className="sf-primary grid size-9 place-items-center rounded-full text-sm font-bold">{t.name.slice(0, 1) || "?"}</span>
              <span className="text-sm">
                <span className="font-semibold">{t.name}</span>
                {t.place && <span className="sf-muted">, {t.place}</span>}
              </span>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </Wrap>
  );
}

function Marquee({ s }: { s: Of<"marquee"> }) {
  const items = s.items.filter(Boolean);
  if (!items.length) return <PreviewEmpty note="Add a line of text in the editor to start the ticker." />;
  const dur = { slow: "48s", normal: "30s", fast: "16s" }[s.speed];
  const row = [...items, ...items, ...items];
  return (
    <section className="sf-primary mt-14 -rotate-1 overflow-hidden py-4 sm:mt-20 sm:py-5" aria-label={items.join(", ")}>
      <div className="marquee-track" style={{ "--marquee-duration": dur } as React.CSSProperties} aria-hidden>
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {row.map((t, i) => (
              <span key={i} className="sf-h flex items-center gap-8 px-4 text-2xl whitespace-nowrap sm:text-4xl">
                {t}
                <svg viewBox="0 0 24 24" className="size-5 opacity-70" fill="currentColor">
                  <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
                </svg>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

const GALLERY_COLS: Record<number, string> = { 2: "sm:columns-2", 3: "sm:columns-3", 4: "sm:columns-3 lg:columns-4" };

function Gallery({ s }: { s: Of<"gallery"> }) {
  const imgs = s.images.filter((x) => x.url);
  const { preview } = useStoreTheme();
  if (!imgs.length) {
    return preview ? (
      <Wrap>
        <Heading>{s.title}</Heading>
        <div className="sf-surface sf-r sf-muted grid h-48 place-items-center text-sm">Add images to this gallery from the editor.</div>
      </Wrap>
    ) : null;
  }
  return (
    <Wrap>
      <Heading>{s.title}</Heading>
      <div className={cn("columns-2 gap-3 sm:gap-4", GALLERY_COLS[s.columns])}>
        {imgs.map((g, i) => {
          const img = (
            <motion.img
              src={g.url}
              alt=""
              loading="lazy"
              initial={{ opacity: 0, scale: 0.94 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: EASE, delay: (i % 4) * 0.05 }}
              className="sf-r mb-3 w-full break-inside-avoid object-cover transition duration-500 hover:brightness-105 sm:mb-4"
            />
          );
          return g.link ? (
            <a key={i} href={g.link} className="block">
              {img}
            </a>
          ) : (
            <div key={i}>{img}</div>
          );
        })}
      </div>
    </Wrap>
  );
}

function RichText({ s }: { s: Of<"richtext"> }) {
  return (
    <Wrap>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className={cn("max-w-2xl", s.align === "center" && "mx-auto text-center")}
      >
        {s.heading && <h2 className="sf-h text-3xl sm:text-5xl">{s.heading}</h2>}
        <div className="sf-muted mt-5 space-y-4 text-base leading-relaxed sm:text-lg">
          {s.body.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      </motion.div>
    </Wrap>
  );
}

function WhatsAppCta({ s }: { s: Of<"whatsapp"> }) {
  const { store, preview } = useStoreTheme();
  if (!store.whatsapp && !preview) return null;
  return (
    <Wrap>
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: EASE }}
        className="sf-r relative flex flex-col items-start gap-6 overflow-hidden bg-[#0B3D2E] p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-12"
      >
        <div className="pointer-events-none absolute -right-10 -bottom-16 size-64 rounded-full bg-[#25D366]/30 blur-3xl" />
        <div className="relative">
          <h2 className="sf-h text-3xl sm:text-4xl">{s.heading}</h2>
          {s.body && <p className="mt-2 max-w-lg text-white/80">{s.body}</p>}
          {preview && !store.whatsapp && <p className="mt-2 text-xs text-amber-200">Add your WhatsApp number in Settings so buyers see this section.</p>}
        </div>
        <a
          href={whatsappLink(store.whatsapp, `Hi ${store.name}!`)}
          target="_blank"
          rel="noreferrer"
          className="relative inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-semibold text-[#062A1E] transition hover:-translate-y-0.5 hover:bg-[#3be37a]"
        >
          <MessageCircle className="size-4" /> {s.ctaLabel}
        </a>
      </motion.div>
    </Wrap>
  );
}

function Faq({ s }: { s: Of<"faq"> }) {
  const [open, setOpen] = useState<number | null>(0);
  const items = s.items.filter((x) => x.q);
  if (!items.length) return <PreviewEmpty title={s.title} note="Add a question in the editor to show this section." />;
  return (
    <Wrap className="max-w-3xl">
      <Heading>{s.title}</Heading>
      <div className="sf-line divide-y border-y [&>*]:border-[var(--sf-line)]">
        {items.map((f, i) => {
          const on = open === i;
          return (
            <div key={i}>
              <button onClick={() => setOpen(on ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-medium" aria-expanded={on}>
                {f.q}
                <motion.span animate={{ rotate: on ? 180 : 0 }} className="shrink-0">
                  <ChevronDown className="size-5" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                    <p className="sf-muted pb-5 leading-relaxed">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </Wrap>
  );
}

/* ───────────────────────── video ───────────────────────── */

const ASPECT: Record<string, string> = { "16:9": "aspect-video", "9:16": "aspect-[9/16] max-w-sm mx-auto", "1:1": "aspect-square max-w-2xl mx-auto", "4:5": "aspect-[4/5] max-w-md mx-auto" };

function Video({ s }: { s: Of<"video"> }) {
  const { preview } = useStoreTheme();
  const [playing, setPlaying] = useState(false);
  const embed = s.url ? parseVideo(s.url) : null;
  if (!embed) {
    return <PreviewEmpty title={s.title} note={s.url ? "That link isn't a YouTube, Vimeo or video-file link." : "Paste a YouTube, Vimeo or MP4 link in the editor to show your video."} />;
  }
  const poster = s.poster || (embed.kind === "youtube" ? embed.thumb : undefined);
  const frame = cn("relative w-full overflow-hidden bg-black/90", ASPECT[s.aspect], s.width === "contained" && "sf-r");
  const body = (
    <div className={frame}>
      {embed.kind === "file" ? (
        // Autoplay only ever runs muted, which browsers allow and shoppers expect.
        <video className="absolute inset-0 size-full object-cover" src={embed.src} poster={poster} controls={!s.autoplay} autoPlay={s.autoplay && !preview} muted={s.autoplay} loop={s.autoplay} playsInline preload="metadata" />
      ) : playing ? (
        <iframe className="absolute inset-0 size-full" src={embed.src} title={s.title || "Video"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
      ) : (
        // Click-to-load keeps third-party players off the page until someone wants them.
        <button type="button" onClick={(e) => { if (preview) return; e.stopPropagation(); setPlaying(true); }} className="group absolute inset-0 grid place-items-center" aria-label={`Play ${s.title || "video"}`}>
          {poster && <Img src={poster} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03]" loading="lazy" />}
          <span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/15" />
          <span className="sf-primary relative grid size-16 place-items-center rounded-full shadow-xl transition group-hover:scale-110 sm:size-20">
            <Play className="ml-1 size-7 fill-current sm:size-8" />
          </span>
        </button>
      )}
    </div>
  );
  return s.width === "full" ? (
    <section className="pt-14 sm:pt-20">
      {(s.title || s.body) && <div className="mx-auto mb-6 max-w-6xl px-4 sm:px-6"><Heading>{s.title}</Heading>{s.body && <p className="sf-muted -mt-3 max-w-2xl">{s.body}</p>}</div>}
      {body}
    </section>
  ) : (
    <Wrap>
      {s.title && <Heading>{s.title}</Heading>}
      {s.body && <p className="sf-muted -mt-3 mb-6 max-w-2xl">{s.body}</p>}
      {body}
    </Wrap>
  );
}

/* ───────────────────────── newsletter ───────────────────────── */

function Newsletter({ s }: { s: Of<"newsletter"> }) {
  const { store, preview } = useStoreTheme();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return setState("done");
    setState("busy");
    setError("");
    try {
      const res = await fetch(`/api/public/${store.slug}/subscribe`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "newsletter-section" }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't subscribe. Try again.");
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("error");
    }
  }
  const band = s.style === "band";
  const form = (
    <AnimatePresence mode="wait" initial={false}>
      {state === "done" ? (
        <motion.p key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 font-semibold" role="status">
          <Check className="size-5" /> {s.success}
        </motion.p>
      ) : (
        <motion.form key="form" exit={{ opacity: 0, y: -8 }} onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor={`nl-${s.id}`}>Email address</label>
          <input id={`nl-${s.id}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"
            className={cn("h-12 w-full min-w-0 rounded-[var(--sf-btn-radius)] sm:flex-1 border px-4 text-[var(--sf-text)] outline-none focus:ring-2 focus:ring-[var(--sf-primary)]", band ? "border-transparent bg-white" : "sf-line bg-[var(--sf-bg)]")} />
          <button disabled={state === "busy"} className="sf-btn h-12 shrink-0 px-6 disabled:opacity-60">
            {state === "busy" ? <Loader2 className="size-4 animate-spin" /> : s.ctaLabel}
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
  if (band) {
    return (
      <section className="pt-14 sm:pt-20">
        <div className="sf-accent">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl"><h2 className="sf-h text-3xl">{s.heading}</h2><p className="mt-2 opacity-80">{s.body}</p></div>
            <div>{form}{error && <p className="mt-2 text-sm text-red-200">{error}</p>}</div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <Wrap>
      <div className={cn(s.style === "card" && "sf-surface sf-r px-6 py-12 sm:px-12", "flex flex-col items-center text-center")}>
        <h2 className="sf-h text-3xl sm:text-4xl">{s.heading}</h2>
        <p className="sf-muted mt-3 max-w-lg">{s.body}</p>
        <div className="mt-6 flex w-full justify-center">{form}</div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </Wrap>
  );
}

/* ───────────────────────── trust badges ───────────────────────── */

const BADGE: Record<BadgeIcon, typeof Truck> = { truck: Truck, shield: ShieldCheck, refresh: RefreshCcw, cash: Banknote, leaf: Leaf, gift: Gift, star: Star, phone: Phone };

function TrustBadges({ s }: { s: Of<"trust"> }) {
  const items = s.items.filter((i) => i.title);
  if (!items.length) return <PreviewEmpty title={s.title} note="Add a badge in the editor to show this section." />;
  const cards = s.style === "cards";
  return (
    <Wrap>
      {s.title && <Heading>{s.title}</Heading>}
      <ul className={cn("grid gap-4", items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : items.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2", !cards && "sf-line border-y py-8")}>
        {items.map((b, i) => {
          const Icon = BADGE[b.icon];
          return (
            <motion.li key={i} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.07, ease: EASE }}
              className={cn("flex gap-3", cards ? "sf-surface sf-r flex-col p-5" : "items-start")}>
              <span className="sf-primary grid size-10 shrink-0 place-items-center rounded-full"><Icon className="size-5" /></span>
              <span>
                <span className="block font-semibold">{b.title}</span>
                {b.text && <span className="sf-muted mt-0.5 block text-sm">{b.text}</span>}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </Wrap>
  );
}
