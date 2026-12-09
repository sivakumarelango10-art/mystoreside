import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Minus, Package, QrCode, Share2, Sparkles, Store, X } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { PLANS, planOrder } from "@/lib/plans";
import { formatINR } from "@/lib/money";

const STEPS = [
  { icon: Store, title: "Pick your link", body: "Choose a name and get yourshop.storehub link in one step. No domain, no hosting, no code." },
  { icon: Package, title: "Add products", body: "Photo, name, price, stock. Sizes and colours too. Takes about a minute each from your phone." },
  { icon: Share2, title: "Share everywhere", body: "Paste it in your Instagram bio, WhatsApp status and broadcast lists. Every view is tracked." },
  { icon: QrCode, title: "Get paid, ship", body: "Buyers pay by UPI, card or COD. You get an alert, confirm, print a label and ship." },
];

const COMPARE: [string, boolean | "half", boolean | "half", boolean | "half"][] = [
  ["Buyers can browse everything in one place", true, false, "half"],
  ["Orders arrive with address and pincode, no back-and-forth", true, false, true],
  ["UPI, card and cash on delivery", true, "half", true],
  ["Stock updates itself as you sell", true, false, true],
  ["Zero commission on your sales", true, true, false],
  ["Live in minutes from your phone", true, true, false],
];

const FAQ = [
  ["Do I need a website or GST to start?", "No. You get a store link instantly. GST is only needed if your business requires it; you can add your GSTIN later for labels."],
  ["How do I receive money?", "Straight to you. Add your UPI ID and buyers pay you directly, or connect your own Razorpay account for cards and netbanking. Storehub never holds your money."],
  ["Is there really no commission?", "Yes. You pay a flat monthly plan, or nothing on Starter. Razorpay charges its own gateway fee if you use it; UPI has no fee."],
  ["Can buyers order without creating an account?", "Yes. Guest checkout asks only for name, phone and address — the same things you'd ask in DMs."],
  ["What happens if I stop paying?", "Your store drops to Starter. Nothing is deleted."],
];

