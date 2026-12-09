import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { estimate, studioCreds } from "@/lib/higgsfield";
import { studioRequest, toProviderInput } from "@/lib/studio";
import { resolveSourceImage } from "@/lib/studio-server";

/** Price check before generating. Free; nothing is created. */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`hf-est:${store.id}`, 120, 60 * 60_000);
  const creds = studioCreds(store);
  if (!creds) throw new ApiError(409, "Connect Higgsfield first.");
  const input = await resolveSourceImage(store, await parseBody(req, studioRequest));
  return ok({ costMicros: await estimate(creds, input.model, toProviderInput(input)) });
});
