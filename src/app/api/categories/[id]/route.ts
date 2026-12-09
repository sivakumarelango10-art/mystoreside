import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const input = await parseBody(req, categorySchema.partial().extend({ position: z.number().int().min(0).optional() }));
  await db.category.findFirstOrThrow({ where: { id, storeId: store.id } });
  const category = await db.category.update({ where: { id }, data: input });
  return ok({ category });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  await db.category.deleteMany({ where: { id, storeId: store.id } });
  return ok({ ok: true });
});
