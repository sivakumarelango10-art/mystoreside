import { onOrderDelivered, onOrderReversed } from "@/lib/loyalty";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { orderUpdateSchema } from "@/lib/validators";
import { restockOrder } from "@/lib/checkout";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/utils";
import { sendMail } from "@/lib/mail";
import { env } from "@/lib/env";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const order = await db.order.findFirst({
    where: { id, storeId: store.id },
    include: { items: true, events: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) throw new ApiError(404, "Order not found.");
  return ok({ order });
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { store, user } = await apiStore();
  const { id } = await params;
  const input = await parseBody(req, orderUpdateSchema);
  const order = await db.order.findFirst({ where: { id, storeId: store.id } });
  if (!order) throw new ApiError(404, "Order not found.");
  if (order.status === "CANCELLED" && input.status && input.status !== "CANCELLED") {
    throw new ApiError(400, "Cancelled orders can't be reopened. Ask the buyer to order again.");
  }

  // Cash on delivery is collected by the courier: delivering a COD order settles it.
  let paymentStatus = input.paymentStatus;
  if (!paymentStatus && input.status === "DELIVERED" && order.paymentMethod === "COD" && order.paymentStatus !== "PAID") paymentStatus = "PAID";

  const events: string[] = [];
  if (input.status && input.status !== order.status) events.push(`Status → ${ORDER_STATUS_LABEL[input.status]}`);
  if (paymentStatus && paymentStatus !== order.paymentStatus) events.push(`Payment → ${PAYMENT_STATUS_LABEL[paymentStatus]}`);
  const trackingChanged =
    input.trackingNumber !== undefined && (input.trackingNumber !== order.trackingNumber || input.trackingCarrier !== order.trackingCarrier);
  if (trackingChanged && input.trackingNumber) events.push(`Tracking added · ${input.trackingCarrier ?? "Courier"} ${input.trackingNumber}`);
  if (input.note) events.push(`Note: ${input.note}`);

  const cancelling = input.status === "CANCELLED" && order.status !== "CANCELLED";
  // Guard on the status we read so two concurrent cancels can't both restock.
  const res = await db.order.updateMany({
    where: { id, storeId: store.id, status: cancelling ? { not: "CANCELLED" } : undefined },
    data: {
      status: input.status,
      paymentStatus,
      trackingCarrier: input.trackingCarrier,
      trackingNumber: input.trackingNumber,
      trackingUrl: input.trackingUrl,
    },
  });
  if (!res.count) throw new ApiError(409, "This order was just updated elsewhere. Refresh and try again.");
  if (events.length) await db.orderEvent.createMany({ data: events.map((message) => ({ orderId: id, message })) });

  if (cancelling) await restockOrder(id);
  if (input.status === "DELIVERED" && order.status !== "DELIVERED") await onOrderDelivered(id);
  if (cancelling || (paymentStatus === "REFUNDED" && order.paymentStatus !== "REFUNDED")) await onOrderReversed(id);
  if (events.length) await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: cancelling ? "order.cancel" : "order.update", target: `#${order.number}`, meta: { changes: events } });

  if (order.email && input.status && input.status !== order.status && ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].includes(input.status)) {
    const tracking = input.trackingNumber ?? order.trackingNumber;
    await sendMail(
      order.email,
      `${store.name}: order #${order.number} is ${ORDER_STATUS_LABEL[input.status].toLowerCase()}`,
      `Hi ${order.customerName},\n\nYour order #${order.number} from ${store.name} is now ${ORDER_STATUS_LABEL[input.status].toLowerCase()}.${
        tracking ? `\nTracking: ${input.trackingCarrier ?? order.trackingCarrier ?? ""} ${tracking}` : ""
      }\n\nTrack it any time: ${env.appUrl}/s/${store.slug}/order/${order.publicToken}\n`,
    ).catch((e) => console.error("[mail]", e));
  }
  return ok({ ok: true });
});
