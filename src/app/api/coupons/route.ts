import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { couponSchema } from "@/lib/validators";
import { PLANS } from "@/lib/plans";

export const GET = route(async () => {
  const { store } = await apiStore();
  const coupons = await db.coupon.findMany({ where: { storeId: store.id, referrerId: null, customerId: null }, orderBy: { createdAt: "desc" } });
  return ok({ coupons });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  if (!PLANS[store.plan].coupons) throw new ApiError(402, "Coupons are part of the Growth plan.");
  const input = await parseBody(req, couponSchema);
  const coupon = await db.coupon.create({
    data: {
      storeId: store.id,
      code: input.code,
      type: input.type,
      value: input.value,
      minOrder: input.minOrder,
      maxDiscount: input.maxDiscount ?? null,
      usageLimit: input.usageLimit ?? null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      active: input.active,
    },
  });
  return ok({ coupon });
});
