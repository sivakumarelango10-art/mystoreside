import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, MapPin, MessageCircle, Phone, Printer } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Badge, Card, CardHeader, LinkButton, statusTone } from "@/components/ui";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, formatDate, whatsappLink } from "@/lib/utils";
import { OrderActions } from "@/components/dashboard/order-actions";
import { env } from "@/lib/env";
import { Img } from "@/components/img";

export const metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { store } = await requireStore();
  const { id } = await params;
  const order = await db.order.findFirst({
    where: { id, storeId: store.id },
    include: { items: true, events: { orderBy: { createdAt: "desc" } }, customer: { select: { id: true, orderCount: true } } },
  });
  if (!order) notFound();

  const trackLink = `${env.appUrl}/s/${store.slug}/order/${order.publicToken}`;
  const waText =
    order.status === "SHIPPED" && order.trackingNumber
      ? `Hi ${order.customerName}, your ${store.name} order #${order.number} has shipped! ${order.trackingCarrier ?? "Tracking"}: ${order.trackingNumber}${order.trackingUrl ? ` (${order.trackingUrl})` : ""}. Track here: ${trackLink}`
      : `Hi ${order.customerName}, thank you for ordering from ${store.name}! Your order #${order.number} (${formatINR(order.total)}) is ${ORDER_STATUS_LABEL[order.status].toLowerCase()}. Track it here: ${trackLink}`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/dashboard/orders" className="rounded-full p-2 hover:bg-sand" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <div>
          <h1 className="h-display text-3xl">Order #{order.number}</h1>
          <p className="text-sm text-muted">{formatDate(order.createdAt, true)} · via {order.source ?? "direct"}</p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Badge tone={statusTone(order.status)} className="h-7 px-3 text-sm">{ORDER_STATUS_LABEL[order.status]}</Badge>
          <Badge tone={statusTone(order.paymentStatus)} className="h-7 px-3 text-sm">{PAYMENT_STATUS_LABEL[order.paymentStatus]}</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={(() => { const n = order.items.reduce((s, i) => s + i.quantity, 0); return `${n} ${n === 1 ? "item" : "items"}`; })()} />
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-sand">{it.imageUrl && <Img src={it.imageUrl} alt="" className="size-full object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{it.name}</div>
                    {it.variantName && <div className="text-xs text-muted">{it.variantName}</div>}
                    <div className="text-xs text-muted">{formatINR(it.price)} × {it.quantity}</div>
                  </div>
                  <div className="font-semibold tabular-nums">{formatINR(it.price * it.quantity)}</div>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatINR(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount {order.couponCode && <code className="rounded bg-sand px-1">{order.couponCode}</code>}</dt><dd className="tabular-nums text-ok">−{formatINR(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="tabular-nums">{order.shipping ? formatINR(order.shipping) : "Free"}</dd></div>
              <div className="flex justify-between pt-1.5 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(order.total)}</dd></div>
              <div className="flex justify-between text-xs text-muted"><dt>Paid with</dt><dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]}{order.paymentRef && ` · UTR ${order.paymentRef}`}{order.razorpayPaymentId && ` · ${order.razorpayPaymentId}`}</dd></div>
            </dl>
          </Card>

          <OrderActions
            id={order.id}
            status={order.status}
            paymentStatus={order.paymentStatus}
            paymentMethod={order.paymentMethod}
            paymentRef={order.paymentRef}
            total={order.total}
            tracking={{ carrier: order.trackingCarrier, number: order.trackingNumber, url: order.trackingUrl }}
          />

          <Card>
            <CardHeader title="Timeline" />
            <ol className="space-y-3 px-5 py-4">
              {order.events.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                  <div>
                    <div>{e.message}</div>
                    <div className="text-xs text-muted">{formatDate(e.createdAt, true)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Customer" />
            <div className="space-y-3 p-5 text-sm">
              <div>
                <div className="font-semibold">{order.customerName}</div>
                {order.customer && (
                  <Link href={`/dashboard/customers/${order.customer.id}`} className="text-xs text-brand">
                    {order.customer.orderCount} order{order.customer.orderCount === 1 ? "" : "s"} with you
                  </Link>
                )}
              </div>
              <div className="flex items-center gap-2"><Phone className="size-4 text-muted" /> <a href={`tel:+91${order.phone}`}>+91 {order.phone}</a></div>
              {order.email && <div className="truncate text-muted">{order.email}</div>}
              <div className="flex gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
                <address className="not-italic leading-relaxed">
                  {order.addressLine1}<br />
                  {order.addressLine2 && <>{order.addressLine2}<br /></>}
                  {order.city}, {order.state} {order.pincode}
                </address>
              </div>
              {order.note && <div className="rounded-xl bg-sand p-3 text-ink-2"><b>Note:</b> {order.note}</div>}
              <a href={whatsappLink(order.phone, waText)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 font-semibold text-white">
                <MessageCircle className="size-4" /> Message on WhatsApp
              </a>
              <LinkButton href={`/dashboard/orders/labels?ids=${order.id}&per=1`} variant="secondary" className="w-full"><Printer className="size-4" /> Print shipping label</LinkButton>
              <LinkButton href={`/dashboard/orders/${order.id}/invoice`} variant="secondary" className="w-full"><FileText className="size-4" /> Invoice</LinkButton>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
