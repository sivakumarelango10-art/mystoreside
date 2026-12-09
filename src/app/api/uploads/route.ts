import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveImage } from "@/lib/storage";

export const POST = route(async (req) => {
  const { store } = await apiStore();
  rateLimit(`upload:${store.id}`, 120, 60 * 60_000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose an image to upload.");
  const url = await saveImage(store.id, file);
  return ok({ url });
});
