import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { PLANS } from "@/lib/plans";
import { loyaltySettingsSchema } from "@/lib/loyalty-schema";

export const PUT = route(async (req) => {
  const { store, user } = await apiStore();
  const input = await parseBody(req, loyaltySettingsSchema);
  if ((input.loyaltyEnabled || input.referralEnabled) && !PLANS[store.plan].coupons) throw new ApiError(402, "Loyalty and referrals come with every paid plan.");
  await db.store.update({ where: { id: store.id }, data: input });
  // Live referral codes follow the new percent.
  await db.coupon.updateMany({ where: { storeId: store.id, referrerId: { not: null } }, data: { value: input.referralPercent, active: input.referralEnabled } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "settings.loyalty", target: "Loyalty & referrals", meta: input });
  return ok({ ok: true });
});

/** Manual adjustment, e.g. goodwill points after a late delivery. */
export const POST = route(async (req) => {
  const { store, user } = await apiStore();
  const input = await parseBody(req, z.object({ customerId: z.string().min(1).max(40), delta: z.number().int().min(-100_000).max(100_000).refine((d) => d !== 0, "Enter points to add or remove"), note: z.string().trim().min(3, "Say why").max(120) }));
  const customer = await db.customer.findFirst({ where: { id: input.customerId, storeId: store.id } });
  if (!customer) throw new ApiError(404, "Customer not found");
  const done = await db.$transaction(async (tx) => {
    // The balance can't go below zero, even if two adjustments land at once.
    const moved = await tx.customer.updateMany({ where: { id: customer.id, points: { gte: Math.max(0, -input.delta) } }, data: { points: { increment: input.delta } } });
    if (!moved.count) return false;
    await tx.loyaltyEntry.create({ data: { storeId: store.id, customerId: customer.id, delta: input.delta, reason: "adjust", note: input.note } });
    return true;
  });
  if (!done) throw new ApiError(400, `They only have ${customer.points} points.`);
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "loyalty.adjust", target: customer.name, meta: { delta: input.delta, note: input.note } });
  return ok({ points: customer.points + input.delta });
});
