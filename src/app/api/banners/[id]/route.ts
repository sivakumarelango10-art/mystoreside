import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { bannerSchema } from "@/lib/validators";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const input = await parseBody(req, bannerSchema.partial());
  await db.banner.updateMany({ where: { id, storeId: store.id }, data: input });
  return ok({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  await db.banner.deleteMany({ where: { id, storeId: store.id } });
  return ok({ ok: true });
});
