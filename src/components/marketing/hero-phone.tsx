"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowLeft, BadgeCheck, Check, CheckCheck, ShoppingBag, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Homepage hero: one buyer's journey on a phone. A WhatsApp DM gets a store link,
 * the buyer adds two things to the bag, pays by UPI, and the seller gets the order.
 *
 * The phone is drawn flat (no 3D tilt and no blur filters) so its text stays sharp.
 * The steps under it can be tapped to jump to that step or replay it.
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const STEPS = [
  { label: "Chat", ms: 4600 },
  { label: "Shop", ms: 4400 },
  { label: "Order", ms: 4800 },
] as const;
/** When each step's beats happen (ms after the step starts). */
const BEATS: Record<number, number[]> = { 0: [3700], 1: [1300, 2300], 2: [1300, 2100] };

type Product = { name: string; price: number; tile: string; ink: string; art: "kurta" | "dupatta" | "saree" | "jhumka" };
const PRODUCTS: Product[] = [
  { name: "Block-print kurta", price: 899, tile: "#F3C9B1", ink: "#B5532A", art: "kurta" },
  { name: "Cotton dupatta", price: 449, tile: "#C9E0D2", ink: "#2F6B4F", art: "dupatta" },
  { name: "Silk-blend saree", price: 2499, tile: "#DCCDEE", ink: "#6A4A9C", art: "saree" },
  { name: "Jhumka set", price: 349, tile: "#F4E2AE", ink: "#9A6B12", art: "jhumka" },
];
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const TOTAL = PRODUCTS[0].price + PRODUCTS[1].price;

