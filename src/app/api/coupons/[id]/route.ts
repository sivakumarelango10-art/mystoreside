import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const { active } = await parseBody(req, z.object({ active: z.boolean() }));
  await db.coupon.updateMany({ where: { id, storeId: store.id }, data: { active } });
  return ok({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  await db.coupon.deleteMany({ where: { id, storeId: store.id } });
  return ok({ ok: true });
});
