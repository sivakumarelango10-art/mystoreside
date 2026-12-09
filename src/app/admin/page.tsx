import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { PLANS } from "@/lib/plans";
import { Badge, Card, CardHeader, Logo, Stat } from "@/components/ui";
import { AdminStoreControls } from "@/components/admin-store-controls";
import { SupportCenter } from "@/components/support-center";
import { formatDate, cn } from "@/lib/utils";

export const metadata = { title: "Platform admin", robots: { index: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  await requireAdmin();
  const { tab = "stores", q } = await searchParams;
  const since = new Date(Date.now() - 30 * 86400_000);
  const [users, stores, paid, gmv, openTickets] = await Promise.all([
    db.user.count(),
    db.store.count(),
    db.store.count({ where: { plan: { not: "FREE" } } }),
    db.order.aggregate({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, _sum: { total: true }, _count: true }),
    db.supportTicket.count({ where: { status: "OPEN" } }),
  ]);
  const mrr = (await db.store.findMany({ where: { plan: { not: "FREE" } }, select: { plan: true, billingCycle: true } })).reduce(
    (s, st) => s + (st.billingCycle === "YEARLY" ? Math.round(PLANS[st.plan].yearly / 12) : PLANS[st.plan].monthly),
    0,
  );

  return (
    <div className="min-h-dvh bg-paper">
      <header className="flex h-14 items-center gap-4 border-b border-line bg-white px-6">
        <Logo />
        <Badge tone="warn">Platform admin</Badge>
        <Link href="/dashboard" className="ml-auto text-sm font-semibold text-ink-2">Back to my store</Link>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Stat label="Merchants" value={users} />
          <Stat label="Stores" value={stores} sub={`${paid} paying`} />
          <Stat label="MRR" value={formatINR(mrr)} />
          <Stat label="GMV · 30d" value={formatINR(gmv._sum.total ?? 0)} sub={`${gmv._count} orders`} />
          <Stat label="Open tickets" value={openTickets} />
        </div>
        <div className="flex gap-1 rounded-full bg-sand p-1 text-sm w-fit">
          {[["stores", "Stores"], ["tickets", "Support tickets"]].map(([k, l]) => (
            <Link key={k} href={`/admin?tab=${k}`} className={cn("rounded-full px-4 py-1.5 font-medium", tab === k ? "bg-white shadow-sm" : "text-ink-2")}>{l}</Link>
          ))}
        </div>
        {tab === "tickets" ? <Tickets /> : <Stores q={q} />}
      </main>
    </div>
  );
}

async function Stores({ q }: { q?: string }) {
  const list = await db.store.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q.toLowerCase() } }, { owner: { email: { contains: q, mode: "insensitive" } } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { owner: { select: { email: true, name: true } }, _count: { select: { products: true, orders: true } } },
  });
  return (
    <Card className="overflow-hidden">
      <CardHeader title="Stores" action={<form><input name="q" defaultValue={q} placeholder="Search" className="input h-9 w-56" /><input type="hidden" name="tab" value="stores" /></form>} />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="px-5 py-3">Store</th><th className="px-3 py-3">Owner</th><th className="px-3 py-3">Products</th><th className="px-3 py-3">Orders</th><th className="px-3 py-3">Created</th><th className="px-5 py-3">Plan & status</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-3"><a href={`/s/${s.slug}`} target="_blank" rel="noreferrer" className="font-medium hover:underline">{s.name}</a><div className="text-xs text-muted">/{s.slug}</div></td>
                <td className="px-3 py-3"><div>{s.owner.name}</div><div className="text-xs text-muted">{s.owner.email}</div></td>
                <td className="px-3 py-3 tabular-nums">{s._count.products}</td>
                <td className="px-3 py-3 tabular-nums">{s._count.orders}</td>
                <td className="px-3 py-3 text-muted">{formatDate(s.createdAt)}</td>
                <td className="px-5 py-3"><AdminStoreControls id={s.id} plan={s.plan} status={s.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

async function Tickets() {
  const tickets = await db.supportTicket.findMany({
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    take: 100,
    include: { messages: { orderBy: { createdAt: "asc" } }, user: { select: { email: true } }, store: { select: { name: true } } },
  });
  return (
    <SupportCenter
      staff
      tickets={tickets.map((t) => ({
        id: t.id,
        subject: `${t.subject} — ${t.store?.name ?? t.user.email}`,
        status: t.status,
        updatedAt: formatDate(t.updatedAt, true),
        messages: t.messages.map((m) => ({ id: m.id, body: m.body, fromStaff: m.fromStaff, at: formatDate(m.createdAt, true) })),
      }))}
    />
  );
}