export function HeroPhone() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const prefersReduced = useReducedMotion();
  // The server can't know the motion preference, so the first render is always the animated
  // version; switching after mount keeps server and client HTML identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && !!prefersReduced;
  const [phase, setPhase] = useState(0);
  const [beat, setBeat] = useState(0);
  const [run, setRun] = useState(0); // bumps when a step is tapped, to replay it

  // Reduced motion: show the finished order and let the step buttons switch screens without playback.
  useEffect(() => {
    if (reduce) {
      setPhase(2);
      setBeat(9);
    }
  }, [reduce]);

  useEffect(() => {
    if (reduce || !inView) return;
    setBeat(0);
    const timers = BEATS[phase].map((at, i) => setTimeout(() => setBeat(i + 1), at));
    timers.push(setTimeout(() => setPhase((p) => (p + 1) % STEPS.length), STEPS[phase].ms));
    return () => timers.forEach(clearTimeout);
  }, [phase, run, inView, reduce]);

  const go = (i: number) => {
    setPhase(i);
    setBeat(reduce ? 9 : 0);
    setRun((r) => r + 1);
  };

  const bag = phase === 0 ? 0 : phase === 1 ? Math.min(beat, 2) : 2;

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[330px]">
      {/* soft light behind the phone */}
      <div aria-hidden className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(28_89_238/0.45),transparent)] blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -right-6 bottom-24 -z-10 size-40 rounded-full bg-[radial-gradient(closest-side,rgb(246_180_14/0.35),transparent)] blur-2xl" />

      <div className="rise relative rounded-[2.75rem] bg-[#0B1530] p-[9px] shadow-[0_40px_80px_-28px_rgb(0_0_0/0.75),inset_0_0_0_1px_rgb(255_255_255/0.08)]" style={{ animationDelay: "0.2s", ["--rise-y" as string]: "32px" }}>
        {/* side buttons */}
        <span aria-hidden className="absolute top-28 -left-[3px] h-10 w-[3px] rounded-l bg-[#0B1530]" />
        <span aria-hidden className="absolute top-40 -left-[3px] h-14 w-[3px] rounded-l bg-[#0B1530]" />
        <span aria-hidden className="absolute top-32 -right-[3px] h-16 w-[3px] rounded-r bg-[#0B1530]" />

        <div
          role="img"
          aria-label="A buyer asks about a kurta on WhatsApp, gets a store link, adds a kurta and a dupatta to the bag, and pays by UPI. The seller gets the order with the address filled in."
          className="relative h-[580px] overflow-hidden rounded-[2.2rem] bg-white text-ink antialiased"
        >
          <StatusBar light={phase !== 2} />
          <div aria-hidden className="absolute top-2.5 left-1/2 z-30 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-black" />

          <AnimatePresence mode="wait" initial={false}>
            {phase === 0 && <ChatScreen key={`chat-${run}`} tapped={beat >= 1} still={reduce} />}
            {phase === 1 && <StoreScreen key={`store-${run}`} beat={beat} bag={bag} still={reduce} />}
            {phase === 2 && <CheckoutScreen key={`pay-${run}`} beat={beat} still={reduce} />}
          </AnimatePresence>
          <div aria-hidden className="absolute bottom-1.5 left-1/2 z-30 h-1 w-28 -translate-x-1/2 rounded-full bg-ink/80" />
        </div>
      </div>

      {/* the seller's side of the same moment */}
      <AnimatePresence>
        {phase === 2 && beat >= 2 && (
          <motion.div
            key="order"
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            className="absolute -top-9 -left-6 z-30 flex w-64 items-center gap-3 rounded-2xl bg-white p-3 text-ink shadow-[0_18px_40px_-12px_rgb(8_28_68/0.55)] ring-1 ring-black/5 sm:-left-20"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-night text-haldi">
              <BadgeCheck className="size-5" />
            </span>
            <div className="text-sm leading-tight">
              <p className="font-semibold">New order #1043</p>
              <p className="text-muted">{inr(TOTAL)} paid by UPI, ships to Pune</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* steps: show where the story is, and let people replay a step */}
      <div className="mt-6 flex justify-center gap-2" role="group" aria-label="Demo steps">
        {STEPS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            onClick={() => go(i)}
            aria-pressed={phase === i}
            className={cn(
              "relative h-9 min-w-20 overflow-hidden rounded-full px-4 text-[13px] font-semibold transition-colors",
              phase === i ? "bg-white/14 text-white" : "text-mist/60 hover:text-mist",
            )}
          >
            {phase === i && !reduce && (
              <span
                key={`${run}-${i}`}
                aria-hidden
                className="absolute inset-0 origin-left bg-white/10"
                style={{ animation: `grow-x ${s.ms}ms linear both`, animationPlayState: inView ? "running" : "paused" }}
              />
            )}
            <span className="relative">
              <span className="mr-1.5 tabular-nums opacity-60">{i + 1}</span>
              {s.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StatusBar({ light }: { light: boolean }) {
  return (
    <div className={cn("absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 text-[12px] font-semibold tabular-nums", light ? "text-white" : "text-ink")}>
      <span>9:41</span>
      <span className="flex items-center gap-1.5" aria-hidden>
        <svg viewBox="0 0 18 12" className="h-2.5 w-[15px] fill-current">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 16 12" className="h-2.5 w-3.5 fill-current">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.3-1.4A10.5 10.5 0 0 0 8 .3 10.5 10.5 0 0 0 .7 3.2L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.8c1.3 0 2.5.5 3.4 1.3l1.3-1.4A6.9 6.9 0 0 0 8 4.1a6.9 6.9 0 0 0-4.7 1.8l1.3 1.4C5.5 6.5 6.7 6 8 6Zm0 3.7c-.6 0-1.2.3-1.6.7L8 12l1.6-1.6c-.4-.4-1-.7-1.6-.7Z" />
        </svg>
        <span className="relative h-[11px] w-[22px] rounded-[3px] border border-current/40 p-px">
          <span className="block h-full w-[78%] rounded-[1.5px] bg-current" />
        </span>
      </span>
    </div>
  );
}

/* ─────────── 1. Chat ─────────── */

const CHAT = [
  { me: false, text: "Hi! Price of the blue kurta?", time: "9:38" },
  { me: false, text: "Is size M there? Do you ship to Pune?", time: "9:38" },
  { me: true, text: "Everything's on my store, with sizes and prices 👇", time: "9:40" },
];

function ChatScreen({ tapped, still }: { tapped: boolean; still: boolean }) {
  // a typing indicator before each incoming message, then the message itself
  const at = (i: number) => (still ? 0 : [0.9, 1.9, 2.5][i]);
  return (
    <motion.div className="absolute inset-0 flex flex-col bg-[#EFE7DE]" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="flex items-center gap-2 bg-[#0B6157] px-3 pt-11 pb-2.5 text-white">
        <ArrowLeft className="size-4 opacity-90" aria-hidden />
        <span className="grid size-8 place-items-center rounded-full bg-[#F3C9B1] text-xs font-bold text-[#7A3418]">P</span>
        <div className="leading-tight">
          <p className="text-[14px] font-semibold">Priya</p>
          <TypingStatus still={still} />
        </div>
      </div>
      {/* wallpaper: quiet dot pattern */}
      <div className="relative flex flex-1 flex-col justify-end gap-1.5 bg-[radial-gradient(rgb(11_97_87/0.07)_1.2px,transparent_1.4px)] [background-size:14px_14px] p-3 pb-4">
        <p className="mx-auto mb-1 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-medium text-ink/55 shadow-sm">Today</p>
        {!still && <TypingBubble from={0.15} to={0.85} />}
        {CHAT.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: at(i), type: "spring", stiffness: 420, damping: 28 }}
            style={{ transformOrigin: m.me ? "bottom right" : "bottom left" }}
            className={cn(
              "max-w-[82%] rounded-[10px] px-2.5 pt-1.5 pb-1 text-[13px] leading-snug shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]",
              m.me ? "self-end rounded-tr-[3px] bg-[#D9FDD3]" : "self-start rounded-tl-[3px] bg-white",
            )}
          >
            {m.text}
            <span className="float-right mt-1.5 ml-2 flex items-center gap-0.5 text-[10px] text-ink/45">
              {m.time}
              {m.me && <CheckCheck className="size-3.5 text-[#53BDEB]" aria-hidden />}
            </span>
          </motion.div>
        ))}
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: tapped ? 0.97 : 1 }}
          transition={{ delay: tapped ? 0 : still ? 0 : 3.0, type: "spring", stiffness: 420, damping: 28 }}
          style={{ transformOrigin: "bottom right" }}
          className="relative w-[76%] self-end overflow-hidden rounded-[10px] rounded-tr-[3px] bg-[#D9FDD3] p-1 shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]"
        >
          <div className="overflow-hidden rounded-md bg-white">
            <div className="relative h-16 bg-[linear-gradient(135deg,#1C59EE,#081C44)]">
              <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.22)_1.2px,transparent_1.5px)] [background-size:9px_9px]" />
              <p className="absolute bottom-2 left-2.5 font-display text-[13px] font-bold text-white">Festive edit is live</p>
            </div>
            <div className="px-2.5 py-1.5 text-[11px] leading-tight">
              <p className="font-semibold">Threads & Co.</p>
              <p className="text-ink/50">threads.storehub.in</p>
            </div>
          </div>
          <p className="flex items-center justify-center gap-1 py-1.5 text-[13px] font-semibold text-[#027EB5]">
            <ShoppingBag className="size-3.5" aria-hidden /> Tap to shop
          </p>
          {tapped && <Tap className="top-[70%] left-1/2" />}
        </motion.div>
      </div>
    </motion.div>
  );
}

