import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { allocateDiscount, formatRate } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { PrintButton } from "@/components/print-button";
import { Img } from "@/components/img";

export const metadata = { title: "Invoice" };

/**
 * A printable invoice built from what was recorded when the order was placed, so later price or tax
 * changes never alter it. Taxable value = what the line cost after its share of the coupon, minus any
 * GST that was already inside the price.
 */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { store } = await requireStore();
  const { id } = await params;
  const order = await db.order.findFirst({ where: { id, storeId: store.id }, include: { items: true } });
  if (!order) notFound();

  const cuts = allocateDiscount(order.items.map((i) => i.price * i.quantity), order.discount);
  const rows = order.items.map((it, i) => {
    const net = it.price * it.quantity - cuts[i];
    const taxable = order.taxInclusive ? net - it.taxAmount : net;
    return { ...it, net, taxable, lineTotal: taxable + it.taxAmount };
  });
  const showTax = order.taxTotal > 0 || rows.some((r) => r.taxRate > 0);
  const seller = [store.shipFromName ?? store.name, store.shipFromLine1, store.shipFromLine2, [store.shipFromCity, store.shipFromState, store.shipFromPincode].filter(Boolean).join(", ")].filter(Boolean);
  const intra = order.cgst + order.sgst > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-6 flex items-center justify-between gap-3">
        <Link href={`/dashboard/orders/${order.id}`} className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="size-4" /> Order #{order.number}</Link>
        <PrintButton label="Print or save as PDF" />
      </div>
      <article className="rounded-3xl border border-line bg-white p-8 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-6 border-b border-line pb-6">
          <div>
            {store.logoUrl && <Img src={store.logoUrl} alt="" className="mb-3 h-10 w-auto" />}
            <div className="text-lg font-semibold">{store.name}</div>
            <div className="mt-1 text-sm leading-relaxed text-muted">{seller.map((l, i) => <div key={i}>{l}</div>)}</div>
            {store.gstin && <div className="mt-1 text-sm">GSTIN <span className="font-mono">{store.gstin}</span></div>}
          </div>
          <div className="text-right">
            <h1 className="h-display text-3xl">Invoice</h1>
            <dl className="mt-2 text-sm">
              <div>Invoice no. <span className="font-semibold">{store.slug.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6)}-{order.number}</span></div>
              <div>Date {formatDate(order.createdAt)}</div>
              <div>Payment {order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod === "UPI" ? "UPI" : "Online"} ({order.paymentStatus.toLowerCase()})</div>
            </dl>
          </div>
        </header>
        <section className="grid gap-6 border-b border-line py-6 text-sm sm:grid-cols-2">
          <div>
            <div className="font-semibold">Bill and ship to</div>
            <div className="mt-1 leading-relaxed text-muted">
              <div className="text-ink">{order.customerName}</div>
              <div>{order.addressLine1}</div>
              {order.addressLine2 && <div>{order.addressLine2}</div>}
              <div>{order.city}, {order.state} {order.pincode}</div>
              <div>{order.phone}</div>
            </div>
          </div>
          {showTax && <div className="sm:text-right"><div className="font-semibold">Place of supply</div><div className="mt-1 text-muted">{order.state}</div></div>}
        </section>
        {/* scrolls sideways on a phone screen; prints at full width */}
        <div className="mt-6 overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[30rem] text-sm print:min-w-0">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="pb-2 font-medium">Item</th>
              {showTax && <th className="pb-2 font-medium">HSN</th>}
              <th className="pb-2 text-right font-medium">Qty</th>
              <th className="pb-2 text-right font-medium">Rate</th>
              {showTax && <th className="pb-2 text-right font-medium">Taxable</th>}
              {showTax && <th className="pb-2 text-right font-medium">GST</th>}
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-3">{r.name}{r.variantName ? <span className="text-muted"> ({r.variantName})</span> : null}{r.listPrice ? <div className="text-xs text-muted">Sale price, was {formatINR(r.listPrice)}</div> : null}</td>
                {showTax && <td className="py-2.5 font-mono text-xs">{r.hsnCode ?? ""}</td>}
                <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">{r.quantity}</td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">{formatINR(r.price, { decimals: true })}</td>
                {showTax && <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">{formatINR(r.taxable, { decimals: true })}</td>}
                {showTax && <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">{formatINR(r.taxAmount, { decimals: true })}<div className="text-xs text-muted">{formatRate(r.taxRate)}</div></td>}
                <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">{formatINR(r.lineTotal, { decimals: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <dl className="ml-auto mt-6 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Items</dt><dd className="tabular-nums">{formatINR(order.subtotal, { decimals: true })}</dd></div>
          {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd className="tabular-nums">−{formatINR(order.discount, { decimals: true })}</dd></div>}
          {showTax && (intra ? (
            <>
              <div className="flex justify-between"><dt className="text-muted">CGST</dt><dd className="tabular-nums">{formatINR(order.cgst, { decimals: true })}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">SGST</dt><dd className="tabular-nums">{formatINR(order.sgst, { decimals: true })}</dd></div>
            </>
          ) : (
            <div className="flex justify-between"><dt className="text-muted">IGST</dt><dd className="tabular-nums">{formatINR(order.igst, { decimals: true })}</dd></div>
          ))}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{order.shipping ? formatINR(order.shipping, { decimals: true }) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(order.total, { decimals: true })}</dd></div>
          {showTax && order.taxInclusive && <p className="text-right text-xs text-muted">Prices include GST.</p>}
        </dl>
        <footer className="mt-10 border-t border-line pt-4 text-xs text-muted">This is a computer-generated invoice.</footer>
      </article>
    </div>
  );
}
