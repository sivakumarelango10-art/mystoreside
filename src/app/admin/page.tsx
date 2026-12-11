import { formatUsd } from "@/lib/ai/pricing";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { Badge, Card, CardHeader, Logo, Stat } from "@/components/ui";
import { SincCredit } from "@/components/brand";
import { CountUp } from "@/components/motion";
import { Rise } from "@/components/rise";
import { AdminStoreControls } from "@/components/admin-store-controls";
import { SupportCenter } from "@/components/support-center";
import { formatDate, cn } from "@/lib/utils";
import { currentLegal } from "@/lib/legal";
import { queueStats } from "@/lib/queue";
import { redisEnabled } from "@/lib/redis";
import { LegalEditor } from "@/components/admin/legal-editor";
import { JobRetry } from "@/components/admin/job-retry";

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
      <header className="relative overflow-hidden bg-night text-mist">
        <div className="pointer-events-none absolute -top-24 right-10 size-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
          <Logo light />
          <span className="whitespace-nowrap rounded-full bg-haldi px-2.5 py-0.5 text-xs font-semibold text-ink"><span className="max-sm:hidden">Platform </span>admin</span>
          <Link href="/dashboard" className="ml-auto whitespace-nowrap text-sm font-semibold text-mist/80 hover:text-mist"><span className="max-sm:hidden">Back to </span>my store</Link>
        </div>
        <Rise className="relative mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
          <h1 className="h-display text-4xl">Platform overview</h1>
          <p className="mt-2 text-mist/65">Every store, plan and order on Storehub.</p>
          <SincCredit tone="dark" className="mt-3" />
        </Rise>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Stat label="Merchants" value={<CountUp value={users} />} />
          <Stat label="Stores" value={<CountUp value={stores} />} sub={`${paid} paying`} />
          <Stat label="Monthly recurring revenue" value={<CountUp value={mrr} kind="inr" />} />
          <Stat label="Sales, last 30 days" value={<CountUp value={gmv._sum.total ?? 0} kind="inr" />} sub={`${gmv._count} orders`} />
          <Stat label="Open tickets" value={<CountUp value={openTickets} />} />
        </div>
        <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-sand p-1 text-sm [scrollbar-width:none]">
          {[["stores", "Stores"], ["tickets", "Support tickets"], ["legal", "Legal"], ["system", "System"]].map(([k, l]) => (
            <Link key={k} href={`/admin?tab=${k}`} className={cn("shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 font-medium", tab === k ? "bg-white shadow-sm" : "text-ink-2")}>{l}</Link>
          ))}
        </div>
        {tab === "tickets" ? <Tickets /> : tab === "legal" ? <Legal /> : tab === "system" ? <System /> : <Stores q={q} />}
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
      <CardHeader title="Stores" action={<form><input name="q" defaultValue={q} placeholder="Search" className="input h-9 w-40 sm:w-56" /><input type="hidden" name="tab" value="stores" /></form>} />
      {/* internal tool: on phones the table scrolls sideways rather than squeezing every column */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="border-b border-line bg-paper/70 text-left text-[13px] font-medium text-muted">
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

async function Legal() {
  const docs = await Promise.all((["PRIVACY", "TERMS"] as const).map(async (k) => {
    const d = await currentLegal(k);
    return { kind: k, version: d.version, body: d.body };
  }));
  return <LegalEditor docs={docs} />;
}

async function System() {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [stats, dead, recent, aiByModel, aiTop] = await Promise.all([
    queueStats(),
    db.backgroundJob.findMany({ where: { status: "dead" }, orderBy: { updatedAt: "desc" }, take: 20 }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    db.aiUsage.groupBy({ by: ["model", "ok"], where: { createdAt: { gte: since } }, _count: { _all: true }, _sum: { costMicroUsd: true, inputTokens: true, outputTokens: true } }),
    db.aiUsage.groupBy({ by: ["storeId"], where: { createdAt: { gte: since }, ok: true }, _count: { _all: true }, _sum: { costMicroUsd: true }, orderBy: { _sum: { costMicroUsd: "desc" } }, take: 5 }),
  ]);
  const topStores = aiTop.length ? await db.store.findMany({ where: { id: { in: aiTop.map((t) => t.storeId) } }, select: { id: true, name: true } }) : [];
  const aiTotal = aiByModel.reduce((n, r) => n + (r._sum.costMicroUsd ?? 0), 0);
  const aiCalls = aiByModel.filter((r) => r.ok).reduce((n, r) => n + r._count._all, 0);
  const aiFails = aiByModel.filter((r) => !r.ok).reduce((n, r) => n + r._count._all, 0);
  const cron = Boolean(process.env.CRON_SECRET);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <h2 className="font-semibold">Infrastructure</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Shared rate limits (Redis)</dt><dd>{redisEnabled() ? <Badge tone="ok">Connected</Badge> : <Badge tone="warn">Not configured, per-instance only</Badge>}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Queue sweeper (cron secret)</dt><dd>{cron ? <Badge tone="ok">Set</Badge> : <Badge tone="warn">Not set</Badge>}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Health checks</dt><dd><a className="text-brand hover:underline" href="/api/health/ready" target="_blank">/api/health/ready</a></dd></div>
        </dl>
        <h3 className="mt-6 font-semibold">Background jobs</h3>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
          {["queued", "running", "done", "dead", "canceled"].map((k) => (
            <div key={k} className="rounded-2xl bg-sand px-3 py-3"><div className="text-xl font-semibold tabular-nums">{stats[k] ?? 0}</div><div className="text-muted">{k}</div></div>
          ))}
        </div>
        {dead.length > 0 && (
          <ul className="mt-4 divide-y divide-line text-sm">
            {dead.map((j) => (
              <li key={j.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1"><div className="font-medium">{j.type}</div><div className="truncate text-xs text-bad">{j.lastError}</div></div>
                <JobRetry id={j.id} />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="p-6">
        <h2 className="font-semibold">AI writing, last 30 days</h2>
        <p className="mt-1 text-xs text-muted">Costs are estimates from list prices; the provider&apos;s invoice is the real number.</p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-2xl bg-sand px-3 py-3"><div className="text-xl font-semibold tabular-nums">{aiCalls}</div><div className="text-muted">answers</div></div>
          <div className="rounded-2xl bg-sand px-3 py-3"><div className="text-xl font-semibold tabular-nums">{aiFails}</div><div className="text-muted">failed attempts</div></div>
          <div className="rounded-2xl bg-sand px-3 py-3"><div className="text-xl font-semibold tabular-nums">{formatUsd(aiTotal)}</div><div className="text-muted">est. cost</div></div>
        </div>
        {aiByModel.length > 0 && (
          <ul className="mt-4 divide-y divide-line text-sm">
            {aiByModel.map((r) => (
              <li key={`${r.model}-${r.ok}`} className="flex justify-between gap-3 py-2"><span className="truncate">{r.model} {!r.ok && <Badge tone="warn">failed</Badge>}</span><span className="tabular-nums text-muted">{r._count._all} · {(r._sum.inputTokens ?? 0).toLocaleString()} in / {(r._sum.outputTokens ?? 0).toLocaleString()} out · {formatUsd(r._sum.costMicroUsd ?? 0)}</span></li>
            ))}
          </ul>
        )}
        {aiTop.length > 0 && (
          <div className="mt-4 text-sm">
            <div className="font-medium">Top stores by cost</div>
            <ul className="mt-1 space-y-1 text-muted">
              {aiTop.map((t) => <li key={t.storeId} className="flex justify-between"><span className="truncate">{topStores.find((x) => x.id === t.storeId)?.name ?? t.storeId}</span><span className="tabular-nums">{t._count._all} · {formatUsd(t._sum.costMicroUsd ?? 0)}</span></li>)}
            </ul>
          </div>
        )}
      </Card>
      <Card className="p-6">
        <h2 className="font-semibold">Audit log</h2>
        <ol className="mt-4 space-y-2.5 text-sm">
          {recent.length === 0 && <li className="text-muted">Nothing recorded yet.</li>}
          {recent.map((a) => (
            <li key={a.id} className="flex justify-between gap-3 border-b border-line pb-2">
              <span className="min-w-0"><span className="font-medium">{a.actorEmail ?? "system"}</span> <span className="text-muted">{a.action}</span> {a.target}</span>
              <span className="shrink-0 text-xs text-muted">{formatDate(a.createdAt, true)}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
