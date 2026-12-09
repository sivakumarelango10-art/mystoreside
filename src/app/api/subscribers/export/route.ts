import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { csvResponse, csvSafe } from "@/lib/csv";

export const GET = route(async () => {
  const { store } = await apiStore();
  const subs = await db.subscriber.findMany({ where: { storeId: store.id, unsubscribedAt: null }, orderBy: { createdAt: "desc" } });
  return csvResponse(
    subs.map((s) => ({ email: csvSafe(s.email), source: csvSafe(s.source), subscribed_at: s.createdAt.toISOString() })),
    `${store.slug}-subscribers.csv`,
  );
});
