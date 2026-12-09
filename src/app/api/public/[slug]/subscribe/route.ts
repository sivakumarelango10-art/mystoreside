import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, ok, parseBody, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ slug: string }> };

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  source: z.string().trim().max(40).optional(),
});

/** Newsletter sign-up from a storefront. Idempotent: signing up twice is not an error. */
export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`sub:${clientIp(req)}`, 10, 60 * 60_000);
  const { email, source } = await parseBody(req, schema);
  await db.subscriber.upsert({
    where: { storeId_email: { storeId: store.id, email } },
    create: { storeId: store.id, email, source },
    update: { unsubscribedAt: null },
  });
  return ok({ subscribed: true });
});
