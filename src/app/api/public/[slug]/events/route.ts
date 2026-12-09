import { z } from "zod";
import { ok, parseBody, route, clientIp } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { recordEvent } from "@/lib/analytics";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ slug: string }> };

const schema = z.object({
  type: z.enum(["VISIT", "PRODUCT_VIEW", "ADD_TO_CART", "CHECKOUT_START"]),
  visitorId: z.string().min(6).max(64),
  productId: z.string().max(40).optional(),
  source: z.enum(["instagram", "whatsapp", "facebook", "google", "direct", "other"]).default("direct"),
});

export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`ev:${clientIp(req)}`, 240, 60 * 60_000);
  const e = await parseBody(req, schema);
  await recordEvent(store.id, e.type, e.visitorId, { productId: e.productId, source: e.source });
  return ok({ ok: true });
});
