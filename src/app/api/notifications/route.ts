import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

export const GET = route(async () => {
  const { store } = await apiStore();
  const [items, unread] = await Promise.all([
    db.notification.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    db.notification.count({ where: { storeId: store.id, read: false } }),
  ]);
  return ok({ items, unread });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  const { id } = await parseBody(req, z.object({ id: z.string().optional() }));
  await db.notification.updateMany({ where: { storeId: store.id, ...(id ? { id } : {}) }, data: { read: true } });
  return ok({ ok: true });
});
