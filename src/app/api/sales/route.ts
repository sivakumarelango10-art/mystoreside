import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saleSchema } from "@/lib/sale-schema";
import { cleanTargets } from "./targets";

export const GET = route(async () => {
  const { store } = await apiStore();
  const sales = await db.sale.findMany({ where: { storeId: store.id }, orderBy: [{ endsAt: "desc" }] });
  return ok({ sales });
});

export const POST = route(async (req) => {
  const { store, user } = await apiStore();
  const input = await parseBody(req, saleSchema);
  const sale = await db.sale.create({ data: { ...input, ...(await cleanTargets(store.id, input)), storeId: store.id } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "sale.create", target: sale.name });
  return ok({ sale });
});
