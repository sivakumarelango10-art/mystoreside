import Link from "next/link";
import { SincCredit } from "@/components/brand";
import { Check, IndianRupee, Minus, MessageCircle, Printer, ShoppingCart, Sparkles, X } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { Magnetic, Reveal, Stagger, StaggerItem, Tilt } from "@/components/motion";
import { Rise, WordsIn } from "@/components/rise";
import { Faq, ReorderDemo, Steps, TemplateSwitcher, TypingDemo } from "@/components/marketing/home";
import { HeroPhone } from "@/components/marketing/hero-phone";
import { PLANS, planOrder } from "@/lib/plans";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

const COMPARE: [string, boolean | "half", boolean | "half", boolean | "half"][] = [
  ["Buyers browse everything in one place", true, false, "half"],
  ["Orders arrive with address and pincode", true, false, true],
  ["UPI, card and cash on delivery", true, "half", true],
  ["Stock updates itself as you sell", true, false, true],
  ["Your own brand, colours and layout", true, false, false],
  ["Zero commission on your sales", true, true, false],
];

const FAQ: [string, string][] = [
  ["Do I need a website or GST to start?", "No. You get a store link the moment you sign up. Add your GSTIN later if your business needs it, and it will appear on invoices and labels."],
  ["How do I receive money?", "Straight to you. Add your UPI ID and buyers pay you directly, or connect your own Razorpay account for cards and netbanking. Storehub never holds your money."],
  ["Is there really no commission?", "None. You pay a flat monthly plan, or nothing on Starter. Razorpay charges its own gateway fee if you use it; UPI has no fee."],
  ["Can I make the store look like my brand?", "Yes. Start from a template, then use the visual builder to drag sections, upload banners and change colours, fonts and buttons. Preview every change before you publish."],
  ["Can buyers order without an account?", "Yes. Checkout asks for name, phone and address, the same things you'd ask in DMs, and nothing more."],
];

function Mark({ v }: { v: boolean | "half" }) {
  if (v === "half") return <Minus className="mx-auto size-5 text-warn" aria-label="Partly" />;
  return v ? <Check className="mx-auto size-5 text-ok" aria-label="Yes" /> : <X className="mx-auto size-5 text-bad/60" aria-label="No" />;
}

