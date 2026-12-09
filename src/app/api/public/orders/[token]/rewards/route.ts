import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, clientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { redeemPoints, referralCodeFor } from "@/lib/loyalty";
import { redeemProblem } from "@/lib/loyalty-rules";

type Ctx = { params: Promise<{ token: string }> };

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("redeem"), points: z.number().int().min(1).max(1_000_000) }),
  z.object({ action: z.literal("referral") }),
]);

/** A shopper's rewards, reached through their private order link (the token proves who they are). */
export const POST = route<Ctx>(async (req, { params }) => {
  const { token } = await params;
  await rateLimit(`rewards:${clientIp(req)}`, 20, 60 * 60_000);
  const input = await parseBody(req, schema);
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { store: true, customer: true } });
  if (!order?.customer) throw new ApiError(404, "Order not found");
  const { store, customer } = order;

  if (input.action === "redeem") {
    if (!store.loyaltyEnabled) throw new ApiError(400, "This store doesn't run a points programme right now.");
    const problem = redeemProblem(customer.points, input.points, store.loyaltyMinRedeem);
    if (problem) throw new ApiError(400, problem);
    const coupon = await redeemPoints(store, customer.id, input.points);
    if (!coupon) throw new ApiError(409, "Your balance changed. Refresh and try again.");
    return ok({ code: coupon.code, value: coupon.value, expiresAt: coupon.expiresAt });
  }

  if (!store.referralEnabled) throw new ApiError(400, "This store doesn't run referrals right now.");
  if (order.status === "CANCELLED") throw new ApiError(409, "Referral codes come with completed orders.");
  const coupon = await referralCodeFor(store, customer);
  return ok({ code: coupon.code, percent: coupon.value });
});
