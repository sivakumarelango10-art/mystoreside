import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { shippingSettingsSchema } from "@/lib/validators";
import { PLANS } from "@/lib/plans";

export const PUT = route(async (req) => {
  const { store } = await apiStore();
  const { slabs, ...input } = await parseBody(req, shippingSettingsSchema);
  if (input.shippingMode === "WEIGHT" && !PLANS[store.plan].weightShipping) {
    throw new ApiError(402, "Weight-based shipping is part of the Growth plan.");
  }
  if (input.shippingMode === "WEIGHT" && slabs.length === 0) throw new ApiError(400, "Add at least one weight slab.");
  await db.$transaction([
    db.store.update({ where: { id: store.id }, data: input }),
    db.weightSlab.deleteMany({ where: { storeId: store.id } }),
    db.weightSlab.createMany({ data: slabs.map((s) => ({ ...s, storeId: store.id })) }),
  ]);
  return ok({ ok: true });
});
