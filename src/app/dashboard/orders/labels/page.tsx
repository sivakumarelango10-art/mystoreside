import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { PrintButton } from "@/components/print-button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Shipping labels" };

export default async function LabelsPage({ searchParams }: { searchParams: Promise<{ ids?: string; status?: string; per?: string }> }) {
  const { store } = await requireStore();
  const sp = await searchParams;
  const per = sp.per === "1" ? 1 : sp.per === "4" ? 4 : 2;
  const ids = sp.ids?.split(",").filter(Boolean).slice(0, 100);
  const status = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(sp.status ?? "") ? (sp.status as OrderStatus) : "CONFIRMED";
  const orders = await db.order.findMany({
    where: { storeId: store.id, ...(ids ? { id: { in: ids } } : { status }) },
    orderBy: { number: "asc" },
    include: { items: true },
    take: 100,
  });
  const from = [store.shipFromName ?? store.name, store.shipFromLine1, store.shipFromLine2, [store.shipFromCity, store.shipFromState, store.shipFromPincode].filter(Boolean).join(", "), store.shipFromPhone && `Ph: ${store.shipFromPhone}`].filter(Boolean);
  const qs = (n: number) => `?${new URLSearchParams({ ...(sp.ids ? { ids: sp.ids } : { status }), per: String(n) })}`;

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <h1 className="h-display text-3xl">Shipping labels</h1>
        <span className="text-sm text-muted">{orders.length} order{orders.length === 1 ? "" : "s"}{!ids && ` · ${status.toLowerCase()}`}</span>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex gap-1 rounded-full bg-sand p-1 text-sm">
            {[1, 2, 4].map((n) => (
              <Link key={n} href={`/dashboard/orders/labels${qs(n)}`} className={cn("rounded-full px-3 py-1", per === n ? "bg-white font-semibold shadow-sm" : "text-ink-2")}>
                {n} per page
              </Link>
            ))}
          </div>
          <PrintButton />
        </div>
      </div>
      {!store.shipFromLine1 && (
        <div className="no-print mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-warn">
          Add your pickup address in <Link href="/dashboard/shipping" className="font-semibold underline">Shipping</Link> so it prints as the sender.
        </div>
      )}
      {orders.length === 0 ? (
        <p className="no-print text-muted">No orders to print. Confirm some orders first.</p>
      ) : (
        <div className={cn("grid gap-4 print:gap-0", per === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 print:grid-cols-2")}>
          {orders.map((o, i) => (
            <section
              key={o.id}
              className={cn(
                "break-inside-avoid border-2 border-dashed border-ink/40 bg-white p-5 text-[13px] leading-snug text-black",
                per === 1 && "mx-auto w-full max-w-xl print:h-[270mm]",
                per === 2 && "sm:col-span-2 print:col-span-2 print:h-[135mm]",
                per === 4 && "print:h-[135mm]",
                (i + 1) % per === 0 && "print:break-after-page",
              )}
            >
              <div className="flex items-start justify-between border-b border-black/20 pb-2">
                <div className="font-display text-lg font-bold">{store.name}</div>
                <div className="text-right">
                  <div className="font-mono text-base font-bold">#{o.number}</div>
                  <div className="text-[11px]">{o.paymentMethod === "COD" && o.paymentStatus !== "PAID" ? <b className="text-[13px]">COD · COLLECT {formatINR(o.total)}</b> : "PREPAID"}</div>
                </div>
              </div>
              <div className="mt-3">
                <div className="text-[10px] font-bold uppercase tracking-wider">Deliver to</div>
                <div className="mt-0.5 text-base font-bold">{o.customerName}</div>
                <div>{o.addressLine1}</div>
                {o.addressLine2 && <div>{o.addressLine2}</div>}
                <div>{o.city}, {o.state}</div>
                <div className="text-lg font-bold tracking-wider">PIN {o.pincode}</div>
                <div>Ph: +91 {o.phone}</div>
              </div>
              <div className="mt-3 border-t border-black/20 pt-2">
                <div className="text-[10px] font-bold uppercase tracking-wider">From</div>
                {from.map((l, j) => <div key={j}>{l}</div>)}
              </div>
              <div className="mt-2 border-t border-black/20 pt-2 text-[11px]">
                {o.items.map((it) => `${it.quantity}× ${it.name}${it.variantName ? ` (${it.variantName})` : ""}`).join(" · ")}
                {o.trackingNumber && <div className="mt-1 font-mono">{o.trackingCarrier} {o.trackingNumber}</div>}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
