import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, clientIp, ok, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { rateLimit } from "@/lib/rate-limit";
import { cardInclude, toCard } from "@/lib/theme/server";
import { liveSales } from "@/lib/sales";

type Ctx = { params: Promise<{ slug: string }> };

const ids = z.array(z.string().min(1).max(40)).max(40);

/** Current cards for a list of product ids (wishlist, recently viewed). Only this store's live products. */
export const GET = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`cards:${clientIp(req)}`, 300, 60 * 60_000);
  const parsed = ids.safeParse((new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean));
  if (!parsed.success) throw new ApiError(400, "Too many products");
  if (parsed.data.length === 0) return ok({ products: [] });
  const rows = await db.product.findMany({ where: { storeId: store.id, status: "ACTIVE", id: { in: parsed.data } }, include: cardInclude });
  // Keep the order the buyer saw them in.
  const sales = await liveSales(store.id);
  const byId = new Map(rows.map((r) => [r.id, toCard(r, sales)]));
  return ok({ products: parsed.data.map((id) => byId.get(id)).filter(Boolean) });
});
