import { db } from "@/lib/db";
import { ok, parseBody, route, clientIp } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { checkoutSchema } from "@/lib/validators";
import { placeOrder } from "@/lib/checkout";
import { rateLimit } from "@/lib/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay";
import { recordEvent } from "@/lib/analytics";

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`checkout:${clientIp(req)}`, 20, 60 * 60_000);
  const input = await parseBody(req, checkoutSchema);
  const order = await placeOrder(store, input);
  await recordEvent(store.id, "ORDER", input.cartToken ?? order.phone, { source: input.source }).catch(() => {});

  if (input.paymentMethod === "RAZORPAY") {
    try {
      const rp = await createRazorpayOrder(store, order.total, `${store.slug}-${order.number}`);
      await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rp.razorpayOrderId } });
      return ok({
        token: order.publicToken,
        razorpay: { keyId: rp.keyId, orderId: rp.razorpayOrderId, amount: order.total, name: store.name, prefill: { name: order.customerName, contact: order.phone, email: order.email ?? undefined } },
      });
    } catch (e) {
      // The order exists; the buyer can retry payment from the order page.
      console.error("[checkout] razorpay start failed", e);
      return ok({ token: order.publicToken, razorpayError: true });
    }
  }
  return ok({ token: order.publicToken });
});
