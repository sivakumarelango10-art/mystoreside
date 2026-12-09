import "server-only";
import { db } from "@/lib/db";

/** Recomputes a product's star average from its approved reviews. Call after any status change. */
export async function refreshProductRating(productId: string) {
  const agg = await db.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: true });
  await db.product.update({
    where: { id: productId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count },
  });
}
