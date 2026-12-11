import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, Circle, MessageCircle, Package, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, cn, formatDate, whatsappLink } from "@/lib/utils";
import { OrderPayment } from "@/components/store/order-payment";
import { ReviewForm } from "@/components/store/review-form";
import { RewardsCard } from "@/components/store/rewards-card";
import { pointsFor } from "@/lib/loyalty-rules";
import { storeUrl } from "@/lib/storefront";
import { Img } from "@/components/img";

export const metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export default async function OrderStatusPage({ params, searchParams }: { params: Promise<{ slug: string; token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { slug, token } = await params;
  const isNew = (await searchParams).new === "1";
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { items: true, store: true, customer: { select: { id: true, points: true } } } });
  if (!order || order.store.slug !== slug) notFound();
  const store = order.store;
  const base = `/s/${store.slug}`;

  let upi: { link: string; qr: string } | null = null;
  if (order.paymentMethod === "UPI" && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" && store.upiId) {
    const link = `upi://pay?${new URLSearchParams({ pa: store.upiId, pn: store.upiName ?? store.name, am: (order.total / 100).toFixed(2), cu: "INR", tn: `${store.name} order ${order.number}`.slice(0, 50) })}`;
    upi = { link, qr: await QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#111111", light: "#ffffff" } }) };
  }
  const myCoupons = order.customer ? (await db.coupon.findMany({ where: { storeId: store.id, customerId: order.customer.id, active: true, expiresAt: { gt: new Date() } }, select: { code: true, value: true, usedCount: true, usageLimit: true }, orderBy: { createdAt: "desc" } })).filter((c) => c.usedCount < (c.usageLimit ?? 1)) : [];
  const refCode = store.referralEnabled && order.customer ? await db.coupon.findFirst({ where: { storeId: store.id, referrerId: order.customer.id }, select: { code: true } }) : null;
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  // Delivered orders can review each product once.
  const reviewed = order.status === "DELIVERED" ? await db.review.findMany({ where: { orderId: order.id }, select: { productId: true } }) : [];
  const reviewable = order.status === "DELIVERED"
    ? [...new Map(order.items.filter((i) => i.productId).map((i) => [i.productId!, { productId: i.productId!, name: i.name, imageUrl: i.imageUrl, reviewed: reviewed.some((r) => r.productId === i.productId) }])).values()]
    : [];
  const needsPayment = order.paymentStatus !== "PAID" && order.paymentMethod !== "COD" && order.status !== "CANCELLED";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-5">
      <div className="text-center">
        {order.status === "CANCELLED" ? (
          <h1 className="font-store text-3xl font-bold">Order #{order.number} was cancelled</h1>
        ) : (
          <>
            <CheckCircle2 className="text-sp mx-auto size-12" />
            <h1 className="mt-3 font-store text-3xl font-bold">{isNew ? (needsPayment ? "Order placed — one step left" : "Thank you! Order placed") : `Order #${order.number}`}</h1>
            <p className="mt-1 text-muted">
              {isNew && <>Order <b>#{order.number}</b> · </>}
              {needsPayment ? (order.paymentStatus === "AWAITING_CONFIRMATION" ? "We've sent your payment reference to the seller." : "Complete your payment below so the seller can ship it.") : `${store.name} will keep you posted on +91 ${order.phone}.`}
            </p>
          </>
        )}
      </div>

      {needsPayment && (
        <OrderPayment
          token={order.publicToken}
          method={order.paymentMethod}
          status={order.paymentStatus}
          total={order.total}
          upi={upi}
          upiId={store.upiId}
          paymentRef={order.paymentRef}
        />
      )}

      {order.status !== "CANCELLED" && (
        <ol className="mt-10 grid grid-cols-5 gap-1">
          {STEPS.map((s, i) => {
            const done = i <= stepIndex;
            return (
              <li key={s} className="text-center">
                <div className={cn("mx-auto h-1.5 rounded-full", done ? "sf-primary" : "bg-black/10")} />
                <div className={cn("mt-2 text-[11px] sm:text-xs", done ? "font-semibold" : "text-muted")}>{ORDER_STATUS_LABEL[s] === "New" ? "Placed" : ORDER_STATUS_LABEL[s]}</div>
              </li>
            );
          })}
        </ol>
      )}

      {order.trackingNumber && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-black/10 p-4">
          <Truck className="size-5" />
          <div className="flex-1 text-sm">
            <div className="font-semibold">{order.trackingCarrier ?? "Courier"}</div>
            <div className="font-mono text-muted">{order.trackingNumber}</div>
          </div>
          {order.trackingUrl && /^https?:\/\//.test(order.trackingUrl) && (
            <a href={order.trackingUrl} target="_blank" rel="noreferrer noopener" className="rounded-full bg-black px-4 py-2 text-sm font-semibold text-white">Track</a>
          )}
        </div>
      )}

      <div className="sf-surface sf-r mt-8 p-6">
        <ul className="space-y-3">
          {order.items.map((it) => (
            <li key={it.id} className="flex gap-3 text-sm">
              <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-white">{it.imageUrl ? <Img src={it.imageUrl} alt="" className="size-full object-cover" /> : <Package className="m-4 size-6 text-black/20" />}</div>
              <div className="flex-1">
                <div>{it.name}</div>
                <div className="text-xs text-muted">{it.variantName && `${it.variantName} · `}Qty {it.quantity}</div>
              </div>
              <div className="tabular-nums">{formatINR(it.price * it.quantity)}</div>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-black/10 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>−{formatINR(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.shipping ? formatINR(order.shipping) : "Free"}</dd></div>
          <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
          <div className="flex justify-between text-xs text-muted"><dt>Payment</dt><dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]} · {order.paymentStatus === "PAID" ? "Paid" : order.paymentMethod === "COD" ? "Pay on delivery" : order.paymentStatus === "AWAITING_CONFIRMATION" ? "Being verified" : "Pending"}</dd></div>
        </dl>
        <div className="mt-4 border-t border-black/10 pt-4 text-sm">
          <div className="text-sm font-medium text-muted">Delivering to</div>
          <p className="mt-1">{order.customerName}, {order.addressLine1}{order.addressLine2 && `, ${order.addressLine2}`}, {order.city}, {order.state} {order.pincode}</p>
          <p className="mt-2 text-xs text-muted">Placed {formatDate(order.createdAt, true)}</p>
        </div>
      </div>

      <ReviewForm token={order.publicToken} items={reviewable} defaultName={order.customerName} />

      {order.customer && (store.loyaltyEnabled || store.referralEnabled) && (
        <RewardsCard
          token={order.publicToken}
          coupons={myCoupons.map((c) => ({ code: c.code, value: c.value }))}
          storeName={store.name}
          shopUrl={storeUrl(store.slug)}
          loyalty={store.loyaltyEnabled ? {
            points: order.customer.points,
            pointValue: store.loyaltyPointValue,
            minRedeem: store.loyaltyMinRedeem,
            earnPer100: store.loyaltyEarnPer100,
            pending: order.status === "DELIVERED" || order.status === "CANCELLED" ? 0 : pointsFor(order.subtotal - order.discount, store.loyaltyEarnPer100),
          } : null}
          referral={store.referralEnabled ? { percent: store.referralPercent, reward: store.referralReward, code: refCode?.code ?? null } : null}
        />
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {store.whatsapp && (
          <a href={whatsappLink(store.whatsapp, `Hi ${store.name}! About my order #${order.number}.`)} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] sm:flex-1 font-semibold text-white">
            <MessageCircle className="size-4" /> Message the seller
          </a>
        )}
        <Link href={base} className="flex h-12 items-center sm:flex-1 justify-center rounded-full border border-black/15 font-semibold">Continue shopping</Link>
      </div>
      <p className="mt-4 text-center text-xs text-muted"><Circle className="mr-1 inline size-2 fill-current" />Bookmark this page to check your order status any time.</p>
    </div>
  );
}
