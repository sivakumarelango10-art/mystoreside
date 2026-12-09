import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { refreshProductRating } from "@/lib/reviews";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.enum(["APPROVED", "HIDDEN", "PENDING"]).optional(),
  reply: z.string().trim().max(600).nullable().optional(),
});

/** Merchant moderation: approve, hide, or reply publicly. */
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  const input = await parseBody(req, schema);
  const review = await db.review.findFirst({ where: { id, storeId: store.id } });
  if (!review) throw new ApiError(404, "Review not found");
  const updated = await db.review.update({
    where: { id },
    data: { status: input.status, reply: input.reply === undefined ? undefined : input.reply || null },
  });
  if (input.status && input.status !== review.status) await refreshProductRating(review.productId);
  return ok({ review: updated });
});
