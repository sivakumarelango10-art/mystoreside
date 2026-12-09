import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route, clientIp } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { rateLimit } from "@/lib/rate-limit";
import { phoneSchema } from "@/lib/validators";

type Ctx = { params: Promise<{ slug: string }> };

/** Order number + phone -> link to the order status page. */
export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`track:${clientIp(req)}`, 15, 15 * 60_000);
  const { number, phone } = await parseBody(
    req,
    z.object({ number: z.string().trim().transform((v) => Number(v.replace(/\D/g, ""))), phone: phoneSchema }),
  );
  const order = await db.order.findFirst({ where: { storeId: store.id, number, phone }, select: { publicToken: true } });
  if (!order) throw new ApiError(404, "No order matches that number and phone.");
  return ok({ token: order.publicToken });
});
