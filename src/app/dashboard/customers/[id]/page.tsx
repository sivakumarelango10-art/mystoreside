import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Badge, Card, CardHeader, Stat, statusTone } from "@/components/ui";
import { ORDER_STATUS_LABEL, formatDate, whatsappLink } from "@/lib/utils";

export const metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { store } = await requireStore();
  const { id } = await params;
  const c = await db.customer.findFirst({
    where: { id, storeId: store.id },
    include: { orders: { orderBy: { createdAt: "desc" }, include: { items: { select: { name: true, quantity: true } } } } },
  });
  if (!c) notFound();
  const last = c.orders[0];
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/dashboard/customers" className="rounded-full p-2 hover:bg-sand" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <div>
          <h1 className="h-display text-3xl">{c.name}</h1>
          <p className="text-sm text-muted">+91 {c.phone}{c.email && ` · ${c.email}`}{c.city && ` · ${c.city}`} · since {formatDate(c.createdAt)}</p>
        </div>
        <a href={whatsappLink(c.phone, `Hi ${c.name.split(" ")[0]}! `)} target="_blank" rel="noreferrer" className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white">
          <MessageCircle className="size-4" /> WhatsApp
        </a>
      </div>
      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Orders" value={c.orderCount} />
        <Stat label="Total spent" value={formatINR(c.totalSpent)} />
        <Stat label="Average order" value={formatINR(c.orderCount ? Math.round(c.totalSpent / c.orderCount) : 0)} />
      </div>
      <Card>
        <CardHeader title="Order history" description={last ? `Last delivered to ${last.addressLine1}, ${last.city} ${last.pincode}` : undefined} />
        <ul className="divide-y divide-line">
          {c.orders.map((o) => (
            <li key={o.id}>
              <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper">
                <span className="w-14 font-mono text-sm text-muted">#{o.number}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</div>
                  <div className="text-xs text-muted">{formatDate(o.createdAt, true)}</div>
                </div>
                <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatINR(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
