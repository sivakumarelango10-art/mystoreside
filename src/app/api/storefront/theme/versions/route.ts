import { db } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

/** Published versions of this store's theme, newest first. */
export const GET = route(async () => {
  const { store } = await apiStore();
  const versions = await db.themeVersion.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, template: true, sectionCount: true, label: true, createdAt: true },
  });
  return ok({ versions });
});
