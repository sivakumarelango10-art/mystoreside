import Link from "next/link";
import { Lock } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { storeAnalytics } from "@/lib/analytics";
import { formatINR } from "@/lib/money";
import { PLANS } from "@/lib/plans";
import { Card, CardHeader, LinkButton, PageHeader, Stat } from "@/components/ui";
import { Funnel, RevenueBars, ShareBars } from "@/components/charts";
import { cn } from "@/lib/utils";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { store } = await requireStore();
  const advanced = PLANS[store.plan].advancedAnalytics;
  const requested = Number((await searchParams).days) || 30;
  const days = advanced ? ([7, 30, 90].includes(requested) ? requested : 30) : 7;
  const a = await storeAnalytics(store.id, days);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description={advanced ? "Where your buyers come from and where they drop off." : "Starter shows the last 7 days. Growth unlocks 30 and 90 days, funnel and channels."}
        actions={
          <div className="flex gap-1 rounded-full bg-sand p-1 text-sm">
            {[7, 30, 90].map((d) => (
              <Link
                key={d}
                href={advanced || d === 7 ? `/dashboard/analytics?days=${d}` : "/dashboard/settings/billing"}
                className={cn("rounded-full px-3.5 py-1.5 font-medium", days === d ? "bg-white shadow-sm" : "text-ink-2", !advanced && d !== 7 && "opacity-50")}
              >
                {d} days
              </Link>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue" value={formatINR(a.revenue)} />
        <Stat label="Orders" value={a.orders} sub={`Avg ${formatINR(a.aov)}`} />
        <Stat label="Visitors" value={a.visitors.toLocaleString("en-IN")} />
        <Stat label="Conversion" value={`${a.conversion.toFixed(1)}%`} />
      </div>
      <Card>
        <CardHeader title="Daily sales" />
        <div className="p-5"><RevenueBars data={a.series} height={220} /></div>
      </Card>
      <div className="relative grid gap-6 lg:grid-cols-2">
        {!advanced && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-paper/70 backdrop-blur-[2px]">
            <div className="text-center">
              <Lock className="mx-auto size-6 text-muted" />
              <p className="mt-2 font-semibold">Funnel, channels and top buyers</p>
              <LinkButton href="/dashboard/settings/billing" variant="brand" size="sm" className="mt-3">Upgrade to Growth</LinkButton>
            </div>
          </div>
        )}
        <Card>
          <CardHeader title="Shopping funnel" description="From store visit to placed order" />
          <div className="p-5"><Funnel steps={a.funnel} /></div>
        </Card>
        <Card>
          <CardHeader title="Sales by channel" description="Where buyers opened your link from" />
          <div className="p-5">
            {a.channels.length ? <ShareBars rows={a.channels} /> : <p className="py-6 text-center text-sm text-muted">No sales in this period.</p>}
          </div>
        </Card>
        <Card>
          <CardHeader title="Best sellers" />
          <ul className="divide-y divide-line">
            {a.topProducts.length === 0 && <li className="px-5 py-6 text-center text-sm text-muted">No sales in this period.</li>}
            {a.topProducts.map((p, i) => (
              <li key={`${p.productId}-${i}`} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="grid size-6 place-items-center rounded-full bg-sand text-xs font-bold">{i + 1}</span>
                <span className="flex-1 truncate">{p.name}</span>
                <span className="tabular-nums text-muted">{p.quantity} sold</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Top buyers" />
          <ul className="divide-y divide-line">
            {a.topBuyers.length === 0 && <li className="px-5 py-6 text-center text-sm text-muted">No buyers in this period.</li>}
            {a.topBuyers.map((b) => (
              <li key={b.phone} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="flex-1 truncate font-medium">{b.name}</span>
                <span className="text-muted">{b.orders} orders</span>
                <span className="w-24 text-right font-semibold tabular-nums">{formatINR(b.total)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