function TypingStatus({ still }: { still: boolean }) {
  const [typing, setTyping] = useState(!still);
  useEffect(() => {
    if (still) return;
    const t = setTimeout(() => setTyping(false), 2000);
    return () => clearTimeout(t);
  }, [still]);
  return <p className="text-[11px] text-white/75">{typing ? "typing…" : "online"}</p>;
}

function TypingBubble({ from, to }: { from: number; to: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: [0, 1, 1, 0], height: [0, 30, 30, 0] }}
      transition={{ duration: to + 0.1, times: [0, from / to, 0.9, 1], ease: "easeOut" }}
      className="flex items-center gap-1 self-start overflow-hidden rounded-[10px] rounded-tl-[3px] bg-white px-3 shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]"
      aria-hidden
    >
      {[0, 1, 2].map((d) => (
        <motion.span
          key={d}
          className="size-1.5 rounded-full bg-ink/35"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: d * 0.12 }}
        />
      ))}
    </motion.div>
  );
}

/** A fingertip tap: a ring that expands and fades. */
function Tap({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2", className)}>
      <motion.span
        className="block size-9 rounded-full border-2 border-white bg-ink/25"
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 1.5, opacity: 0 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
      />
    </span>
  );
}

/* ─────────── 2. Store ─────────── */

