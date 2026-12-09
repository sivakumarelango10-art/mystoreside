import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { bannerSchema } from "@/lib/validators";

export const POST = route(async (req) => {
  const { store } = await apiStore();
  const input = await parseBody(req, bannerSchema);
  const count = await db.banner.count({ where: { storeId: store.id } });
  if (count >= 6) throw new ApiError(400, "You can have up to 6 banners.");
  const banner = await db.banner.create({ data: { ...input, storeId: store.id, position: count } });
  return ok({ banner });
});
