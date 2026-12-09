import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveImage } from "@/lib/storage";
import { db } from "@/lib/db";

export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`upload:${store.id}`, 120, 60 * 60_000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose an image to upload.");
  const url = await saveImage(store.id, file);
  // every upload also lands in the media library so it can be reused in the store builder
  await db.mediaAsset.create({ data: { storeId: store.id, url, name: file.name.slice(0, 120) || "image", size: file.size, type: file.type.slice(0, 40) || "image" } });
  return ok({ url });
});
