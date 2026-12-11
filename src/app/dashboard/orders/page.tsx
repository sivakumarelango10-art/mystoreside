import Link from "next/link";
import { Printer, ShoppingBag } from "lucide-react";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Badge, Card, EmptyState, LinkButton, PageHeader, statusTone } from "@/components/ui";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Orders" };

const TABS: { key: string; label: string }[] = [
  { key: "", label: "All" },
  { key: "PENDING", label: "New" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Packing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; payment?: string; page?: string }> }) {
  const { store } = await requireStore();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const status = TABS.some((t) => t.key === sp.status && t.key) ? (sp.status as OrderStatus) : undefined;
  const payment = sp.payment === "AWAITING_CONFIRMATION" ? ("AWAITING_CONFIRMATION" as PaymentStatus) : undefined;
  const q = sp.q?.trim();
  const where: Prisma.OrderWhereInput = {
    storeId: store.id,
    ...(status ? { status } : {}),
    ...(payment ? { paymentStatus: payment } : {}),
    ...(q
      ? {
          OR: [
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\D/g, "") || q } },
            ...(/^#?\d+$/.test(q) ? [{ number: Number(q.replace("#", "")) }] : []),
          ],
        }
      : {}),
  };
  const PER = 25;
  const [orders, total, counts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { items: { select: { quantity: true, name: true } } } }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], where: { storeId: store.id }, _count: { _all: true } }),
  ]);
  const countFor = (k: string) => (k ? counts.find((c) => c.status === k)?._count._all ?? 0 : counts.reduce((s, c) => s + c._count._all, 0));
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: sp.status, q: sp.q, ...o })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Confirm, pack and ship. Buyers see every status change on their order page."
        actions={<LinkButton href={`/dashboard/orders/labels${status ? `?status=${status}` : "?status=CONFIRMED"}`} variant="secondary"><Printer className="size-4" /> Print labels</LinkButton>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-sand p-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/dashboard/orders${t.key ? `?status=${t.key}` : ""}`}
              className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium", (sp.status ?? "") === t.key && !payment ? "bg-white shadow-sm" : "text-ink-2")}
            >
              {t.label}
              <span className="text-xs text-muted">{countFor(t.key)}</span>
            </Link>
          ))}
        </div>
        <form className="ml-auto w-full sm:w-64">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <input name="q" defaultValue={q} placeholder="Name, phone or #order" className="input h-10" />
        </form>
      </div>
      {payment && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-warn">
          Showing orders with UPI payments to verify. <Link href="/dashboard/orders" className="font-semibold underline">Show all</Link>
        </div>
      )}
      <Card className="overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState icon={<ShoppingBag className="size-6" />} title="No orders here" description="New orders show up instantly, and you'll get a notification too." />
        ) : (
          <>
          {/* phones: one tappable card per order */}
          <ul className="divide-y divide-line md:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="flex gap-3 px-4 py-3.5 active:bg-paper">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold">#{o.number}</span>
                      <span className="truncate text-sm font-medium">{o.customerName}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-ink-2">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                      <Badge tone={statusTone(o.paymentStatus)}>{PAYMENT_METHOD_LABEL[o.paymentMethod]}: {PAYMENT_STATUS_LABEL[o.paymentStatus]}</Badge>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums">{formatINR(o.total)}</div>
                    <div className="mt-0.5 text-xs text-muted">{formatDate(o.createdAt)}</div>
                    {o.city && <div className="text-xs text-muted">{o.city}</div>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-paper/70 text-left text-[13px] font-medium text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Items</th>
                  <th className="px-3 py-3 font-semibold">Payment</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => (
                  <tr key={o.id} className="relative hover:bg-paper">
                    <td className="px-5 py-3">
                      <Link href={`/dashboard/orders/${o.id}`} className="font-mono font-semibold after:absolute after:inset-0">#{o.number}</Link>
                      <div className="whitespace-nowrap text-xs text-muted">{formatDate(o.createdAt, true)}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{o.customerName}</div>
                      <div className="text-xs text-muted">{o.city}</div>
                    </td>
                    <td className="max-w-56 px-3 py-3">
                      <div className="truncate text-ink-2">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-xs text-muted">{PAYMENT_METHOD_LABEL[o.paymentMethod]}</div>
                      <Badge tone={statusTone(o.paymentStatus)}>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</Badge>
                    </td>
                    <td className="px-3 py-3"><Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatINR(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
      {total > PER && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">Page {page} of {Math.ceil(total / PER)}</span>
          <div className="flex gap-2">
            {page > 1 && <LinkButton variant="secondary" size="sm" href={`/dashboard/orders${qs({ page: String(page - 1) })}`}>Previous</LinkButton>}
            {page * PER < total && <LinkButton variant="secondary" size="sm" href={`/dashboard/orders${qs({ page: String(page + 1) })}`}>Next</LinkButton>}
          </div>
        </div>
      )}
    </div>
  );
}
