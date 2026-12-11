import Link from "next/link";
import { ArrowRight, Check, CircleDashed, Package, Share2 } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { allowed } from "@/lib/permissions";
import { db } from "@/lib/db";
import { storeAnalytics } from "@/lib/analytics";
import { formatINR } from "@/lib/money";
import { storeUrl } from "@/lib/storefront";
import { Badge, Card, CardHeader, LinkButton, Stat, statusTone } from "@/components/ui";
import { CountUp } from "@/components/motion";
import { RevenueBars } from "@/components/charts";
import { ORDER_STATUS_LABEL, timeAgo, whatsappLink } from "@/lib/utils";
import { CopyButton } from "@/components/copy-button";
import { PLANS, startOfMonth } from "@/lib/plans";

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { user, store, access } = await requireStore();
  const { denied } = await searchParams;
  const [a, recent, productCount, lowStock, monthOrders, awaiting] = await Promise.all([
    storeAnalytics(store.id, 30),
    db.order.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 6, include: { items: { select: { quantity: true } } } }),
    db.product.count({ where: { storeId: store.id } }),
    db.product.findMany({
      where: { storeId: store.id, trackStock: true, status: "ACTIVE", stock: { lte: 3 } },
      orderBy: { stock: "asc" },
      take: 5,
      select: { id: true, name: true, stock: true },
    }),
    db.order.count({ where: { storeId: store.id, createdAt: { gte: startOfMonth() } } }),
    db.order.count({ where: { storeId: store.id, paymentStatus: "AWAITING_CONFIRMATION" } }),
  ]);
  const url = storeUrl(store.slug);
  const plan = PLANS[store.plan];

  const steps = [
    { done: productCount > 0, label: "Add your first product", href: "/dashboard/products/new" },
    { done: Boolean(store.upiId) || store.razorpayEnabled, label: "Set up how you get paid", href: "/dashboard/payments" },
    { done: Boolean(store.logoUrl || store.tagline), label: "Add a logo and tagline", href: "/dashboard/storefront" },
    { done: Boolean(store.shipFromLine1), label: "Add your pickup address", href: "/dashboard/shipping" },
  ];
  const setupDone = steps.every((s) => s.done);
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      {denied && (
        <p role="status" className="rounded-2xl bg-haldi-soft px-4 py-3 text-sm text-ink">
          Your staff account doesn&apos;t include that page. Ask the store owner if you need access.
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greet}, {user.name.split(" ")[0]}</p>
          <h1 className="h-display mt-1 text-3xl sm:text-4xl">Here's how {store.name} is doing</h1>
        </div>
        {allowed(access, "/dashboard/products") && <LinkButton href="/dashboard/products/new" variant="brand"><Package className="size-4" /> Add product</LinkButton>}
      </div>

      {!setupDone && (
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[1fr_1.2fr]">
            <div className="bg-night p-6 text-white">
              <h2 className="h-display text-2xl">Get ready for your first order</h2>
              <p className="mt-2 text-sm text-white/70">{steps.filter((s) => s.done).length} of {steps.length} done. Most sellers finish in under ten minutes.</p>
              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-brand" style={{ width: `${(steps.filter((s) => s.done).length / steps.length) * 100}%` }} />
              </div>
            </div>
            <ul className="divide-y divide-line">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="flex items-center gap-3 px-5 py-3.5 text-sm hover:bg-paper">
                    {s.done ? <Check className="size-5 rounded-full bg-ok p-0.5 text-white" /> : <CircleDashed className="size-5 text-muted" />}
                    <span className={s.done ? "text-muted line-through" : "font-medium"}>{s.label}</span>
                    {!s.done && <ArrowRight className="ml-auto size-4 text-muted" />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {awaiting > 0 && (
        <Link href="/dashboard/orders?payment=AWAITING_CONFIRMATION" className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm">
          <span className="grid size-8 place-items-center rounded-full bg-amber-100 font-bold text-warn">{awaiting}</span>
          <span><b>UPI payment{awaiting > 1 ? "s" : ""} to verify.</b> Match the UTR in your bank app, then mark as paid.</span>
          <ArrowRight className="ml-auto size-4" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue, last 30 days" value={<CountUp value={a.revenue} kind="inr" />} sub={`Avg order ${formatINR(a.aov)}`} />
        <Stat label="Orders, last 30 days" value={<CountUp value={a.orders} />} sub={plan.ordersPerMonth === Infinity ? `${monthOrders} this month` : `${monthOrders} / ${plan.ordersPerMonth} this month`} />
        <Stat label="Visitors, last 30 days" value={<CountUp value={a.visitors} />} sub="Unique shoppers" />
        <Stat label="Conversion" value={<CountUp value={a.conversion} kind="pct" />} sub="Visitors who ordered" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Sales, last 30 days" action={allowed(access, "/dashboard/analytics") ? <Link href="/dashboard/analytics" className="text-sm font-semibold text-brand">Full analytics</Link> : undefined} />
          <div className="p-5">
            <RevenueBars data={a.series} />
          </div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Share your store" description="Put this link in your Instagram bio and WhatsApp status." />
          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            <div className="flex items-center gap-2 rounded-xl bg-sand px-3 py-2.5">
              <code className="min-w-0 flex-1 truncate text-sm">{url.replace(/^https?:\/\//, "")}</code>
              <CopyButton text={url} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white" target="_blank" rel="noreferrer"
                href={whatsappLink("", `Shop from ${store.name} here 👉 ${url}`).replace("wa.me/?", "wa.me/?")}>
                <Share2 className="size-4" /> WhatsApp
              </a>
              <a className="flex items-center justify-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-semibold" href={url} target="_blank" rel="noreferrer">
                View store
              </a>
            </div>
            {lowStock.length > 0 && (
              <div>
                <div className="mb-2 text-sm font-medium text-muted">Running low</div>
                <ul className="space-y-1.5">
                  {lowStock.map((p) => (
                    <li key={p.id} className="flex justify-between text-sm">
                      <Link href={`/dashboard/products/${p.id}`} className="truncate hover:underline">{p.name}</Link>
                      <Badge tone={p.stock === 0 ? "bad" : "warn"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Latest orders" action={<Link href="/dashboard/orders" className="text-sm font-semibold text-brand">All orders</Link>} />
        {recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No orders yet. Share your link to get the first one.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper sm:gap-4 sm:px-5">
                  <span className="w-12 shrink-0 font-mono text-sm text-muted sm:w-14">#{o.number}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{o.customerName}</div>
                    <div className="truncate text-xs text-muted">{(() => { const n = o.items.reduce((s, i) => s + i.quantity, 0); return `${n} ${n === 1 ? "item" : "items"}`; })()} · {timeAgo(o.createdAt)}</div>
                  </div>
                  {/* phones: amount over status; wider screens: status, then amount */}
                  <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-4">
                    <span className="text-sm font-semibold tabular-nums sm:w-24 sm:text-right">{formatINR(o.total)}</span>
                    <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