function StoreScreen({ beat, bag, still }: { beat: number; bag: number; still: boolean }) {
  return (
    <motion.div
      className="absolute inset-0 overflow-hidden bg-white"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      <div className="bg-night px-4 pt-11 pb-1.5 text-center text-[10px] font-medium text-mist">Free shipping above ₹999 · COD available</div>
      <div className="flex items-center gap-2 px-4 py-2.5">
        <span className="grid size-7 place-items-center rounded-lg bg-brand text-xs font-bold text-white">T</span>
        <span className="font-logo text-[15px] font-bold">Threads & Co.</span>
        <span className="relative ml-auto">
          <ShoppingBag className="size-[18px]" aria-hidden />
          <AnimatePresence>
            {bag > 0 && (
              <motion.span
                key={bag}
                initial={{ scale: 0.3 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 520, damping: 16 }}
                className="absolute -top-1.5 -right-2 grid size-4 place-items-center rounded-full bg-brand text-[9px] font-bold text-white"
              >
                {bag}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>
      <div className="relative mx-3 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1C59EE,#081C44)] p-4 text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.2)_1.2px,transparent_1.5px)] [background-size:10px_10px]" />
        <div aria-hidden className="absolute -top-6 -right-6 size-24 rounded-full bg-haldi/90" />
        <p className="relative font-display text-[19px] leading-tight font-bold">Festive edit<br />is live</p>
        <span className="relative mt-2.5 inline-block rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink">Shop now</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
        {PRODUCTS.map((p, i) => {
          const added = i < 2 && bag > i;
          return (
            <motion.div
              key={p.name}
              initial={still ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.08, duration: 0.4, ease: EASE }}
              className="relative"
            >
              <Tile p={p} />
              {i < 2 && (
                <span
                  className={cn(
                    "absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full text-white shadow-md transition-colors duration-200",
                    added ? "bg-emerald-600" : "bg-brand",
                  )}
                  aria-hidden
                >
                  {added ? <Check className="size-3.5" strokeWidth={3} /> : <span className="text-sm leading-none font-semibold">+</span>}
                  {!still && beat === i + 1 && <Tap className="top-1/2 left-1/2" />}
                </span>
              )}
              <p className="mt-1.5 truncate text-[11px] text-ink-2">{p.name}</p>
              <p className="text-[12px] font-semibold tabular-nums">{inr(p.price)}</p>
            </motion.div>
          );
        })}
      </div>
      <AnimatePresence>
        {bag > 0 && (
          <motion.div
            initial={{ y: 60 }}
            animate={{ y: 0 }}
            exit={{ y: 60 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="absolute inset-x-3 bottom-4 flex items-center justify-between rounded-2xl bg-ink px-4 py-2.5 text-white shadow-xl"
          >
            <span className="text-[12px]">
              <span className="font-semibold">{bag} in bag</span>
              <span className="text-white/60"> · {inr(bag === 1 ? PRODUCTS[0].price : TOTAL)}</span>
            </span>
            <span className="rounded-full bg-haldi px-3 py-1 text-[11px] font-bold text-ink">Checkout</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** A product photo stand-in: a drawn garment on a block-print tile. */
function Tile({ p, small }: { p: Product; small?: boolean }) {
  return (
    <div
      className={cn("relative grid place-items-center overflow-hidden", small ? "size-11 rounded-lg" : "aspect-square rounded-xl")}
      style={{
        backgroundColor: p.tile,
        backgroundImage: `radial-gradient(${p.ink}22 1.4px, transparent 1.7px), radial-gradient(${p.ink}14 1.4px, transparent 1.7px)`,
        backgroundSize: "12px 12px",
        backgroundPosition: "0 0, 6px 6px",
      }}
    >
      <Garment kind={p.art} ink={p.ink} className={small ? "size-8" : "size-[62%]"} />
    </div>
  );
}

function Garment({ kind, ink, className }: { kind: Product["art"]; ink: string; className?: string }) {
  const s = { fill: "#fff", stroke: ink, strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {kind === "kurta" && (
        <>
          <path {...s} d="M24 8h16l7 4 9 9-5 7-5-4v32H18V24l-5 4-5-7 9-9z" />
          <path {...s} fill="none" d="M27 8q5 9 10 0M32 13v12" />
          {[22, 30, 38, 46].map((y) => (
            <g key={y} fill={ink} opacity={0.55}>
              <circle cx="24" cy={y + 4} r="1.4" />
              <circle cx="32" cy={y + 8} r="1.4" />
              <circle cx="40" cy={y + 4} r="1.4" />
            </g>
          ))}
          <path stroke={ink} strokeWidth="2.5" opacity={0.6} d="M18 52h28" />
        </>
      )}
      {kind === "dupatta" && (
        <>
          <path {...s} d="M12 10q20 10 40 0l-4 40q-16-7-32 0z" />
          <path stroke={ink} strokeWidth="2.5" opacity={0.55} fill="none" d="M15 44q17-6 34 0" />
          {Array.from({ length: 9 }, (_, i) => 18 + i * 3.6).map((x) => (
            <path key={x} stroke={ink} strokeWidth="1.3" d={`M${x} ${50 - Math.abs(x - 32) * 0.12}v6`} />
          ))}
          <g fill={ink} opacity={0.5}>
            <circle cx="24" cy="24" r="1.6" /><circle cx="32" cy="30" r="1.6" /><circle cx="40" cy="24" r="1.6" /><circle cx="32" cy="20" r="1.6" />
          </g>
        </>
      )}
      {kind === "saree" && (
        <>
          {[14, 27, 40].map((y, i) => (
            <g key={y}>
              <rect {...s} x={10 + i} y={y} width={44 - i * 2} height="12" rx="2.5" />
              <path stroke={ink} strokeWidth="2.4" opacity={0.6} d={`M${12 + i} ${y + 9}h${40 - i * 2}`} />
            </g>
          ))}
          <g fill={ink} opacity={0.5}>
            <circle cx="22" cy="20" r="1.4" /><circle cx="32" cy="20" r="1.4" /><circle cx="42" cy="20" r="1.4" />
          </g>
        </>
      )}
      {kind === "jhumka" && (
        <>
          {[20, 44].map((cx) => (
            <g key={cx}>
              <circle {...s} cx={cx} cy="12" r="4" />
              <path stroke={ink} strokeWidth="1.6" d={`M${cx} 16v5`} />
              <path {...s} d={`M${cx - 10} 40q10-22 20 0z`} />
              <path stroke={ink} strokeWidth="1.4" opacity={0.6} fill="none" d={`M${cx - 6} 33q6-4 12 0`} />
              {[-8, -4, 0, 4, 8].map((d) => (
                <circle key={d} cx={cx + d} cy="44" r="1.8" fill={ink} opacity={0.7} />
              ))}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/* ─────────── 3. Checkout ─────────── */

function CheckoutScreen({ beat, still }: { beat: number; still: boolean }) {
  const paying = beat >= 1;
  const done = beat >= 2;
  return (
    <motion.div className="absolute inset-0 bg-[#F4F6FB]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="flex items-center gap-2 bg-white px-4 pt-11 pb-3">
        <ArrowLeft className="size-4" aria-hidden />
        <span className="text-[14px] font-semibold">Checkout</span>
      </div>
      <div className="space-y-2.5 p-3">
        <div className="space-y-2 rounded-2xl bg-white p-3">
          {PRODUCTS.slice(0, 2).map((p) => (
            <div key={p.name} className="flex items-center gap-2.5">
              <Tile p={p} small />
              <div className="min-w-0 flex-1 text-[12px] leading-tight">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-ink/50">{p.art === "kurta" ? "Size M · Qty 1" : "Qty 1"}</p>
              </div>
              <span className="text-[12px] font-semibold tabular-nums">{inr(p.price)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-line pt-2 text-[12px]">
            <span className="text-ink/60">Delivery</span>
            <span className="font-medium text-emerald-700">Free</span>
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-2xl bg-white p-3 text-[12px] leading-snug">
          <Truck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <div>
            <p className="font-semibold">Priya Sharma</p>
            <p className="text-ink/55">14 Lane 6, Koregaon Park, Pune 411001</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-3 text-[12px]">
          <p className="mb-2 font-semibold">Pay with</p>
          <div className="grid grid-cols-2 gap-2">
            <span className="rounded-xl border-2 border-brand bg-brand-soft px-2.5 py-2 font-semibold text-brand-dark">UPI</span>
            <span className="rounded-xl border border-line px-2.5 py-2 text-ink/60">Cash on delivery</span>
          </div>
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-5">
        <motion.span
          animate={{ scale: paying && !done ? 0.97 : 1 }}
          className="relative flex h-11 items-center justify-center overflow-hidden rounded-2xl bg-brand text-[13px] font-bold text-white shadow-lg shadow-brand/30"
        >
          Pay {inr(TOTAL)} by UPI
          {!still && beat === 1 && <Tap className="top-1/2 left-1/2" />}
        </motion.span>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={still ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 32 }}
            className="absolute inset-x-0 bottom-0 z-10 rounded-t-[1.75rem] bg-white px-5 pt-6 pb-9 text-center shadow-[0_-12px_32px_-12px_rgb(8_28_68/0.3)]"
          >
            <svg viewBox="0 0 52 52" className="mx-auto size-14" aria-hidden>
              <circle cx="26" cy="26" r="25" fill="#059669" />
              <motion.path
                d="M15 27l7 7 15-16"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: still ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2, duration: 0.45, ease: "easeOut" }}
              />
            </svg>
            <p className="mt-3 font-display text-lg font-bold">Order placed</p>
            <p className="mt-1 text-[12px] text-ink/60">{inr(TOTAL)} paid. Threads & Co. will WhatsApp you the tracking link.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
