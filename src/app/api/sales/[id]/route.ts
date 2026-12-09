import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saleSchema } from "@/lib/sale-schema";
import { cleanTargets } from "../targets";

type Ctx = { params: Promise<{ id: string }> };

async function own(id: string) {
  const ctx = await apiStore();
  const sale = await db.sale.findFirst({ where: { id, storeId: ctx.store.id } });
  if (!sale) throw new ApiError(404, "Sale not found");
  return { ...ctx, sale };
}

export const PUT = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { store, user, sale } = await own(id);
  const input = await parseBody(req, saleSchema);
  const updated = await db.sale.update({ where: { id: sale.id }, data: { ...input, ...(await cleanTargets(store.id, input)) } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "sale.update", target: updated.name });
  return ok({ sale: updated });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { store, user, sale } = await own(id);
  await db.sale.delete({ where: { id: sale.id } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "sale.delete", target: sale.name });
  return ok({ deleted: true });
});
