import { ShoppingCart } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { formatINR } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, Stat } from "@/components/ui";
import { timeAgo } from "@/lib/utils";
import { NudgeButton } from "@/components/dashboard/nudge-button";

export const metadata = { title: "Abandoned carts" };

export default async function CartsPage() {
  const { store } = await requireStore();
  const cutoff = new Date(Date.now() - 30 * 60_000); // idle for 30 min
  const since = new Date(Date.now() - 30 * 86400_000);
  const [carts, recovered] = await Promise.all([
    db.cart.findMany({
      where: { storeId: store.id, recoveredOrderId: null, updatedAt: { lte: cutoff, gte: since }, subtotal: { gt: 0 } },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    db.cart.findMany({ where: { storeId: store.id, recoveredOrderId: { not: null }, nudgedAt: { not: null }, updatedAt: { gte: since } }, select: { subtotal: true } }),
  ]);
  const canNudge = PLANS[store.plan].cartNudges;
  const atRisk = carts.reduce((s, c) => s + c.subtotal, 0);

  return (
    <div>
      <PageHeader title="Abandoned carts" description="Shoppers who added items but didn't order in the last 30 days." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="Carts left" value={carts.length} />
        <Stat label="Value left" value={formatINR(atRisk)} />
        <Stat label="Won back after nudge" value={formatINR(recovered.reduce((s, c) => s + c.subtotal, 0))} sub={`${recovered.length} carts`} />
      </div>
      <Card className="overflow-hidden">
        {carts.length === 0 ? (
          <EmptyState icon={<ShoppingCart className="size-6" />} title="No abandoned carts" description="When a shopper adds items and leaves, they'll appear here after 30 minutes." />
        ) : (
          <ul className="divide-y divide-line">
            {carts.map((c) => {
              const items = c.items as { name: string; variantName: string | null; quantity: number }[];
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{c.customerName ?? "Anonymous shopper"} {c.phone && <span className="text-sm font-normal text-muted">· +91 {c.phone}</span>}</div>
                    <div className="truncate text-sm text-muted">{items.map((i) => `${i.quantity}× ${i.name}${i.variantName ? ` (${i.variantName})` : ""}`).join(", ")}</div>
                    <div className="text-xs text-muted">Last active {timeAgo(c.updatedAt)}</div>
                  </div>
                  <span className="font-semibold tabular-nums">{formatINR(c.subtotal)}</span>
                  {c.nudgedAt && <Badge tone="info">Nudged {timeAgo(c.nudgedAt)}</Badge>}
                  {c.phone ? <NudgeButton id={c.id} allowed={canNudge} /> : <span className="text-xs text-muted">No phone yet</span>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
