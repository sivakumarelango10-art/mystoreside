import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, clientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { notifyMerchant } from "@/lib/notify";

type Ctx = { params: Promise<{ token: string }> };

const schema = z.object({
  productId: z.string().min(1).max(40),
  rating: z.number().int().min(1).max(5),
  name: z.string().trim().min(1, "Add your name").max(60),
  body: z.string().trim().min(4, "Tell other buyers a little more").max(1000),
});

/**
 * A buyer reviews something they bought. The order's private token proves the purchase, the order
 * must be delivered, and each product can be reviewed once per order. Reviews wait for the merchant.
 */
export const POST = route<Ctx>(async (req, { params }) => {
  const { token } = await params;
  await rateLimit(`review:${clientIp(req)}`, 20, 60 * 60_000);
  const input = await parseBody(req, schema);
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { items: { select: { productId: true } }, store: true } });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status !== "DELIVERED") throw new ApiError(409, "You can review once your order is delivered.");
  if (!order.items.some((i) => i.productId === input.productId)) throw new ApiError(400, "That product isn't in this order.");
  const product = await db.product.findFirst({ where: { id: input.productId, storeId: order.storeId }, select: { id: true, name: true } });
  if (!product) throw new ApiError(404, "That product is no longer available.");
  try {
    await db.review.create({
      data: { storeId: order.storeId, productId: product.id, orderId: order.id, name: input.name, rating: input.rating, body: input.body },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new ApiError(409, "You've already reviewed this product.");
    throw e;
  }
  await notifyMerchant(order.store, { kind: "review", title: `New ${input.rating}-star review`, body: `${input.name} reviewed ${product.name}. Approve it to show it on your store.`, link: "/dashboard/reviews" }).catch(() => null);
  return ok({ submitted: true });
});
