import "server-only";
import type { Store } from "@prisma/client";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { type StudioRequest } from "@/lib/studio";

/** Jobs that cost money: everything except failures, NSFW blocks and cancellations (Higgsfield doesn't charge those). */
export const CHARGED = { notIn: ["failed", "nsfw", "canceled"] };

export function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function monthSpendMicros(storeId: string) {
  const agg = await db.generationJob.aggregate({ where: { storeId, createdAt: { gte: monthStart() }, status: CHARGED }, _sum: { costMicros: true } });
  return agg._sum.costMicros ?? 0;
}

/** Image-to-video may only animate a picture this store owns; returns an absolute https URL the provider can fetch. */
export async function resolveSourceImage(store: Pick<Store, "id">, req: StudioRequest) {
  if (req.model !== "animate") return req;
  const owned =
    (await db.mediaAsset.findFirst({ where: { storeId: store.id, url: req.imageUrl, type: { startsWith: "image" } }, select: { id: true } })) ??
    (await db.productImage.findFirst({ where: { url: req.imageUrl, product: { storeId: store.id } }, select: { id: true } }));
  if (!owned) throw new ApiError(400, "Pick a picture from your media library to animate.");
  return { ...req, imageUrl: new URL(req.imageUrl, env.appUrl).toString() };
}
