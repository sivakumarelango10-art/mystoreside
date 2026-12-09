import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveImage } from "@/lib/storage";
import { PLANS } from "@/lib/plans";
import { MEDIA_LIMITS } from "@/lib/media-limits";

const LIMITS = MEDIA_LIMITS;

export const GET = route(async () => {
  const { store } = await apiStore();
  const items = await db.mediaAsset.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 500 });
  return ok({ items, limit: LIMITS[store.plan], plan: PLANS[store.plan].name });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`upload:${store.id}`, 120, 60 * 60_000);
  const count = await db.mediaAsset.count({ where: { storeId: store.id } });
  if (count >= LIMITS[store.plan]) throw new ApiError(403, `Your ${PLANS[store.plan].name} plan holds ${LIMITS[store.plan]} images. Delete some or upgrade.`);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose an image to upload.");
  const url = await saveImage(store.id, file);
  const item = await db.mediaAsset.create({
    data: { storeId: store.id, url, name: file.name.slice(0, 120) || "image", size: file.size, type: file.type.slice(0, 40) || "image" },
  });
  return ok({ item, url });
});
