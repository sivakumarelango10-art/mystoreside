import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS, startOfMonth, limitLabel, monthKey } from "@/lib/plans";
import { formatINR } from "@/lib/money";
import { Card, CardHeader } from "@/components/ui";
import { PlanPicker } from "@/components/dashboard/plan-picker";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Plans & billing" };

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit === Infinity ? 0 : Math.min(100, (used / Math.max(1, limit)) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{label}</span><span className="tabular-nums text-muted">{used} / {limitLabel(limit)}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-sand"><div className={`h-full rounded-full ${pct >= 90 ? "bg-bad" : "bg-night"}`} style={{ width: `${limit === Infinity ? 4 : pct}%` }} /></div>
    </div>
  );
}

export default async function BillingPage() {
  const { store } = await requireStore();
  const plan = PLANS[store.plan];
  const [products, orders, categories, invoices] = await Promise.all([
    db.product.count({ where: { storeId: store.id } }),
    db.order.count({ where: { storeId: store.id, createdAt: { gte: startOfMonth() } } }),
    db.category.count({ where: { storeId: store.id } }),
    db.billingInvoice.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 12 }),
  ]);
  const ai = store.aiPeriod === monthKey() ? store.aiCreditsUsed : 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/settings" className="rounded-full p-2 hover:bg-sand" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <h1 className="h-display text-3xl">Plans & billing</h1>
      </div>
      <Card>
        <CardHeader title={`You're on ${plan.name}`} description={store.planRenewsAt ? `Renews ${formatDate(store.planRenewsAt)} · billed ${store.billingCycle.toLowerCase()}` : "Free forever. Upgrade any time."} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Meter label="Products" used={products} limit={plan.products} />
          <Meter label="Orders this month" used={orders} limit={plan.ordersPerMonth} />
          <Meter label="Categories" used={categories} limit={plan.categories} />
          <Meter label="AI descriptions this month" used={ai} limit={plan.aiCredits} />
        </div>
      </Card>
      <PlanPicker current={store.plan} cycle={store.billingCycle} />
      <Card>
        <CardHeader title="Invoices" />
        {invoices.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">No invoices yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {invoices.map((i) => (
              <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                <span className="flex-1">{PLANS[i.plan].name} · {i.cycle.toLowerCase()}</span>
                <span className="text-muted">{formatDate(i.createdAt)}</span>
                <span className="w-24 text-right font-semibold tabular-nums">{formatINR(i.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-xs text-muted">
        Plan changes apply immediately. Downgrading keeps all your data; anything above the new plan's limits stays saved but you can't add more until you're under the limit.
      </p>
    </div>
  );
}