export function MarketingHome() {
  return (
    <>
      {/* hero */}
      <section className="relative -mt-16 overflow-hidden bg-night pt-16 text-mist">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#EEF3FF 1px, transparent 1.3px)", backgroundSize: "22px 22px" }} />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[38rem] rounded-full bg-brand/25 blur-[120px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-24 lg:grid-cols-[1.1fr_1fr] lg:pt-20 lg:pb-28">
          <div>
            <Rise y={16}>
              <p className="inline-flex items-center gap-2 rounded-full bg-mist/10 px-3.5 py-1.5 text-sm text-mist/85">
                <span className="size-2 rounded-full bg-haldi" /> Zero commission, UPI and COD ready
              </p>
            </Rise>
            <h1 className="h-display mt-6 text-[3.2rem] leading-[0.95] sm:text-7xl lg:text-[5.4rem]" style={{ letterSpacing: "-0.04em" }}>
              <WordsIn text="Stop taking orders in DMs." delay={0.1} />
            </h1>
            <Rise delay={0.45} y={18}>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-mist/75">
                Storehub turns your Instagram and WhatsApp business into a real store. Buyers browse, pick a size and pay by UPI or COD. You get the order with the address already filled in.
              </p>
            </Rise>
            <Rise delay={0.55} y={18}>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Magnetic>
                  <LinkButton href="/signup" variant="haldi" size="lg" className="h-14 px-8 text-base shadow-[0_14px_30px_-10px_rgb(246_180_14/0.55)]">
                    Create your store free
                  </LinkButton>
                </Magnetic>
                <LinkButton href="/s/demo-threads" variant="ghost" size="lg" className="h-14 px-6 text-base !text-mist ring-1 ring-mist/25 hover:!bg-mist/10">
                  See a demo store
                </LinkButton>
              </div>
              <p className="mt-5 text-sm text-mist/55">Free plan, no card needed. Set it up from your phone.</p>
              <SincCredit tone="dark" className="mt-4" />
            </Rise>
          </div>
          <HeroPhone />
        </div>
      </section>
      <div className="scallop" aria-hidden />

      {/* template switcher */}
      <section className="mx-auto max-w-6xl px-5 pt-24 pb-24 sm:pt-28">
        <TemplateSwitcher />
      </section>

      {/* how it works */}
      <section id="how" className="scroll-mt-20 bg-night py-24 text-mist">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal>
            <h2 className="h-display max-w-2xl text-4xl sm:text-5xl">From first product to first order in an afternoon.</h2>
          </Reveal>
          <Steps />
        </div>
      </section>

      {/* features bento */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <Reveal>
          <h2 className="h-display max-w-3xl text-4xl sm:text-5xl">Everything the DM hustle needs. Nothing it doesn't.</h2>
        </Reveal>
        <Stagger className="mt-12 grid auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-6" gap={0.08}>
          <StaggerItem className="md:col-span-4 md:row-span-2">
            <div className="flex h-full flex-col justify-between gap-8 overflow-hidden rounded-[28px] bg-night p-7 text-mist sm:p-9">
              <div>
                <h3 className="font-display text-3xl font-semibold">A store builder you'll actually enjoy</h3>
                <p className="mt-2 max-w-md text-mist/70">Drag sections into place, upload banners, set colours and fonts, and watch your store update as you go. Undo anything. Publish when it looks right.</p>
              </div>
              <div className="grid items-end gap-6 sm:grid-cols-2">
                <ReorderDemo />
                <div className="flex flex-wrap gap-2">
                  {["Hero", "Countdown", "Reviews", "Pop-up", "Ticker", "Gallery", "FAQ", "Custom CSS"].map((t) => (
                    <span key={t} className="rounded-full border border-mist/20 px-3 py-1 text-sm text-mist/80">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </StaggerItem>
          <StaggerItem className="md:col-span-2">
            <div className="flex h-full flex-col rounded-[28px] bg-haldi p-7 text-ink">
              <IndianRupee className="size-7" />
              <h3 className="mt-auto font-display text-2xl font-semibold">UPI with proof</h3>
              <p className="mt-1.5 text-sm text-ink/75">A QR with the exact amount. Buyers add the UTR, you match it and confirm.</p>
            </div>
          </StaggerItem>
          <StaggerItem className="md:col-span-2">
            <Tilt className="h-full">
              <div className="flex h-full flex-col rounded-[28px] border border-line bg-white p-7">
                <div className="w-fit -rotate-2 rounded-lg border-2 border-dashed border-ink/20 bg-paper px-3 py-2 font-mono text-[11px] leading-tight">
                  <p className="font-bold">COD ₹1,348</p>
                  <p>Priya S, Pune 411001</p>
                </div>
                <h3 className="mt-auto flex items-center gap-2 font-display text-2xl font-semibold"><Printer className="size-5" /> Shipping labels</h3>
                <p className="mt-1.5 text-sm text-muted">Print 1, 2 or 4 a page, with COD amount and pincode in bold.</p>
              </div>
            </Tilt>
          </StaggerItem>
          <StaggerItem className="md:col-span-3">
            <div className="flex h-full flex-col rounded-[28px] bg-tint p-7">
              <div className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-sm shadow-sm">
                Hi Ananya, your kurta is still in your cart. Here's 10% off to finish your order.
              </div>
              <h3 className="mt-auto flex items-center gap-2 pt-6 font-display text-2xl font-semibold"><ShoppingCart className="size-5" /> Win back abandoned carts</h3>
              <p className="mt-1.5 text-sm text-ink-2">See who left items behind and nudge them on WhatsApp with the cart saved.</p>
            </div>
          </StaggerItem>
          <StaggerItem className="md:col-span-3">
            <div className="flex h-full flex-col rounded-[28px] border border-line bg-white p-7">
              <p className="flex items-center gap-2 text-sm font-semibold text-brand-dark"><Sparkles className="size-4" /> Writing your description</p>
              <div className="mt-3">
                <TypingDemo />
              </div>
              <h3 className="mt-auto pt-4 font-display text-2xl font-semibold">Product copy in seconds</h3>
              <p className="mt-1.5 text-sm text-muted">Type a few notes and get a clear, honest description to edit.</p>
            </div>
          </StaggerItem>
        </Stagger>
      </section>

      {/* comparison */}
      <section className="mx-auto max-w-4xl px-5">
        <Reveal>
          <h2 className="h-display text-center text-4xl sm:text-5xl">Why sellers switch</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-10 overflow-x-auto rounded-[28px] border border-line bg-white">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-center">
                  <th className="p-4 text-left font-normal text-muted"><span className="sr-only">Feature</span></th>
                  <th className="bg-night p-4 font-display text-base font-semibold text-mist">Storehub</th>
                  <th className="p-4 font-semibold">DMs only</th>
                  <th className="p-4 font-semibold">Marketplaces</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([label, a, b, c]) => (
                  <tr key={label} className="border-t border-line">
                    <td className="p-4">{label}</td>
                    <td className="bg-night/5 p-4"><Mark v={a} /></td>
                    <td className="p-4"><Mark v={b} /></td>
                    <td className="p-4"><Mark v={c} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      {/* pricing teaser */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <h2 className="h-display text-4xl sm:text-5xl">Simple plans. Zero commission.</h2>
          </Reveal>
          <Link href="/pricing" className="text-sm font-semibold text-brand-dark underline-offset-4 hover:underline">Compare every feature</Link>
        </div>
        <Stagger className="mt-10 grid gap-4 md:grid-cols-3">
          {planOrder.map((id) => {
            const p = PLANS[id];
            const hot = id === "GROWTH";
            return (
              <StaggerItem key={id}>
                <Tilt max={4} className="h-full">
                  <div className={cn("relative flex h-full flex-col rounded-[28px] p-7", hot ? "bg-ink text-mist" : "border border-line bg-white")}>
                    {hot && <span className="absolute top-6 right-6 rounded-full bg-haldi px-3 py-1 text-xs font-bold text-ink">Most picked</span>}
                    <p className="font-display text-xl font-semibold">{p.name}</p>
                    <p className="mt-3 font-display text-5xl font-bold tracking-tight">
                      {p.monthly ? formatINR(p.monthly) : "₹0"}
                      <span className={cn("ml-1 text-base font-normal", hot ? "text-mist/60" : "text-muted")}>a month</span>
                    </p>
                    <p className={cn("mt-3 text-sm", hot ? "text-mist/70" : "text-muted")}>{p.blurb}</p>
                    <ul className="mt-6 space-y-2 text-sm">
                      {p.highlights.slice(0, 4).map((h) => (
                        <li key={h} className="flex gap-2"><Check className={cn("mt-0.5 size-4 shrink-0", hot ? "text-haldi" : "text-ok")} />{h}</li>
                      ))}
                    </ul>
                    <LinkButton href="/signup" variant={hot ? "brand" : "secondary"} className="mt-8 h-11">{p.monthly ? `Start with ${p.name}` : "Start free"}</LinkButton>
                  </div>
                </Tilt>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* faq */}
      <section className="mx-auto max-w-3xl px-5">
        <Reveal>
          <h2 className="h-display mb-8 text-4xl sm:text-5xl">Questions sellers ask</h2>
        </Reveal>
        <Faq items={FAQ} />
      </section>

      {/* final call */}
      <section className="relative mt-28 -mb-24 bg-night text-mist">
        <div className="scallop absolute inset-x-0 top-0 -translate-y-full rotate-180" aria-hidden />
        <div className="mx-auto max-w-4xl px-5 py-24 text-center">
          <Reveal>
            <h2 className="h-display text-5xl sm:text-6xl">Your next order shouldn't start with "DM for price".</h2>
          </Reveal>
          <Reveal delay={0.15}>
            <Magnetic className="mt-10">
              <LinkButton href="/signup" variant="haldi" size="lg" className="h-14 px-9 text-base">Create your free store</LinkButton>
            </Magnetic>
            <p className="mt-6 flex items-center justify-center gap-2 text-sm text-mist/65"><MessageCircle className="size-4" /> Order alerts on WhatsApp are included on every plan.</p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
