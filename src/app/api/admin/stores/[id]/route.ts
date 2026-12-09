import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  await apiAdmin();
  const { id } = await params;
  const input = await parseBody(
    req,
    z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]).optional(), plan: z.enum(["FREE", "GROWTH", "PRO"]).optional() }),
  );
  await db.store.update({ where: { id }, data: input });
  return ok({ ok: true });
});
