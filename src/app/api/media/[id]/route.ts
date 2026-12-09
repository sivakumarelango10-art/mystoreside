import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { deleteImage } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

/** Removes the image from the library and storage. Places still using it fall back to their placeholder. */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const item = await db.mediaAsset.findFirst({ where: { id, storeId: store.id } });
  if (!item) throw new ApiError(404, "Image not found.");
  await db.mediaAsset.delete({ where: { id: item.id } });
  await deleteImage(store.id, item.url);
  return ok({ deleted: true });
});
