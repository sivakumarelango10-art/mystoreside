import { db } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { slugSchema } from "@/lib/validators";
import { RESERVED_SLUGS } from "@/lib/utils";

export const GET = route(async (req) => {
  const raw = new URL(req.url).searchParams.get("slug") ?? "";
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) return ok({ available: false, reason: parsed.error.issues[0].message });
  if (RESERVED_SLUGS.has(parsed.data)) return ok({ available: false, reason: "Reserved word" });
  const taken = await db.store.findUnique({ where: { slug: parsed.data }, select: { id: true } });
  return ok({ available: !taken, reason: taken ? "Already taken" : null });
});
