import Link from "next/link";
import { Download, Users } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { store } = await requireStore();
  const { q, sort } = await searchParams;
  const where: Prisma.CustomerWhereInput = {
    storeId: store.id,
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\D/g, "") || q } }, { city: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const orderBy: Prisma.CustomerOrderByWithRelationInput =
    sort === "spent" ? { totalSpent: "desc" } : sort === "orders" ? { orderCount: "desc" } : { lastOrderAt: "desc" };
  const [customers, total, repeat] = await Promise.all([
    db.customer.findMany({ where, orderBy, take: 200 }),
    db.customer.count({ where: { storeId: store.id } }),
    db.customer.count({ where: { storeId: store.id, orderCount: { gte: 2 } } }),
  ]);
  return (
    <div>
      <PageHeader
        title="Customers"
        description={`${total} buyers · ${total ? Math.round((repeat / total) * 100) : 0}% came back for more`}
        actions={<a href="/api/customers/export" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold"><Download className="size-4" /> Export CSV</a>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-full bg-sand p-1 text-sm">
          {[["", "Recent"], ["spent", "Top spenders"], ["orders", "Most orders"]].map(([k, l]) => (
            <Link key={k} href={`/dashboard/customers${k ? `?sort=${k}` : ""}`} className={`rounded-full px-3.5 py-1.5 font-medium ${(sort ?? "") === k ? "bg-white shadow-sm" : "text-ink-2"}`}>{l}</Link>
          ))}
        </div>
        <form className="ml-auto w-full sm:w-64">
          <input name="q" defaultValue={q} placeholder="Name, phone or city" className="input h-10" />
        </form>
      </div>
      <Card className="overflow-hidden">
        {customers.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title="No customers yet" description="Everyone who orders is saved here automatically, with their order history." />
        ) : (
          <>
          <ul className="divide-y divide-line md:hidden">
            {customers.map((c) => (
              <li key={c.id}>
                <Link href={`/dashboard/customers/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-paper">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c.name}</div>
                    <div className="truncate text-xs text-muted">+91 {c.phone}{c.city ? `, ${c.city}` : ""}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums">{formatINR(c.totalSpent)}</div>
                    <div className="text-xs text-muted">{c.orderCount} {c.orderCount === 1 ? "order" : "orders"}{c.lastOrderAt ? `, ${timeAgo(c.lastOrderAt)}` : ""}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-paper/70 text-left text-[13px] font-medium text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Phone</th>
                  <th className="px-3 py-3 font-semibold">City</th>
                  <th className="px-3 py-3 font-semibold">Orders</th>
                  <th className="px-3 py-3 font-semibold">Last order</th>
                  <th className="px-5 py-3 text-right font-semibold">Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((c) => (
                  <tr key={c.id} className="relative hover:bg-paper">
                    <td className="px-5 py-3 font-medium"><Link href={`/dashboard/customers/${c.id}`} className="after:absolute after:inset-0">{c.name}</Link></td>
                    <td className="px-3 py-3 text-ink-2">+91 {c.phone}</td>
                    <td className="px-3 py-3 text-ink-2">{c.city ?? "—"}</td>
                    <td className="px-3 py-3 tabular-nums">{c.orderCount}</td>
                    <td className="px-3 py-3 text-muted">{c.lastOrderAt ? timeAgo(c.lastOrderAt) : "—"}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatINR(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
    </div>
  );
}