function Mark({ v }: { v: boolean | "half" }) {
  if (v === "half") return <Minus className="mx-auto size-5 text-warn" />;
  return v ? <Check className="mx-auto size-5 text-ok" /> : <X className="mx-auto size-5 text-bad/70" />;
}

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="grain absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 lg:grid-cols-[1.15fr_1fr] lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink-2">
              <span className="size-1.5 rounded-full bg-ok" /> 0% commission · UPI & COD ready
            </span>
            <h1 className="h-display mt-6 text-5xl sm:text-6xl lg:text-7xl">
              Stop taking orders <span className="text-brand">in DMs.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-2">
              Storehub turns your Instagram and WhatsApp business into a real store link. Buyers browse, pick a size, pay by UPI or COD — and you get the order with the address already filled in.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/signup" variant="brand" size="lg">Create your store free <ArrowRight className="size-4" /></LinkButton>
              <LinkButton href="/s/demo-threads" variant="secondary" size="lg">See a demo store</LinkButton>
            </div>
            <p className="mt-4 text-sm text-muted">Free forever plan · No card needed · Set up from your phone</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -top-6 -left-8 z-10 rotate-[-6deg] rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-sm shadow-lg">Price? Is size M there? 🙏</div>
            <div className="absolute top-24 -right-6 z-10 rotate-[5deg] rounded-2xl rounded-br-sm bg-[#dcf8c6] px-4 py-2.5 text-sm shadow-lg">Here's my store link 👉</div>
            <div className="rounded-[2.5rem] border-[10px] border-ink bg-white shadow-2xl">
              <div className="overflow-hidden rounded-[1.8rem]">
                <div className="bg-moss px-4 py-2 text-center text-[10px] font-medium text-white">Free shipping above ₹999 · COD available</div>
                <div className="flex items-center gap-2 px-4 py-3">
                  <span className="grid size-7 place-items-center rounded-lg bg-brand text-xs font-bold text-white">T</span>
                  <span className="font-display font-bold">Threads & Co.</span>
                </div>
                <div className="mx-3 rounded-2xl bg-gradient-to-br from-[#e8590c] to-[#b5390a] p-5 text-white">
                  <div className="font-display text-xl font-bold leading-tight">Festive edit<br />is live</div>
                  <div className="mt-3 w-fit rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink">Shop now</div>
                </div>
                <div className="grid grid-cols-2 gap-3 p-3">
                  {[["#f2d4c3", "Block-print kurta", "₹899"], ["#d7e3da", "Cotton dupatta", "₹449"], ["#e7dcf0", "Silk-blend saree", "₹2,499"], ["#f4e7c5", "Jhumka set", "₹349"]].map(([c, n, p]) => (
                    <div key={n}>
                      <div className="aspect-square rounded-xl" style={{ background: c }} />
                      <div className="mt-1.5 text-[11px] text-ink-2">{n}</div>
                      <div className="text-xs font-semibold">{p}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-20 bg-ink py-20 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="h-display max-w-2xl text-4xl sm:text-5xl">From first product to first order in an afternoon.</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-2xl bg-white/[0.06] p-6">
                <div className="flex items-center justify-between">
                  <s.icon className="size-6 text-brand" />
                  <span className="font-display text-3xl font-bold text-white/15">0{i + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-white/65">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="h-display text-4xl">Everything the DM hustle needs. Nothing it doesn't.</h2>
            <ul className="mt-8 space-y-5">
              {[
                ["Orders board", "New, packing, shipped, delivered. One tap to WhatsApp the buyer with tracking."],
                ["UPI with verification", "A QR with the exact amount. Buyers enter the UTR, you match it and confirm."],
                ["Shipping labels", "Print 1, 2 or 4 per A4 page with COD amount and pincode in bold."],
                ["Abandoned carts", "See who left items behind and nudge them on WhatsApp with their cart saved."],
                ["Coupons and analytics", "Festive codes, best sellers, and which channel actually sells."],
              ].map(([t, b]) => (
                <li key={t} className="flex gap-4">
                  <Check className="mt-1 size-5 shrink-0 rounded-full bg-moss p-0.5 text-white" />
                  <div><div className="font-semibold">{t}</div><div className="text-sm text-muted">{b}</div></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[1.6fr_repeat(3,1fr)] border-b border-line bg-sand text-center text-xs font-semibold">
              <div className="p-3 text-left text-muted" />
              <div className="bg-brand p-3 text-white">Storehub</div>
              <div className="p-3">DMs only</div>
              <div className="p-3">Marketplaces</div>
            </div>
            {COMPARE.map(([label, a, b, c]) => (
              <div key={label} className="grid grid-cols-[1.6fr_repeat(3,1fr)] items-center border-b border-line text-sm last:border-0">
                <div className="p-3">{label}</div>
                <div className="bg-brand-soft/50 p-3"><Mark v={a} /></div>
                <div className="p-3"><Mark v={b} /></div>
                <div className="p-3"><Mark v={c} /></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <div className="relative overflow-hidden rounded-3xl bg-moss p-8 text-white sm:p-12">
          <Sparkles className="size-6 text-brand" />
          <h2 className="h-display mt-4 max-w-xl text-3xl sm:text-4xl">Write product descriptions in seconds.</h2>
          <p className="mt-3 max-w-xl text-white/70">Type a few notes — &ldquo;pure cotton, 6.3 m, zari border&rdquo; — and Storehub drafts a clear, honest description you can edit. Included on every plan.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="h-display text-4xl">Simple plans. Zero commission.</h2>
          <Link href="/pricing" className="flex items-center gap-1 text-sm font-semibold text-brand">Compare plans <ArrowRight className="size-4" /></Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {planOrder.map((id) => {
            const p = PLANS[id];
            return (
              <div key={id} className={`card p-6 ${id === "GROWTH" ? "border-brand ring-1 ring-brand" : ""}`}>
                <div className="font-display text-xl font-bold">{p.name}</div>
                <div className="mt-2 font-display text-4xl font-bold">{p.monthly ? formatINR(p.monthly) : "₹0"}<span className="text-sm font-normal text-muted">/mo</span></div>
                <p className="mt-2 text-sm text-muted">{p.blurb}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5">
        <h2 className="h-display text-center text-4xl">Questions sellers ask</h2>
        <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-white">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {q}<span className="text-xl text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-5">
        <div className="rounded-3xl bg-brand p-10 text-center text-white sm:p-14">
          <h2 className="h-display text-4xl sm:text-5xl">Your next order shouldn&apos;t start with &ldquo;DM for price&rdquo;.</h2>
          <LinkButton href="/signup" size="lg" className="mt-8 bg-white !text-ink hover:bg-white/90">Create your free store <ArrowRight className="size-4" /></LinkButton>
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-white/80"><MessageCircle className="size-4" /> Order alerts on WhatsApp included</p>
        </div>
      </section>
    </>
  );
}
