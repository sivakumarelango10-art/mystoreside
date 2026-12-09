import { db } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { notifyMerchant } from "@/lib/notify";

type Ctx = { params: Promise<{ storeId: string }> };

type RazorpayEvent = {
  event: string;
  payload?: { payment?: { entity?: { id: string; order_id: string; amount: number; status: string } } };
};

/**
 * Configure in Razorpay Dashboard → Webhooks:
 *   URL: <APP_URL>/api/webhooks/razorpay/<storeId>
 *   Events: payment.captured, payment.failed
 * Backs up the browser-side verification when the buyer closes the tab early.
 */
export const POST = route<Ctx>(
  async (req, { params }) => {
    const { storeId } = await params;
    const store = await db.store.findUnique({ where: { id: storeId } });
    const raw = await req.text();
    const sig = req.headers.get("x-razorpay-signature") ?? "";
    if (!store || !verifyWebhookSignature(store, raw, sig)) return new Response("invalid signature", { status: 400 });

    const evt = JSON.parse(raw) as RazorpayEvent;
    const p = evt.payload?.payment?.entity;
    if (!p?.order_id) return ok({ ignored: true });
    const order = await db.order.findFirst({ where: { storeId, razorpayOrderId: p.order_id } });
    if (!order) return ok({ ignored: true });

    if (evt.event === "payment.captured" && p.amount === order.total) {
      const res = await db.order.updateMany({
        where: { id: order.id, paymentStatus: { not: "PAID" } },
        data: { paymentStatus: "PAID", razorpayPaymentId: p.id, status: order.status === "PENDING" ? "CONFIRMED" : order.status },
      });
      if (res.count) {
        await db.orderEvent.create({ data: { orderId: order.id, message: `Payment captured (webhook) · ${p.id}` } });
        await notifyMerchant(store, { kind: "payment", title: `Payment received for #${order.number}`, link: `/dashboard/orders/${order.id}` });
      }
    } else if (evt.event === "payment.failed" && order.paymentStatus !== "PAID") {
      await db.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED", events: { create: { message: "Online payment failed" } } } });
      await notifyMerchant(store, {
        kind: "payment",
        title: `Payment failed for #${order.number}`,
        body: `Reach out to ${order.customerName} on WhatsApp to help them complete it.`,
        link: `/dashboard/orders/${order.id}`,
        whatsapp: true,
      });
    }
    return ok({ ok: true });
  },
  { public: true },
);
