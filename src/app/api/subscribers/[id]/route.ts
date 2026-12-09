import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

/** Removes someone from the list (kept as unsubscribed so a re-import can't add them back by accident). */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  const r = await db.subscriber.updateMany({ where: { id, storeId: store.id }, data: { unsubscribedAt: new Date() } });
  if (r.count === 0) throw new ApiError(404, "Subscriber not found");
  return ok({ removed: true });
});
