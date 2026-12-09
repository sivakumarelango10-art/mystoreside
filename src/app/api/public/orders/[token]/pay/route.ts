import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route, clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { createRazorpayOrder, verifyCheckoutSignature } from "@/lib/razorpay";
import { notifyMerchant } from "@/lib/notify";
import { formatINR } from "@/lib/money";

type Ctx = { params: Promise<{ token: string }> };

const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("upi"), utr: z.string().trim().regex(/^[A-Za-z0-9]{8,22}$/, "Enter the 12-digit UPI reference (UTR) from your payment app") }),
  z.object({ kind: z.literal("razorpay-start") }),
  z.object({
    kind: z.literal("razorpay-verify"),
    razorpay_order_id: z.string().max(60),
    razorpay_payment_id: z.string().max(60),
    razorpay_signature: z.string().max(200),
  }),
]);

export const POST = route<Ctx>(async (req, { params }) => {
  const { token } = await params;
  await rateLimit(`pay:${clientIp(req)}`, 30, 60 * 60_000);
  const input = await parseBody(req, schema);
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { store: true } });
  if (!order) throw new ApiError(404, "Order not found.");
  if (order.paymentStatus === "PAID") return ok({ ok: true, paid: true });
  if (order.status === "CANCELLED") throw new ApiError(400, "This order was cancelled.");

  if (input.kind === "upi") {
    if (order.paymentMethod !== "UPI") throw new ApiError(400, "This order isn't a UPI order.");
    await db.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "AWAITING_CONFIRMATION",
        paymentRef: input.utr,
        events: { create: { message: `Buyer reported UPI payment · UTR ${input.utr}` } },
      },
    });
    await notifyMerchant(order.store, {
      kind: "payment",
      title: `Check UPI payment for #${order.number}`,
      body: `${order.customerName} says they paid ${formatINR(order.total)} · UTR ${input.utr}. Match it in your bank app, then mark it paid.`,
      link: `/dashboard/orders/${order.id}`,
      whatsapp: true,
    });
    return ok({ ok: true });
  }

  if (input.kind === "razorpay-start") {
    if (order.paymentMethod !== "RAZORPAY") throw new ApiError(400, "This order isn't an online-payment order.");
    const rp = await createRazorpayOrder(order.store, order.total, `${order.store.slug}-${order.number}`);
    await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rp.razorpayOrderId } });
    return ok({
      razorpay: { keyId: rp.keyId, orderId: rp.razorpayOrderId, amount: order.total, name: order.store.name, prefill: { name: order.customerName, contact: order.phone, email: order.email ?? undefined } },
    });
  }

  // razorpay-verify
  if (order.razorpayOrderId !== input.razorpay_order_id) throw new ApiError(400, "Payment doesn't match this order.");
  if (!verifyCheckoutSignature(order.store, input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    await db.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED", events: { create: { message: "Payment signature check failed" } } } });
    throw new ApiError(400, "We couldn't verify this payment. If money was debited, it will be refunded by your bank.");
  }
  const updated = await db.order.updateMany({
    where: { id: order.id, paymentStatus: { not: "PAID" } },
    data: { paymentStatus: "PAID", razorpayPaymentId: input.razorpay_payment_id, status: order.status === "PENDING" ? "CONFIRMED" : order.status },
  });
  if (updated.count) {
    await db.orderEvent.create({ data: { orderId: order.id, message: `Paid online · ${input.razorpay_payment_id}` } });
    await notifyMerchant(order.store, { kind: "payment", title: `Payment received for #${order.number}`, body: formatINR(order.total), link: `/dashboard/orders/${order.id}` });
  }
  return ok({ ok: true, paid: true });
});
